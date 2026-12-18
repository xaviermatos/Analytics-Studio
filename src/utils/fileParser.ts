import * as XLSX from 'xlsx';
import { Transaction, PaymentMethod, ProductCategory } from '../types/data';
import { PRODUCT_CATEGORIES } from '../data/initialData';

export interface ParseResult {
  transactions: Transaction[];
  rowCount: number;
  columnsDetected: string[];
  warnings: string[];
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB
const MAX_SHEETS = 10;
const MAX_ROWS = 5000;
const MAX_COLS = 50;
const MAX_CELL_CHARS = 500;
const MAX_ZIP_ENTRIES = 64;
const MAX_ZIP_ENTRY_UNCOMPRESSED = 15 * 1024 * 1024;
const MAX_ZIP_TOTAL_UNCOMPRESSED = 25 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set(['.xlsx', '.xls', '.csv', '.tsv', '.txt', '.json']);

const ALLOWED_MIMES_BY_EXT: Record<string, Set<string>> = {
  '.xlsx': new Set([
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream',
    'application/zip',
    'application/x-zip-compressed',
  ]),
  '.xls': new Set([
    'application/vnd.ms-excel',
    'application/octet-stream',
    'application/x-msexcel',
  ]),
  '.csv': new Set([
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'text/plain',
    'application/octet-stream',
  ]),
  '.tsv': new Set([
    'text/tab-separated-values',
    'text/tsv',
    'text/plain',
    'application/octet-stream',
  ]),
  '.txt': new Set(['text/plain', 'application/octet-stream']),
  '.json': new Set(['application/json', 'text/json', 'text/plain', 'application/octet-stream']),
};

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx === -1 ? '' : fileName.slice(idx).toLowerCase();
}

function stripControlChars(input: unknown, maxLen = MAX_CELL_CHARS): string {
  const str = String(input ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function isSafeObjectKey(key: string): boolean {
  return key !== '__proto__' && key !== 'constructor' && key !== 'prototype';
}

function hasMagicBytes(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  return true;
}

function readUint16LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function inspectXlsxZipSafetyClient(bytes: Uint8Array): void {
  // Magic bytes: PK\x03\x04
  if (!hasMagicBytes(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    throw new Error('Invalid .xlsx file: signature does not match a valid Excel workbook.');
  }

  const searchStart = Math.max(0, bytes.length - 65557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= searchStart; i--) {
    if (readUint32LE(bytes, i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error('Invalid or corrupted .xlsx archive.');
  }

  const totalEntries = readUint16LE(bytes, eocdOffset + 10);
  const cdSize = readUint32LE(bytes, eocdOffset + 12);
  const cdOffset = readUint32LE(bytes, eocdOffset + 16);

  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error(`Archive exceeds maximum safe entry count (${MAX_ZIP_ENTRIES}).`);
  }
  if (cdOffset + cdSize > bytes.length || cdOffset > eocdOffset) {
    throw new Error('Invalid .xlsx archive structure.');
  }

  let cursor = cdOffset;
  let totalUncompressed = 0;
  const decoder = new TextDecoder('utf-8', { fatal: false });

  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > bytes.length || readUint32LE(bytes, cursor) !== 0x02014b50) {
      throw new Error('Invalid .xlsx central directory entry.');
    }

    const compressedSize = readUint32LE(bytes, cursor + 20);
    const uncompressedSize = readUint32LE(bytes, cursor + 24);
    const nameLen = readUint16LE(bytes, cursor + 28);
    const extraLen = readUint16LE(bytes, cursor + 30);
    const commentLen = readUint16LE(bytes, cursor + 32);

    const entryEnd = cursor + 46 + nameLen + extraLen + commentLen;
    if (entryEnd > bytes.length) {
      throw new Error('Truncated .xlsx archive entry.');
    }

    const entryName = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen)).toLowerCase();
    if (entryName.includes('vbaproject.bin') || entryName.endsWith('.bin')) {
      throw new Error('Macro-enabled or binary embedded Excel files are blocked for security.');
    }

    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) {
      throw new Error('Oversized ZIP64 Excel archives are not permitted.');
    }
    if (uncompressedSize > MAX_ZIP_ENTRY_UNCOMPRESSED) {
      throw new Error('Excel sheet exceeds maximum safe uncompressed size limit.');
    }
    if (
      compressedSize > 0 &&
      uncompressedSize > 1024 * 1024 &&
      uncompressedSize / compressedSize > 100
    ) {
      throw new Error('Suspicious compression ratio detected (potential zip-bomb blocked).');
    }

    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_ZIP_TOTAL_UNCOMPRESSED) {
      throw new Error('Total uncompressed Excel archive size exceeds safety limit (25MB).');
    }

    cursor = entryEnd;
  }
}

export async function parseUploadedFile(file: File): Promise<ParseResult> {
  const fileName = file.name.trim();
  const ext = getExtension(fileName);

  // 1. Pre-check size BEFORE reading file bytes
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 5MB maximum upload limit.');
  }

  // 2. Validate extension and MIME type
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Unsupported file type: ${file.name}. Allowed formats: .xlsx, .xls, .csv, .tsv, .txt, or .json.`
    );
  }

  const mime = (file.type || '').split(';')[0].trim().toLowerCase();
  if (mime && !ALLOWED_MIMES_BY_EXT[ext]?.has(mime)) {
    throw new Error('File MIME type does not match its extension.');
  }

  // 3. Client-side magic-byte, zip-bomb & bounds check before server roundtrip
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (ext === '.xlsx') {
    inspectXlsxZipSafetyClient(bytes);
  } else if (ext === '.xls') {
    if (!hasMagicBytes(bytes, [0xd0, 0xcf, 0x11, 0xe0])) {
      throw new Error('Invalid .xls file: file signature does not match legacy Excel format.');
    }
  } else {
    if (
      hasMagicBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
      hasMagicBytes(bytes, [0xd0, 0xcf, 0x11, 0xe0]) ||
      bytes.includes(0x00)
    ) {
      throw new Error('Binary content is not allowed inside text or JSON files.');
    }
  }

  // 4. Send to server-side hardened parser (/api/upload/parse) so both client & server enforce validation
  try {
    const res = await fetch('/api/upload/parse', {
      method: 'POST',
      headers: {
        'Content-Type': mime || 'application/octet-stream',
        'x-file-name': encodeURIComponent(fileName).slice(0, 255),
        'x-file-mime': mime,
      },
      body: buffer,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || 'Failed to validate and parse spreadsheet on server.');
    }
    return data as ParseResult;
  } catch (err: any) {
    // Re-throw explicit server/client validation errors; only fall back to local hardened parser on network failure
    if (err?.message && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }
    return parseLocallyFallback(bytes, ext);
  }
}

async function parseLocallyFallback(bytes: Uint8Array, ext: string): Promise<ParseResult> {
  const warnings: string[] = [];

  if (ext === '.xlsx' || ext === '.xls') {
    const workbook = XLSX.read(bytes, {
      type: 'array',
      sheetRows: MAX_ROWS + 1,
      cellFormula: false,
      cellHTML: false,
      cellNF: false,
      cellStyles: false,
      bookVBA: false,
    });

    if (!workbook.SheetNames?.length) {
      throw new Error('Excel workbook contains no sheets.');
    }
    if (workbook.SheetNames.length > MAX_SHEETS) {
      throw new Error(`Workbook exceeds maximum allowed ${MAX_SHEETS} sheets.`);
    }

    const firstSheetName = stripControlChars(workbook.SheetNames[0], 100);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) {
      throw new Error('Primary worksheet could not be read.');
    }

    if (sheet['!ref']) {
      const range = XLSX.utils.decode_range(sheet['!ref']);
      const colCount = range.e.c - range.s.c + 1;
      if (colCount > MAX_COLS) {
        throw new Error(`Worksheet exceeds maximum allowed ${MAX_COLS} columns.`);
      }
    }

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: false,
      defval: '',
    });

    if (matrix.length < 2) {
      throw new Error(`Sheet "${firstSheetName}" must contain a header row and at least one data row.`);
    }

    const headers = (matrix[0] || []).slice(0, MAX_COLS).map((h, i) => {
      const clean = stripControlChars(h, MAX_CELL_CHARS);
      return clean && isSafeObjectKey(clean) ? clean : `Column_${i + 1}`;
    });

    const records: Record<string, unknown>[] = [];
    for (let r = 1; r < matrix.length && records.length < MAX_ROWS; r++) {
      const rowArr = matrix[r];
      if (!Array.isArray(rowArr) || rowArr.every((v) => stripControlChars(v, 10) === '')) {
        continue;
      }
      const obj: Record<string, unknown> = Object.create(null);
      headers.forEach((h, idx) => {
        obj[h] = stripControlChars(rowArr[idx], MAX_CELL_CHARS);
      });
      records.push(obj);
    }

    if (matrix.length - 1 > MAX_ROWS) {
      warnings.push(`Worksheet truncated to first ${MAX_ROWS} rows for safety.`);
    }
    return normalizeRawRecords(records, warnings);
  }

  const text = new TextDecoder('utf-8').decode(bytes);
  if (ext === '.json') {
    const data = JSON.parse(text);
    let records: any[] = [];
    if (Array.isArray(data)) records = data;
    else if (data && typeof data === 'object') {
      if (Array.isArray(data.records)) records = data.records;
      else if (Array.isArray(data.data)) records = data.data;
      else if (Array.isArray(data.items)) records = data.items;
      else if (Array.isArray(data.transactions)) records = data.transactions;
    }
    return normalizeRawRecords(records.slice(0, MAX_ROWS), warnings);
  }

  const lines = text.split(/\r\n|\n|\r/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('File appears to be empty or has only a header row.');
  }
  const firstLine = lines[0];
  let delimiter = ',';
  if (firstLine.includes('\t')) delimiter = '\t';
  else if (firstLine.includes(';') && !firstLine.includes(',')) delimiter = ';';

  const headers = splitDelimitedLine(firstLine, delimiter)
    .slice(0, MAX_COLS)
    .map((h, i) => {
      const clean = stripControlChars(h.replace(/^["']|["']$/g, ''), MAX_CELL_CHARS);
      return clean && isSafeObjectKey(clean) ? clean : `Column_${i + 1}`;
    });

  const records: Record<string, unknown>[] = [];
  for (let i = 1; i < lines.length && records.length < MAX_ROWS; i++) {
    const values = splitDelimitedLine(lines[i], delimiter).map((v) =>
      stripControlChars(v.replace(/^["']|["']$/g, ''), MAX_CELL_CHARS)
    );
    if (values.length === 0 || (values.length === 1 && !values[0])) continue;
    const rowObj: Record<string, unknown> = Object.create(null);
    headers.forEach((header, idx) => {
      rowObj[header] = values[idx] || '';
    });
    records.push(rowObj);
  }

  return normalizeRawRecords(records, warnings);
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function normalizeRawRecords(rawRows: any[], initialWarnings: string[] = []): ParseResult {
  if (rawRows.length === 0) {
    throw new Error('No valid records found in file.');
  }

  const sample = rawRows[0];
  const keys = Object.keys(sample).filter(isSafeObjectKey).slice(0, MAX_COLS);

  const findKey = (patterns: RegExp[]): string | undefined => {
    return keys.find((k) => patterns.some((p) => p.test(k.trim())));
  };

  const orderKey = findKey([/order.*num/i, /order.*id/i, /order/i, /invoice/i, /transaction.*id/i, /id$/i]);
  const productKey = findKey([/product/i, /item/i, /title/i, /description/i, /name/i, /sku/i]);
  const priceKey = findKey([/price/i, /amount/i, /revenue/i, /total/i, /cost/i, /value/i, /fee/i]);
  const dateKey = findKey([/date/i, /time/i, /created/i, /timestamp/i, /day/i]);
  const paymentKey = findKey([/payment/i, /method/i, /channel/i, /type/i, /tender/i]);
  const categoryKey = findKey([/category/i, /department/i, /group/i, /class/i]);

  const warnings: string[] = [...initialWarnings];
  if (!priceKey) warnings.push('No explicit price/revenue column found; auto-scanning for numeric values.');
  if (!productKey) warnings.push('No product name column found; using generic labels.');

  const transactions: Transaction[] = [];

  rawRows.forEach((row, index) => {
    const orderNumber =
      orderKey && row[orderKey] ? stripControlChars(row[orderKey], 120) : `ORD-${1000 + index}`;

    const product =
      productKey && row[productKey]
        ? stripControlChars(row[productKey], MAX_CELL_CHARS)
        : `Product ${(index % 10) + 1}`;

    let price = 50;
    if (priceKey && row[priceKey] !== undefined) {
      const cleanStr = stripControlChars(row[priceKey], 64).replace(/[^0-9.-]/g, '');
      const parsed = parseFloat(cleanStr);
      if (!isNaN(parsed) && isFinite(parsed)) price = Math.abs(parsed);
    } else {
      for (const k of keys) {
        const val = parseFloat(stripControlChars(row[k], 64).replace(/[^0-9.-]/g, ''));
        if (!isNaN(val) && isFinite(val) && val > 0 && val < 100000) {
          price = val;
          break;
        }
      }
    }

    let dateStr = '2025-08-15';
    if (dateKey && row[dateKey]) {
      const rawDate = stripControlChars(row[dateKey], 64);
      const parsedDate = new Date(rawDate);
      if (!isNaN(parsedDate.getTime())) {
        const y = parsedDate.getFullYear();
        const m = String(parsedDate.getMonth() + 1).padStart(2, '0');
        const d = String(parsedDate.getDate()).padStart(2, '0');
        dateStr = `${y}-${m}-${d}`;
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        dateStr = rawDate;
      }
    } else {
      const dt = new Date(2025, 7, 15);
      dt.setDate(dt.getDate() + (index % 40));
      dateStr = dt.toISOString().split('T')[0];
    }

    let paymentMethod: PaymentMethod = 'Credit Card';
    if (paymentKey && row[paymentKey]) {
      const pStr = stripControlChars(row[paymentKey], 64).toLowerCase();
      if (pStr.includes('debit')) paymentMethod = 'Debit Card';
      else if (pStr.includes('cash')) paymentMethod = 'Cash';
      else if (pStr.includes('wallet') || pStr.includes('apple') || pStr.includes('google') || pStr.includes('pay'))
        paymentMethod = 'eWallet';
      else paymentMethod = 'Credit Card';
    } else {
      const methods: PaymentMethod[] = ['Credit Card', 'Debit Card', 'eWallet', 'Cash'];
      paymentMethod = methods[index % 4];
    }

    let category: ProductCategory = 'Casual & Chinos';
    if (categoryKey && row[categoryKey]) {
      const cStr = stripControlChars(row[categoryKey], 120);
      category = (cStr as ProductCategory) || PRODUCT_CATEGORIES[product] || 'Casual & Chinos';
    } else {
      category = PRODUCT_CATEGORIES[product] || 'Casual & Chinos';
    }

    transactions.push({
      id: `custom-tx-${index + 1}`,
      orderNumber,
      product,
      price: Math.round(price * 100) / 100,
      date: dateStr,
      paymentMethod,
      category,
    });
  });

  return {
    transactions,
    rowCount: transactions.length,
    columnsDetected: keys,
    warnings,
  };
}

export function downloadSampleCsvTemplate() {
  const csv =
    `Order Number,Product,Price,Date,Payment Method\n` +
    `TT-2001,Slim-Fit Denim Jeans,88.00,2025-09-01,Credit Card\n` +
    `TT-2001,Classic Fit Chinos,78.00,2025-09-01,Credit Card\n` +
    `TT-2002,Premium Tailored Trousers,175.00,2025-09-02,eWallet\n` +
    `TT-2003,Multi-Pocket Cargo Shorts,58.00,2025-09-02,Cash\n` +
    `TT-2004,Technical Performance Joggers,75.00,2025-09-03,Debit Card\n`;

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sample_orders_template.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
