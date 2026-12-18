import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { Transaction, FilterState } from '../types/data';

export interface SavedWorkspace {
  id: string;
  source: 'local' | 'cloud';
  ownerId?: string;
  name: string;
  datasetName: string;
  recordCount: number;
  isSampleData: boolean;
  transactions: Transaction[];
  filters?: FilterState;
  lastAiInsight?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveWorkspaceInput {
  name: string;
  datasetName: string;
  isSampleData: boolean;
  transactions: Transaction[];
  filters?: FilterState;
  lastAiInsight?: string;
}

const LOCAL_STORAGE_KEY = 'analytics_studio_saved_workspaces_v1';
const MAX_LOCAL_WORKSPACES = 5;
export const MAX_SAVED_ROWS = 1500;
const MAX_NAME_CHARS = 120;
const MAX_DATASET_NAME_CHARS = 160;
const MAX_AI_INSIGHT_CHARS = 15000;

function sanitizeId(): string {
  return `ws_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeTransactionsForSave(txs: Transaction[]): {
  bounded: Transaction[];
  wasTruncated: boolean;
} {
  const wasTruncated = txs.length > MAX_SAVED_ROWS;
  const bounded = txs.slice(0, MAX_SAVED_ROWS).map((t, idx) => ({
    id: String(t.id || `tx-${idx + 1}`).slice(0, 64),
    orderNumber: String(t.orderNumber || `ORD-${idx + 1}`).slice(0, 120),
    product: String(t.product || 'Item').slice(0, 200),
    price: Number.isFinite(Number(t.price)) ? Math.round(Number(t.price) * 100) / 100 : 0,
    date: String(t.date || '2025-08-15').slice(0, 32),
    paymentMethod: t.paymentMethod || 'Credit Card',
    category: t.category || 'Casual & Chinos',
  }));
  return { bounded, wasTruncated };
}

export function getLocalWorkspaces(): SavedWorkspace[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (w): w is SavedWorkspace =>
        Boolean(w && typeof w === 'object' && Array.isArray(w.transactions) && w.transactions.length > 0)
    );
  } catch {
    return [];
  }
}

export function saveLocalWorkspace(input: SaveWorkspaceInput): {
  workspace: SavedWorkspace;
  wasTruncated: boolean;
} {
  const { bounded, wasTruncated } = sanitizeTransactionsForSave(input.transactions);
  if (bounded.length === 0) {
    throw new Error('Cannot save an empty dataset.');
  }

  const now = new Date().toISOString();
  const workspace: SavedWorkspace = {
    id: sanitizeId(),
    source: 'local',
    name: String(input.name || 'Saved Session').trim().slice(0, MAX_NAME_CHARS) || 'Saved Session',
    datasetName:
      String(input.datasetName || 'Dataset').trim().slice(0, MAX_DATASET_NAME_CHARS) || 'Dataset',
    recordCount: bounded.length,
    isSampleData: Boolean(input.isSampleData),
    transactions: bounded,
    filters: input.filters,
    lastAiInsight: input.lastAiInsight
      ? String(input.lastAiInsight).slice(0, MAX_AI_INSIGHT_CHARS)
      : undefined,
    createdAt: now,
    updatedAt: now,
  };

  const existing = getLocalWorkspaces();
  const updated = [workspace, ...existing].slice(0, MAX_LOCAL_WORKSPACES);

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    throw new Error(
      'Browser local storage is full. Please delete an older local snapshot or sign in to save to the cloud.'
    );
  }

  return { workspace, wasTruncated };
}

export function deleteLocalWorkspace(id: string): void {
  const existing = getLocalWorkspaces();
  const filtered = existing.filter((w) => w.id !== id);
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(filtered));
}

export function clearLocalWorkspaces(): void {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
}

export async function listCloudWorkspaces(uid: string): Promise<SavedWorkspace[]> {
  const path = `users/${uid}/workspaces`;
  try {
    const q = query(collection(db, 'users', uid, 'workspaces'), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    const items: SavedWorkspace[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const createdAtIso =
        data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      const updatedAtIso =
        data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : createdAtIso;

      items.push({
        id: docSnap.id,
        source: 'cloud',
        ownerId: data.ownerId,
        name: data.name || 'Cloud Workspace',
        datasetName: data.datasetName || 'Dataset',
        recordCount: Number(data.recordCount) || (Array.isArray(data.transactions) ? data.transactions.length : 0),
        isSampleData: Boolean(data.isSampleData),
        transactions: Array.isArray(data.transactions) ? data.transactions : [],
        filters: data.filters,
        lastAiInsight: data.lastAiInsight,
        createdAt: createdAtIso,
        updatedAt: updatedAtIso,
      });
    });

    items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudWorkspace(
  uid: string,
  input: SaveWorkspaceInput
): Promise<{ workspace: SavedWorkspace; wasTruncated: boolean }> {
  const { bounded, wasTruncated } = sanitizeTransactionsForSave(input.transactions);
  if (bounded.length === 0) {
    throw new Error('Cannot save an empty dataset.');
  }

  const id = sanitizeId();
  const docPath = `users/${uid}/workspaces/${id}`;
  const cleanName =
    String(input.name || 'Saved Session').trim().slice(0, MAX_NAME_CHARS) || 'Saved Session';
  const cleanDatasetName =
    String(input.datasetName || 'Dataset').trim().slice(0, MAX_DATASET_NAME_CHARS) || 'Dataset';

  const payload: Record<string, any> = {
    ownerId: uid,
    name: cleanName,
    datasetName: cleanDatasetName,
    recordCount: bounded.length,
    isSampleData: Boolean(input.isSampleData),
    transactions: bounded,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.filters) {
    payload.filters = input.filters;
  }
  if (input.lastAiInsight && input.lastAiInsight.trim()) {
    payload.lastAiInsight = String(input.lastAiInsight).slice(0, MAX_AI_INSIGHT_CHARS);
  }

  try {
    await setDoc(doc(db, 'users', uid, 'workspaces', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }

  const now = new Date().toISOString();
  return {
    workspace: {
      id,
      source: 'cloud',
      ownerId: uid,
      name: cleanName,
      datasetName: cleanDatasetName,
      recordCount: bounded.length,
      isSampleData: Boolean(input.isSampleData),
      transactions: bounded,
      filters: input.filters,
      lastAiInsight: payload.lastAiInsight,
      createdAt: now,
      updatedAt: now,
    },
    wasTruncated,
  };
}

export async function deleteCloudWorkspace(uid: string, id: string): Promise<void> {
  const docPath = `users/${uid}/workspaces/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workspaces', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function transferLocalToCloud(
  uid: string,
  targetIds?: string[]
): Promise<{ transferredCount: number }> {
  const localList = getLocalWorkspaces();
  const toTransfer = targetIds
    ? localList.filter((w) => targetIds.includes(w.id))
    : localList;

  let transferredCount = 0;
  for (const item of toTransfer) {
    await saveCloudWorkspace(uid, {
      name: item.name,
      datasetName: item.datasetName,
      isSampleData: item.isSampleData,
      transactions: item.transactions,
      filters: item.filters,
      lastAiInsight: item.lastAiInsight,
    });
    transferredCount += 1;
  }

  return { transferredCount };
}
