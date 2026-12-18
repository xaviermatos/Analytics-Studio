export type PaymentMethod = 'Credit Card' | 'Debit Card' | 'eWallet' | 'Cash';

export type ProductCategory = 
  | 'Denim & Overalls'
  | 'Tailored & Dress'
  | 'Casual & Chinos'
  | 'Athletic & Comfort'
  | 'Shorts & Warm Weather';

export interface Transaction {
  id: string;
  orderNumber: string;
  product: string;
  price: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  category: ProductCategory;
}

export interface FilterState {
  search: string;
  selectedProducts: string[];
  selectedCategories: string[];
  selectedPaymentMethods: PaymentMethod[];
  startDate: string;
  endDate: string;
  minPrice: number;
  maxPrice: number;
  dayOfWeek: string[]; // ['Monday', 'Tuesday', ...]
}

export interface OrderSummary {
  orderNumber: string;
  date: string;
  paymentMethods: PaymentMethod[];
  itemsCount: number;
  totalAmount: number;
  products: string[];
  isMultiItem: boolean;
}

export interface ProductStat {
  product: string;
  category: ProductCategory;
  unitsSold: number;
  totalRevenue: number;
  avgPrice: number;
  revenueShare: number;
  ordersCount: number;
}

export interface PaymentStat {
  paymentMethod: PaymentMethod;
  revenue: number;
  count: number;
  revenueShare: number;
  countShare: number;
  avgOrderValue: number;
}

export interface DailySalesStat {
  date: string;
  formattedDate: string;
  dayOfWeek: string;
  revenue: number;
  units: number;
  orders: number;
  cumulativeRevenue: number;
  movingAvg7d?: number;
}

export type ViewTab = 
  | 'overview' 
  | 'timeseries' 
  | 'products' 
  | 'payments';
