import { Transaction, FilterState, ProductStat, PaymentStat, DailySalesStat, OrderSummary } from '../types/data';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(1)}k`;
  }
  return `$${amount.toFixed(0)}`;
}

export function getDayOfWeek(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][date.getDay()];
}

export function filterTransactions(transactions: Transaction[], filters: FilterState): Transaction[] {
  return transactions.filter(t => {
    // Search
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const matchOrder = t.orderNumber.toLowerCase().includes(q);
      const matchProduct = t.product.toLowerCase().includes(q);
      const matchPayment = t.paymentMethod.toLowerCase().includes(q);
      const matchDate = t.date.includes(q);
      if (!matchOrder && !matchProduct && !matchPayment && !matchDate) return false;
    }

    // Date range
    if (filters.startDate && t.date < filters.startDate) return false;
    if (filters.endDate && t.date > filters.endDate) return false;

    // Product selection
    if (filters.selectedProducts.length > 0 && !filters.selectedProducts.includes(t.product)) {
      return false;
    }

    // Category selection
    if (filters.selectedCategories.length > 0 && !filters.selectedCategories.includes(t.category)) {
      return false;
    }

    // Payment methods
    if (filters.selectedPaymentMethods.length > 0 && !filters.selectedPaymentMethods.includes(t.paymentMethod)) {
      return false;
    }

    // Price range
    if (t.price < filters.minPrice || t.price > filters.maxPrice) {
      return false;
    }

    // Day of week
    if (filters.dayOfWeek.length > 0) {
      const dow = getDayOfWeek(t.date);
      if (!filters.dayOfWeek.includes(dow)) return false;
    }

    return true;
  });
}

export function calculateOrderSummaries(transactions: Transaction[]): OrderSummary[] {
  const orderMap = new Map<string, {
    orderNumber: string;
    date: string;
    paymentMethods: Set<Transaction['paymentMethod']>;
    itemsCount: number;
    totalAmount: number;
    products: string[];
  }>();

  for (const t of transactions) {
    if (!orderMap.has(t.orderNumber)) {
      orderMap.set(t.orderNumber, {
        orderNumber: t.orderNumber,
        date: t.date,
        paymentMethods: new Set([t.paymentMethod]),
        itemsCount: 0,
        totalAmount: 0,
        products: [],
      });
    }
    const order = orderMap.get(t.orderNumber)!;
    order.paymentMethods.add(t.paymentMethod);
    order.itemsCount += 1;
    order.totalAmount += t.price;
    order.products.push(t.product);
  }

  return Array.from(orderMap.values()).map(o => ({
    orderNumber: o.orderNumber,
    date: o.date,
    paymentMethods: Array.from(o.paymentMethods),
    itemsCount: o.itemsCount,
    totalAmount: o.totalAmount,
    products: o.products,
    isMultiItem: o.itemsCount > 1,
  }));
}

export function calculateOverviewKPIs(transactions: Transaction[]) {
  const totalRevenue = transactions.reduce((sum, t) => sum + t.price, 0);
  const totalUnits = transactions.length;
  const orders = calculateOrderSummaries(transactions);
  const totalOrders = orders.length;
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const averageItemPrice = totalUnits > 0 ? totalRevenue / totalUnits : 0;
  const multiItemOrders = orders.filter(o => o.isMultiItem).length;
  const multiItemRatio = totalOrders > 0 ? (multiItemOrders / totalOrders) * 100 : 0;

  // Best selling product
  const productCountMap = new Map<string, { units: number; revenue: number }>();
  for (const t of transactions) {
    const cur = productCountMap.get(t.product) || { units: 0, revenue: 0 };
    cur.units += 1;
    cur.revenue += t.price;
    productCountMap.set(t.product, cur);
  }

  let topProductByRev = { product: 'N/A', revenue: 0, units: 0 };
  let topProductByUnits = { product: 'N/A', revenue: 0, units: 0 };
  for (const [product, stat] of productCountMap.entries()) {
    if (stat.revenue > topProductByRev.revenue) {
      topProductByRev = { product, revenue: stat.revenue, units: stat.units };
    }
    if (stat.units > topProductByUnits.units) {
      topProductByUnits = { product, revenue: stat.revenue, units: stat.units };
    }
  }

  // Dominant payment method
  const payMap = new Map<string, number>();
  for (const t of transactions) {
    payMap.set(t.paymentMethod, (payMap.get(t.paymentMethod) || 0) + t.price);
  }
  let topPaymentMethod = 'N/A';
  let topPaymentRev = 0;
  for (const [pm, rev] of payMap.entries()) {
    if (rev > topPaymentRev) {
      topPaymentRev = rev;
      topPaymentMethod = pm;
    }
  }

  return {
    totalRevenue,
    totalUnits,
    totalOrders,
    averageOrderValue,
    averageItemPrice,
    multiItemOrders,
    multiItemRatio,
    topProductByRev,
    topProductByUnits,
    topPaymentMethod,
    topPaymentRev,
  };
}

export function calculateTimeSeries(transactions: Transaction[]): DailySalesStat[] {
  if (transactions.length === 0) return [];

  // Group by date
  const dateMap = new Map<string, { revenue: number; units: number; orderSet: Set<string> }>();

  // Determine chronological range
  const dates = transactions.map(t => t.date).sort();
  const minDate = dates[0];
  const maxDate = dates[dates.length - 1];

  for (const t of transactions) {
    if (!dateMap.has(t.date)) {
      dateMap.set(t.date, { revenue: 0, units: 0, orderSet: new Set() });
    }
    const d = dateMap.get(t.date)!;
    d.revenue += t.price;
    d.units += 1;
    d.orderSet.add(t.orderNumber);
  }

  // Build sorted daily timeline
  const sortedDates = Array.from(dateMap.keys()).sort();
  let cumulative = 0;

  const result: DailySalesStat[] = sortedDates.map(date => {
    const val = dateMap.get(date)!;
    cumulative += val.revenue;
    const [y, m, d] = date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const formatted = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dayOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dateObj.getDay()];

    return {
      date,
      formattedDate: formatted,
      dayOfWeek,
      revenue: val.revenue,
      units: val.units,
      orders: val.orderSet.size,
      cumulativeRevenue: cumulative,
    };
  });

  // Calculate 7-day moving average
  for (let i = 0; i < result.length; i++) {
    const start = Math.max(0, i - 6);
    const window = result.slice(start, i + 1);
    const avg = window.reduce((acc, curr) => acc + curr.revenue, 0) / window.length;
    result[i].movingAvg7d = Math.round(avg * 100) / 100;
  }

  return result;
}

export function calculateProductStats(transactions: Transaction[]): ProductStat[] {
  const totalRev = transactions.reduce((sum, t) => sum + t.price, 0);
  const map = new Map<string, {
    category: Transaction['category'];
    units: number;
    revenue: number;
    orders: Set<string>;
  }>();

  for (const t of transactions) {
    if (!map.has(t.product)) {
      map.set(t.product, {
        category: t.category,
        units: 0,
        revenue: 0,
        orders: new Set(),
      });
    }
    const item = map.get(t.product)!;
    item.units += 1;
    item.revenue += t.price;
    item.orders.add(t.orderNumber);
  }

  const list: ProductStat[] = Array.from(map.entries()).map(([product, data]) => ({
    product,
    category: data.category,
    unitsSold: data.units,
    totalRevenue: data.revenue,
    avgPrice: data.units > 0 ? data.revenue / data.units : 0,
    revenueShare: totalRev > 0 ? (data.revenue / totalRev) * 100 : 0,
    ordersCount: data.orders.size,
  }));

  // Sort descending by revenue
  return list.sort((a, b) => b.totalRevenue - a.totalRevenue);
}

export function calculatePaymentStats(transactions: Transaction[]): PaymentStat[] {
  const totalRev = transactions.reduce((sum, t) => sum + t.price, 0);
  const totalUnits = transactions.length;

  const map = new Map<Transaction['paymentMethod'], { revenue: number; count: number; orders: Set<string> }>();

  for (const t of transactions) {
    if (!map.has(t.paymentMethod)) {
      map.set(t.paymentMethod, { revenue: 0, count: 0, orders: new Set() });
    }
    const d = map.get(t.paymentMethod)!;
    d.revenue += t.price;
    d.count += 1;
    d.orders.add(t.orderNumber);
  }

  const list: PaymentStat[] = Array.from(map.entries()).map(([pm, d]) => ({
    paymentMethod: pm,
    revenue: d.revenue,
    count: d.count,
    revenueShare: totalRev > 0 ? (d.revenue / totalRev) * 100 : 0,
    countShare: totalUnits > 0 ? (d.count / totalUnits) * 100 : 0,
    avgOrderValue: d.orders.size > 0 ? d.revenue / d.orders.size : 0,
  }));

  return list.sort((a, b) => b.revenue - a.revenue);
}

export function calculateWeekdayStats(transactions: Transaction[]) {
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const map = new Map<string, { day: string; short: string; revenue: number; units: number; orders: Set<string> }>();

  weekdays.forEach(day => {
    map.set(day, {
      day,
      short: day.substring(0, 3),
      revenue: 0,
      units: 0,
      orders: new Set(),
    });
  });

  for (const t of transactions) {
    const dow = getDayOfWeek(t.date);
    const entry = map.get(dow);
    if (entry) {
      entry.revenue += t.price;
      entry.units += 1;
      entry.orders.add(t.orderNumber);
    }
  }

  return weekdays.map(day => {
    const entry = map.get(day)!;
    return {
      day: entry.day,
      short: entry.short,
      revenue: entry.revenue,
      units: entry.units,
      orders: entry.orders.size,
      avgOrderValue: entry.orders.size > 0 ? entry.revenue / entry.orders.size : 0,
    };
  });
}

export function calculateBasketTiers(orders: OrderSummary[]) {
  const tiers = [
    { label: '< $75', min: 0, max: 74.99, count: 0, totalRevenue: 0 },
    { label: '$75 - $99', min: 75, max: 99.99, count: 0, totalRevenue: 0 },
    { label: '$100 - $149', min: 100, max: 149.99, count: 0, totalRevenue: 0 },
    { label: '$150 - $199', min: 150, max: 199.99, count: 0, totalRevenue: 0 },
    { label: '$200+', min: 200, max: Infinity, count: 0, totalRevenue: 0 },
  ];

  for (const order of orders) {
    for (const tier of tiers) {
      if (order.totalAmount >= tier.min && order.totalAmount <= tier.max) {
        tier.count += 1;
        tier.totalRevenue += order.totalAmount;
        break;
      }
    }
  }

  return tiers;
}

export function calculateCooccurrence(transactions: Transaction[]) {
  // Group products by order
  const orders = new Map<string, string[]>();
  for (const t of transactions) {
    if (!orders.has(t.orderNumber)) {
      orders.set(t.orderNumber, []);
    }
    orders.get(t.orderNumber)!.push(t.product);
  }

  // Count pair frequencies
  const pairMap = new Map<string, { productA: string; productB: string; count: number }>();

  for (const prods of orders.values()) {
    if (prods.length < 2) continue;
    const unique = Array.from(new Set(prods)).sort();
    for (let i = 0; i < unique.length; i++) {
      for (let j = i + 1; j < unique.length; j++) {
        const key = `${unique[i]}|||${unique[j]}`;
        const cur = pairMap.get(key) || { productA: unique[i], productB: unique[j], count: 0 };
        cur.count += 1;
        pairMap.set(key, cur);
      }
    }
  }

  return Array.from(pairMap.values()).sort((a, b) => b.count - a.count);
}

export function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportToCSV(transactions: Transaction[]) {
  const headers = ['Order Number', 'Product', 'Category', 'Price', 'Date', 'Payment Method'];
  const rows = transactions.map(t => [
    sanitizeCsvCell(t.orderNumber),
    sanitizeCsvCell(t.product),
    sanitizeCsvCell(t.category),
    sanitizeCsvCell(t.price.toFixed(2)),
    sanitizeCsvCell(t.date),
    sanitizeCsvCell(t.paymentMethod),
  ]);

  const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `omnisales_export_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToJSON(transactions: Transaction[]) {
  const blob = new Blob([JSON.stringify(transactions, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `omnisales_export_${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
