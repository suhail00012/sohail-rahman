export type ProductCategory = 'ui-kits' | 'courses' | 'templates' | '3d-assets';

export type LicenseTier = 'personal' | 'commercial';

export type ModelType =
  | 'spatial-ui'
  | 'dashboard-monolith'
  | 'webgl-torus'
  | 'curriculum-stack'
  | 'agency-viewport'
  | 'device-duo'
  | 'obsidian-crystal'
  | 'cyber-hardware';

export type ShadingMode = 'studio' | 'wireframe' | 'clay';

export type LightingPreset = 'studio' | 'cyber' | 'sunset';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export type UserRole = 'user' | 'admin';

export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  loggedInAt: string;
}

export interface ProductColors {
  primary: string;
  secondary: string;
  accent: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  version: string;
  fileSize: string;
  formats: string[];
  highlights: string[];
  modelType: ModelType;
  colors: ProductColors;
  featured?: boolean;
  badge?: string;
  downloadUrl?: string;
  downloadFileName?: string;
}

export interface StoreSettings {
  brandName: string;
  shortName: string;
  tagline: string;
  supportEmail: string;
  razorpayKeyId: string;
}

export interface CartItem {
  productId: string;
  license: LicenseTier;
}

export interface PurchasedItem {
  product: Product;
  license: LicenseTier;
  unitPrice: number;
  licenseKey: string;
}

export interface Order {
  orderId: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  paymentMethod: 'razorpay' | 'demo';
  razorpayPaymentId?: string;
  promoCode?: string;
  discountAmount: number;
  totalAmount: number;
  items: PurchasedItem[];
}
