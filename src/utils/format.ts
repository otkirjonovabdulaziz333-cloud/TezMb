import { OperatorId } from '../types';
import { OPERATORS } from '../constants/operators';

/** Faqat raqamlarni ajratib oladi (9 ta raqam: XX XXX XX XX) */
export function extractLocalDigits(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('998')) {
    return digits.slice(3, 12);
  }
  return digits.slice(0, 9);
}

/** UI uchun chiroyli formatlash: "90 123 45 67" */
export function formatUzPhoneDisplay(localDigits: string): string {
  const d = extractLocalDigits(localDigits);
  const parts: string[] = [];
  if (d.length > 0) parts.push(d.slice(0, 2));
  if (d.length > 2) parts.push(d.slice(2, 5));
  if (d.length > 5) parts.push(d.slice(5, 7));
  if (d.length > 7) parts.push(d.slice(7, 9));
  return parts.join(' ');
}

/** E.164 ko'rinishida saqlash uchun: "+998901234567" */
export function normalizeUzPhone(localDigits: string): string {
  return `+998${extractLocalDigits(localDigits)}`;
}

export function formatFullPhone(normalized: string): string {
  return `+998 ${formatUzPhoneDisplay(normalized)}`;
}

export function isValidUzPhone(localDigits: string): boolean {
  return extractLocalDigits(localDigits).length === 9;
}

/** Raqam prefiksi bo'yicha operatorni avtomatik aniqlash */
export function detectOperatorByPhone(localDigits: string): OperatorId | null {
  const d = extractLocalDigits(localDigits);
  if (d.length < 2) return null;
  const prefix = d.slice(0, 2);
  const match = OPERATORS.find((op) => op.prefixes.includes(prefix));
  return match ? match.id : null;
}

/** Narxni so'm formatida ko'rsatish: "39 000 so'm" */
export function formatCurrency(amount: number, showSuffix = true): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return showSuffix ? `${formatted} so‘m` : formatted;
}

/** Chegirma foizini hisoblash */
export function calcDiscountPercent(salePrice: number, oldPrice?: number): number | null {
  if (!oldPrice || oldPrice <= salePrice) return null;
  return Math.round(((oldPrice - salePrice) / oldPrice) * 100);
}

/** Sanani o'zbekcha qisqa ko'rinishda chiqarish */
export function formatDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${mins}`;
  } catch {
    return isoString;
  }
}

/** Unikal order_id yaratish (idempotency uchun) */
export function generateOrderId(): string {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const timePart = String(Date.now()).slice(-4);
  return `TMB-${y}${m}${d}-${timePart}${rand}`;
}
