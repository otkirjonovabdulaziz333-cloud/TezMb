import {
  CustomPricingConfig,
  FaqItem,
  InternetPackage,
  OperatorId,
  OperatorInfo,
} from '../types';

export const DEFAULT_CUSTOM_PRICING: CustomPricingConfig = {
  basePricePerGb: 4500, // 1 GB bazaviy narxi: 4 500 so'm
  markupPercent: 10, // Default ustama: 10%
};

export const DEMO_USER = {
  fullName: 'TezMB Foydalanuvchi',
  defaultPhone: '901234567', // +998 90 123 45 67 (Beeline)
  initialBalance: 250000, // Demo balans: 250 000 so'm
};

export const COMPANY_INFO = {
  name: '“BAXTIYOR BASHORAT UMID” OK',
  shortDesc:
    'O‘zbekiston bo‘ylab mobil internet-paketlarni avtomatik va tezkor faollashtirish xizmati (B2B API tayyor demo platforma).',
  telegramBotUrl: 'https://t.me/tezmb_bot',
  telegramHandle: '@tezmb_bot',
  supportHours: 'Har kuni, 24/7 avtomatik rejimda',
};

export const OPERATORS: OperatorInfo[] = [
  {
    id: 'beeline',
    name: 'Beeline',
    shortName: 'BL',
    tagline: '90, 91',
    prefixes: ['90', '91'],
    brandColor: '#FFCC00',
    accentColor: '#111827',
    softBg: '#FEF9C3',
    textColorOnBrand: '#111827',
    ussdCode: '*103#',
  },
  {
    id: 'ucell',
    name: 'Ucell',
    shortName: 'UC',
    tagline: '93, 94, 50',
    prefixes: ['93', '94', '50'],
    brandColor: '#6D28D9',
    accentColor: '#4C1D95',
    softBg: '#F3E8FF',
    textColorOnBrand: '#FFFFFF',
    ussdCode: '*107#',
  },
  {
    id: 'mobiuz',
    name: 'Mobiuz',
    shortName: 'MZ',
    tagline: '97, 88',
    prefixes: ['97', '88'],
    brandColor: '#DC2626',
    accentColor: '#991B1B',
    softBg: '#FEE2E2',
    textColorOnBrand: '#FFFFFF',
    ussdCode: '*102#',
  },
  {
    id: 'uzmobile',
    name: 'Uzmobile',
    shortName: 'UZ',
    tagline: '99, 95, 77',
    prefixes: ['99', '95', '77'],
    brandColor: '#0284C7',
    accentColor: '#075985',
    softBg: '#E0F2FE',
    textColorOnBrand: '#FFFFFF',
    ussdCode: '*107#',
  },
];

export const OPERATOR_MAP: Record<OperatorId, OperatorInfo> = OPERATORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<OperatorId, OperatorInfo>
);

const BASE_PLANS: {
  volumeGb: number;
  validityDays: number;
  salePrice: number;
  costPrice: number;
  oldPrice?: number;
  badge?: string;
  speedLabel: string;
  isPopular?: boolean;
}[] = [
  {
    volumeGb: 1,
    validityDays: 30,
    salePrice: 9000,
    costPrice: 7500,
    oldPrice: 10000,
    speedLabel: '4G / LTE',
  },
  {
    volumeGb: 2,
    validityDays: 30,
    salePrice: 14000,
    costPrice: 11800,
    oldPrice: 16000,
    speedLabel: '4G / LTE',
  },
  {
    volumeGb: 5,
    validityDays: 30,
    salePrice: 24000,
    costPrice: 20500,
    oldPrice: 28000,
    badge: 'Tezkor',
    speedLabel: '4G / 5G',
  },
  {
    volumeGb: 10,
    validityDays: 30,
    salePrice: 39000,
    costPrice: 33500,
    oldPrice: 45000,
    badge: 'Mashhur',
    speedLabel: '4G / 5G',
    isPopular: true,
  },
  {
    volumeGb: 20,
    validityDays: 30,
    salePrice: 59000,
    costPrice: 51000,
    oldPrice: 68000,
    badge: 'Foydali',
    speedLabel: '4G / 5G',
  },
  {
    volumeGb: 30,
    validityDays: 30,
    salePrice: 72000,
    costPrice: 62500,
    oldPrice: 84000,
    speedLabel: '4G / 5G',
  },
  {
    volumeGb: 50,
    validityDays: 30,
    salePrice: 89000,
    costPrice: 78000,
    oldPrice: 105000,
    badge: 'Tejamkor',
    speedLabel: '4G / 5G',
  },
  {
    volumeGb: 100,
    validityDays: 30,
    salePrice: 129000,
    costPrice: 112000,
    oldPrice: 155000,
    badge: 'MAX',
    speedLabel: '5G Turbo',
  },
];

// Har operator uchun kichik realistik narx farqi
const OPERATOR_PRICE_OFFSET: Record<OperatorId, number> = {
  beeline: 0,
  ucell: 1000,
  mobiuz: -500,
  uzmobile: -1000,
};

export const INITIAL_PACKAGES: InternetPackage[] = OPERATORS.flatMap((op) =>
  BASE_PLANS.map((plan) => {
    const offset = OPERATOR_PRICE_OFFSET[op.id];
    const salePrice = Math.max(5000, plan.salePrice + offset);
    const costPrice = Math.max(4000, plan.costPrice + offset);
    return {
      id: `${op.id}-${plan.volumeGb}gb`,
      operatorId: op.id,
      volumeGb: plan.volumeGb,
      title: `${plan.volumeGb} GB`,
      validityDays: plan.validityDays,
      salePrice,
      costPrice,
      oldPrice: plan.oldPrice ? plan.oldPrice + offset : undefined,
      badge: plan.badge,
      speedLabel: plan.speedLabel,
      isPopular: plan.isPopular,
    };
  })
);

export const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Raqam va operatorni tanlang',
    desc: '+998 formatidagi raqamni kiriting — tizim operatorni avtomatik aniqlaydi.',
  },
  {
    step: '2',
    title: 'Paket va to‘lov usulini belgilang',
    desc: '1 GB dan 100 GB gacha mos paketni tanlab, Click yoki Payme orqali tasdiqlang.',
  },
  {
    step: '3',
    title: 'Avtomatik ulanish (2 soniyada)',
    desc: 'Buyurtmaga unikal order_id beriladi va B2B API orqali paket bir zumda yoqiladi.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Bu ilova real pul yechadimi?',
    answer:
      'Yo‘q! Hozir ilova TEST / DEMO REJIMida ishlamoqda. Balans, Click/Payme to‘lovlari va operator javoblari sinov tariqasida simulyatsiya qilinadi.',
  },
  {
    id: 'faq-2',
    question: 'Operator avtomatik aniqlanmasa nima qilaman?',
    answer:
      'Asosiy ekrandagi Beeline, Ucell, Mobiuz yoki Uzmobile kartochkasini qo‘lda bosib tanlashingiz mumkin (masalan, raqam ko‘chirish/MNP holatlarida).',
  },
  {
    id: 'faq-3',
    question: 'Buyurtma xato (FAILED) bo‘lsa pul qaytadimi?',
    answer:
      'Ha. Har bir buyurtma idempotent order_id bilan himoyalangan. Xato yuz berganda balansga summa avtomatik qaytariladi va “Buyurtmalar” bo‘limidan qayta urinib ko‘rishingiz mumkin.',
  },
  {
    id: 'faq-4',
    question: 'Kelajakda real B2B API qanday ulanadi?',
    answer:
      'Barcha operator so‘rovlari faqat src/services/operatorApi.ts faylida jamlangan. API kalitlar olingach, faqat endpoint va headerlar yangilanadi.',
  },
];
