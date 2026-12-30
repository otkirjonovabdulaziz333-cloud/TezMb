import {
  ActivatePackageRequest,
  ActivatePackageResponse,
  OperatorId,
  Order,
} from '../types';

/**
 * ============================================================================
 * TEZMB — MARKAZIY OPERATOR B2B API SERVISI
 * ============================================================================
 *
 * Muhim:
 * Barcha mobil operatorlarga (Beeline, Ucell, Mobiuz, Uzmobile) yuboriladigan
 * so‘rovlar FAQAT shu faylda jamlangan.
 *
 * Kelajakda real B2B API kalitlari berilganda:
 * 1. `USE_MOCK_API` qiymatini `false` ga o‘zgartiring.
 * 2. `OPERATOR_B2B_CONFIG` dagi `baseUrl`, `endpoints` va `apiKey` headerlarini
 *    operator tomonidan berilgan ma’lumotlar bilan yangilang.
 * 3. `executeRealRequest` funksiyasidagi payload/response maplash qismini moslang.
 */

export const USE_MOCK_API = true;

interface OperatorEndpointConfig {
  baseUrl: string;
  activateEndpoint: string;
  statusEndpoint: string;
  timeoutMs: number;
  headers: Record<string, string>;
}

/**
 * Kelajakdagi real B2B integratsiya konfiguratsiyasi (env orqali ulash tavsiya etiladi)
 */
export const OPERATOR_B2B_CONFIG: Record<OperatorId, OperatorEndpointConfig> = {
  beeline: {
    baseUrl: 'https://api.b2b.beeline.uz/v1',
    activateEndpoint: '/packages/activate',
    statusEndpoint: '/orders/{order_id}/status',
    timeoutMs: 15000,
    headers: {
      'Content-Type': 'application/json',
      'X-API-KEY': 'YOUR_BEELINE_B2B_API_KEY',
      // Authorization: 'Bearer YOUR_BEELINE_TOKEN',
    },
  },
  ucell: {
    baseUrl: 'https://api.b2b.ucell.uz/v1',
    activateEndpoint: '/internet/bundle/activate',
    statusEndpoint: '/internet/bundle/status/{order_id}',
    timeoutMs: 15000,
    headers: {
      'Content-Type': 'application/json',
      'X-Partner-Key': 'YOUR_UCELL_B2B_API_KEY',
    },
  },
  mobiuz: {
    baseUrl: 'https://partner.mobi.uz/api/v1',
    activateEndpoint: '/services/internet/enable',
    statusEndpoint: '/services/internet/order/{order_id}',
    timeoutMs: 15000,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer YOUR_MOBIUZ_B2B_TOKEN',
    },
  },
  uzmobile: {
    baseUrl: 'https://b2b.uztelecom.uz/api/v1',
    activateEndpoint: '/uzmobile/packages/sell',
    statusEndpoint: '/uzmobile/packages/orders/{order_id}',
    timeoutMs: 15000,
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Token': 'YOUR_UZMOBILE_B2B_TOKEN',
    },
  },
};

/**
 * Idempotency kesh — bir xil `order_id` ikki marta ishlanmasligi uchun.
 * Real backendda bu ma’lumotlar bazasida (unique constraint + lock) saqlanadi.
 */
const idempotencyCache = new Map<string, ActivatePackageResponse>();
const inFlightRequests = new Map<string, Promise<ActivatePackageResponse>>();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateProviderRef(operatorId: OperatorId): string {
  const prefix = operatorId.slice(0, 2).toUpperCase();
  const random = Math.floor(10000000 + Math.random() * 90000000);
  return `${prefix}-${random}`;
}

/**
 * Mock (Demo) rejimdagi operator javobini simulyatsiya qilish.
 * - 2 soniya kutadi (real tarmoq kechikishini ko'rsatish uchun)
 * - Taxminan 85% hollarda SUCCESS, 15% hollarda FAILED qaytaradi
 *   (yoki `simulateFailure: true` berilsa aniq FAILED qaytaradi).
 */
async function executeMockRequest(
  order: Order,
  simulateFailure?: boolean
): Promise<ActivatePackageResponse> {
  await delay(2000);

  const shouldFail =
    typeof simulateFailure === 'boolean'
      ? simulateFailure
      : Math.random() < 0.15;

  const timestamp = new Date().toISOString();

  if (shouldFail) {
    const errors = [
      'Operator serveri vaqtincha band (TEST xato). Mablag‘ balansingizga qaytarildi.',
      'Abonent holatini tekshirib bo‘lmadi (DEMO timeout). Qayta urinib ko‘ring.',
    ];
    return {
      order_id: order.order_id,
      status: 'FAILED',
      message: errors[Math.floor(Math.random() * errors.length)],
      timestamp,
      isMock: true,
    };
  }

  return {
    order_id: order.order_id,
    status: 'SUCCESS',
    providerRef: generateProviderRef(order.operatorId),
    message: `${order.packageTitle} paketi ${order.phoneNumber} raqamiga muvaffaqiyatli ulandi (DEMO).`,
    timestamp,
    isMock: true,
  };
}

/**
 * Kelajakda real B2B API ulanganda shu funksiya ishlaydi.
 */
async function executeRealRequest(order: Order): Promise<ActivatePackageResponse> {
  const cfg = OPERATOR_B2B_CONFIG[order.operatorId];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);

  try {
    const response = await fetch(`${cfg.baseUrl}${cfg.activateEndpoint}`, {
      method: 'POST',
      headers: {
        ...cfg.headers,
        'Idempotency-Key': order.idempotencyKey || order.order_id,
      },
      body: JSON.stringify({
        order_id: order.order_id,
        msisdn: order.phoneNumber,
        package_id: order.packageId,
        volume_gb: order.volumeGb,
        amount: order.salePrice,
        payment_method: order.paymentMethod,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Operator API xatosi`);
    }

    const data = (await response.json()) as {
      provider_ref?: string;
      message?: string;
      status?: 'SUCCESS' | 'FAILED' | 'PENDING';
    };

    return {
      order_id: order.order_id,
      status: data.status ?? 'SUCCESS',
      providerRef: data.provider_ref,
      message: data.message ?? 'Paket muvaffaqiyatli faollashtirildi.',
      timestamp: new Date().toISOString(),
      isMock: false,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Operator API bilan bog‘lanishda kutilmagan xato yuz berdi.';
    return {
      order_id: order.order_id,
      status: 'FAILED',
      message,
      timestamp: new Date().toISOString(),
      isMock: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Asosiy eksport qilinadigan funksiya: `activatePackage(order)`.
 * Idempotency kafolati bilan ishlaydi:
 * - Agar shu `order_id` allaqachon bajarilgan bo'lsa — eski natijani qaytaradi.
 * - Agar shu `order_id` hozir jarayonda bo'lsa — o'sha Promise natijasini kutadi.
 */
export async function activatePackage(
  orderOrRequest: Order | ActivatePackageRequest
): Promise<ActivatePackageResponse> {
  const isWrapped = 'order' in orderOrRequest;
  const order = isWrapped ? orderOrRequest.order : orderOrRequest;
  const simulateFailure = isWrapped ? orderOrRequest.simulateFailure : undefined;

  const key = order.order_id;

  // 1. Allaqachon yakunlangan idempotent buyurtmani tekshirish
  const cached = idempotencyCache.get(key);
  if (cached && cached.status !== 'PENDING') {
    return cached;
  }

  // 2. Bir vaqtda yuborilgan dublikat so'rovlarni birlashtirish
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing;
  }

  const requestPromise = (async () => {
    try {
      const result = USE_MOCK_API
        ? await executeMockRequest(order, simulateFailure)
        : await executeRealRequest(order);

      // Faqat muvaffaqiyatli yoki aniq yakuniy javobni keshda saqlash
      if (result.status !== 'PENDING') {
        idempotencyCache.set(key, result);
      }
      return result;
    } catch (error) {
      const fallback: ActivatePackageResponse = {
        order_id: order.order_id,
        status: 'FAILED',
        message:
          error instanceof Error
            ? error.message
            : 'Buyurtmani bajarishda xatolik yuz berdi.',
        timestamp: new Date().toISOString(),
        isMock: USE_MOCK_API,
      };
      return fallback;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, requestPromise);
  return requestPromise;
}

/**
 * Buyurtma statusini tekshirish (real B2B API uchun tayyor wrapper).
 */
export async function checkOrderStatus(
  operatorId: OperatorId,
  orderId: string
): Promise<ActivatePackageResponse | null> {
  if (USE_MOCK_API) {
    return idempotencyCache.get(orderId) ?? null;
  }

  const cfg = OPERATOR_B2B_CONFIG[operatorId];
  const endpoint = cfg.statusEndpoint.replace('{order_id}', encodeURIComponent(orderId));

  try {
    const response = await fetch(`${cfg.baseUrl}${endpoint}`, {
      method: 'GET',
      headers: cfg.headers,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      status?: 'SUCCESS' | 'FAILED' | 'PENDING';
      provider_ref?: string;
      message?: string;
    };
    return {
      order_id: orderId,
      status: data.status ?? 'PENDING',
      providerRef: data.provider_ref,
      message: data.message ?? '',
      timestamp: new Date().toISOString(),
      isMock: false,
    };
  } catch {
    return null;
  }
}
