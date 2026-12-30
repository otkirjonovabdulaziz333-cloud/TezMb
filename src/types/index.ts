export type OperatorId = 'beeline' | 'ucell' | 'mobiuz' | 'uzmobile';

export type OrderStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export type PaymentMethod = 'click' | 'payme';

export type TabKey = 'home' | 'orders' | 'admin';

export type PackageOrderType = 'ready' | 'custom';

export interface CustomPricingConfig {
  basePricePerGb: number; // 1 GB bazaviy narxi (so'm)
  markupPercent: number; // Custom GB ustama foizi (%)
}

export interface OperatorInfo {
  id: OperatorId;
  name: string;
  shortName: string;
  tagline: string;
  prefixes: string[];
  brandColor: string;
  accentColor: string;
  softBg: string;
  textColorOnBrand: string;
  ussdCode: string;
}

export interface InternetPackage {
  id: string;
  operatorId: OperatorId;
  volumeGb: number;
  title: string;
  validityDays: number;
  salePrice: number; // Foydalanuvchiga sotiladigan narx (so'm)
  costPrice: number; // Operator tannarxi (so'm)
  oldPrice?: number; // Chegirma ko'rsatish uchun eski narx
  badge?: string; // "Mashhur", "Tejamkor", "MAX"
  speedLabel: string; // "4G / 5G"
  isPopular?: boolean;
}

export interface Order {
  order_id: string;
  idempotencyKey: string;
  operatorId: OperatorId;
  phoneNumber: string; // Normalized: +998901234567
  packageId: string;
  packageTitle: string;
  volumeGb: number;
  validityDays: number;
  orderType: PackageOrderType; // 'ready' (Tayyor) | 'custom' (Custom GB)
  basePrice: number; // Asosiy narx (ustamasiz)
  markupAmount: number; // Ustama summasi (Tayyor uchun 0)
  salePrice: number; // Jami to'lov (basePrice + markupAmount)
  costPrice: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  providerRef?: string;
  message?: string;
}

export interface ActivatePackageRequest {
  order: Order;
  /** Faqat demo/test rejim uchun: xatolikni majburiy tekshirish */
  simulateFailure?: boolean;
}

export interface ActivatePackageResponse {
  order_id: string;
  status: OrderStatus;
  providerRef?: string;
  message: string;
  timestamp: string;
  isMock: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface PackagePriceOverride {
  salePrice: number;
  costPrice: number;
}
