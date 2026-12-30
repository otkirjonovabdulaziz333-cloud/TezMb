import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CustomPricingConfig,
  Order,
  PackagePriceOverride,
} from '../types';
import { DEFAULT_CUSTOM_PRICING, DEMO_USER } from '../constants/operators';

const STORAGE_KEYS = {
  ORDERS: '@tezmb/orders_v1',
  BALANCE: '@tezmb/demo_balance_v1',
  PRICE_OVERRIDES: '@tezmb/price_overrides_v1',
  CUSTOM_PRICING: '@tezmb/custom_pricing_v1',
} as const;

export async function loadOrders(): Promise<Order[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch (error) {
    console.warn('Buyurtmalarni o‘qishda xatolik:', error);
    return [];
  }
}

export async function saveOrders(orders: Order[]): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  } catch (error) {
    console.warn('Buyurtmalarni saqlashda xatolik:', error);
  }
}

export async function loadDemoBalance(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.BALANCE);
    if (raw === null) return DEMO_USER.initialBalance;
    const val = Number(raw);
    return Number.isFinite(val) ? val : DEMO_USER.initialBalance;
  } catch {
    return DEMO_USER.initialBalance;
  }
}

export async function saveDemoBalance(balance: number): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.BALANCE, String(Math.round(balance)));
  } catch (error) {
    console.warn('Balansni saqlashda xatolik:', error);
  }
}

export async function loadPriceOverrides(): Promise<
  Record<string, PackagePriceOverride>
> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.PRICE_OVERRIDES);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function savePriceOverrides(
  overrides: Record<string, PackagePriceOverride>
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.PRICE_OVERRIDES,
      JSON.stringify(overrides)
    );
  } catch (error) {
    console.warn('Narxlarni saqlashda xatolik:', error);
  }
}

export async function loadCustomPricing(): Promise<CustomPricingConfig> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_PRICING);
    if (!raw) return DEFAULT_CUSTOM_PRICING;
    const parsed = JSON.parse(raw) as Partial<CustomPricingConfig>;
    return {
      basePricePerGb:
        typeof parsed.basePricePerGb === 'number' && parsed.basePricePerGb > 0
          ? parsed.basePricePerGb
          : DEFAULT_CUSTOM_PRICING.basePricePerGb,
      markupPercent:
        typeof parsed.markupPercent === 'number' && parsed.markupPercent >= 0
          ? parsed.markupPercent
          : DEFAULT_CUSTOM_PRICING.markupPercent,
    };
  } catch {
    return DEFAULT_CUSTOM_PRICING;
  }
}

export async function saveCustomPricing(
  config: CustomPricingConfig
): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.CUSTOM_PRICING,
      JSON.stringify(config)
    );
  } catch (error) {
    console.warn('Custom narx sozlamalarini saqlashda xatolik:', error);
  }
}

export async function clearAllDemoData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.ORDERS,
      STORAGE_KEYS.BALANCE,
      STORAGE_KEYS.PRICE_OVERRIDES,
      STORAGE_KEYS.CUSTOM_PRICING,
    ]);
  } catch (error) {
    console.warn('Ma’lumotlarni tozalashda xatolik:', error);
  }
}
