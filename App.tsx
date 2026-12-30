import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  DEFAULT_CUSTOM_PRICING,
  DEMO_USER,
  INITIAL_PACKAGES,
} from './src/constants/operators';
import {
  CustomPricingConfig,
  InternetPackage,
  OperatorId,
  Order,
  PackageOrderType,
  PackagePriceOverride,
  PaymentMethod,
  TabKey,
} from './src/types';
import { activatePackage } from './src/services/operatorApi';
import {
  clearAllDemoData,
  loadCustomPricing,
  loadDemoBalance,
  loadOrders,
  loadPriceOverrides,
  saveCustomPricing,
  saveDemoBalance,
  saveOrders,
  savePriceOverrides,
} from './src/services/storage';
import { TopHeader } from './src/components/TopHeader';
import { BottomTabBar } from './src/components/BottomTabBar';
import { HomeScreen } from './src/screens/HomeScreen';
import { OrdersScreen } from './src/screens/OrdersScreen';
import { AdminScreen } from './src/screens/AdminScreen';
import { colors } from './src/theme/theme';
import { formatCurrency, generateOrderId } from './src/utils/format';

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [orders, setOrders] = useState<Order[]>([]);
  const [balance, setBalance] = useState<number>(DEMO_USER.initialBalance);
  const [priceOverrides, setPriceOverrides] = useState<
    Record<string, PackagePriceOverride>
  >({});
  const [customPricing, setCustomPricing] = useState<CustomPricingConfig>(
    DEFAULT_CUSTOM_PRICING
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initial load from AsyncStorage
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [storedOrders, storedBalance, storedOverrides, storedCustomPricing] =
        await Promise.all([
          loadOrders(),
          loadDemoBalance(),
          loadPriceOverrides(),
          loadCustomPricing(),
        ]);
      if (!mounted) return;
      setOrders(storedOrders);
      setBalance(storedBalance);
      setPriceOverrides(storedOverrides);
      setCustomPricing(storedCustomPricing);
      setIsReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Merge initial packages with admin price overrides
  const packages = useMemo<InternetPackage[]>(() => {
    return INITIAL_PACKAGES.map((pkg) => {
      const override = priceOverrides[pkg.id];
      if (!override) return pkg;
      return {
        ...pkg,
        salePrice: override.salePrice,
        costPrice: override.costPrice,
      };
    });
  }, [priceOverrides]);

  const persistOrders = useCallback((nextOrders: Order[]) => {
    setOrders(nextOrders);
    saveOrders(nextOrders);
  }, []);

  const persistBalance = useCallback((nextBalance: number) => {
    setBalance(nextBalance);
    saveDemoBalance(nextBalance);
  }, []);

  const handlePurchase = async (params: {
    operatorId: OperatorId;
    phoneNumber: string;
    pkg: InternetPackage;
    orderType: PackageOrderType;
    basePrice: number;
    markupAmount: number;
    paymentMethod: PaymentMethod;
    simulateFailure: boolean;
  }) => {
    if (isSubmitting) return;

    const {
      operatorId,
      phoneNumber,
      pkg,
      orderType,
      basePrice,
      markupAmount,
      paymentMethod,
      simulateFailure,
    } = params;

    if (balance < pkg.salePrice) {
      Alert.alert(
        'Mablag‘ yetarli emas',
        `Demo balansingizda ${formatCurrency(balance)} mavjud. Admin bo‘limidan balansni tiklashingiz mumkin.`
      );
      return;
    }

    setIsSubmitting(true);
    const now = new Date().toISOString();
    const orderId = generateOrderId();

    const newOrder: Order = {
      order_id: orderId,
      idempotencyKey: orderId,
      operatorId,
      phoneNumber,
      packageId: pkg.id,
      packageTitle: pkg.title,
      volumeGb: pkg.volumeGb,
      validityDays: pkg.validityDays,
      orderType,
      basePrice,
      markupAmount,
      salePrice: pkg.salePrice,
      costPrice: pkg.costPrice,
      paymentMethod,
      status: 'PENDING',
      createdAt: now,
      updatedAt: now,
      message: 'Operatorga so‘rov yuborilmoqda...',
    };

    // 1. Deduct demo balance & save PENDING order immediately
    const deductedBalance = balance - pkg.salePrice;
    persistBalance(deductedBalance);
    const withPending = [newOrder, ...orders];
    persistOrders(withPending);

    try {
      // 2. Call central operator API (mock 2s delay or real B2B in future)
      const response = await activatePackage({
        order: newOrder,
        simulateFailure,
      });

      const updatedOrder: Order = {
        ...newOrder,
        status: response.status,
        providerRef: response.providerRef,
        message: response.message,
        updatedAt: response.timestamp,
      };

      const finalOrders = withPending.map((o) =>
        o.order_id === orderId ? updatedOrder : o
      );
      persistOrders(finalOrders);

      if (response.status === 'SUCCESS') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
        Alert.alert(
          'Muvaffaqiyatli ulandi!',
          `${pkg.title} paketi ${phoneNumber} raqamiga faollashtirildi.\n\nOrder ID: ${orderId}`,
          [
            { text: 'OK' },
            {
              text: 'Buyurtmalar',
              onPress: () => setActiveTab('orders'),
            },
          ]
        );
      } else {
        // Refund demo balance on FAILED
        const refundedBalance = deductedBalance + pkg.salePrice;
        persistBalance(refundedBalance);
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error
        ).catch(() => {});
        Alert.alert(
          'Buyurtma bajarilmadi (FAILED)',
          `${response.message}\n\nOrder ID: ${orderId}`
        );
      }
    } catch {
      const refundedBalance = deductedBalance + pkg.salePrice;
      persistBalance(refundedBalance);
      const failedOrder: Order = {
        ...newOrder,
        status: 'FAILED',
        message: 'Kutilmagan tizim xatoligi. Balans qaytarildi.',
        updatedAt: new Date().toISOString(),
      };
      persistOrders(
        withPending.map((o) => (o.order_id === orderId ? failedOrder : o))
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryOrder = (failedOrder: Order) => {
    const isCustom = failedOrder.orderType === 'custom';
    const pkg: InternetPackage | undefined = isCustom
      ? {
          id: failedOrder.packageId,
          operatorId: failedOrder.operatorId,
          volumeGb: failedOrder.volumeGb,
          title: failedOrder.packageTitle,
          validityDays: failedOrder.validityDays,
          salePrice: failedOrder.salePrice,
          costPrice: failedOrder.costPrice,
          speedLabel: '4G / 5G',
          badge: 'Custom GB',
        }
      : packages.find((p) => p.id === failedOrder.packageId);

    if (!pkg) {
      Alert.alert('Xatolik', 'Ushbu paket katalogda topilmadi.');
      return;
    }
    Alert.alert(
      'Qayta urinish',
      `${failedOrder.packageTitle} paketini ${failedOrder.phoneNumber} raqamiga yangi order_id bilan qayta yuborishni tasdiqlaysizmi?`,
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'Yuborish',
          onPress: () =>
            handlePurchase({
              operatorId: failedOrder.operatorId,
              phoneNumber: failedOrder.phoneNumber,
              pkg,
              orderType: failedOrder.orderType ?? 'ready',
              basePrice: failedOrder.basePrice ?? pkg.salePrice,
              markupAmount: failedOrder.markupAmount ?? 0,
              paymentMethod: failedOrder.paymentMethod,
              simulateFailure: false,
            }),
        },
      ]
    );
  };

  const handleUpdateCustomPricing = (config: CustomPricingConfig) => {
    setCustomPricing(config);
    saveCustomPricing(config);
  };

  const handleUpdatePackagePrice = (
    packageId: string,
    salePrice: number,
    costPrice: number
  ) => {
    const next = {
      ...priceOverrides,
      [packageId]: { salePrice, costPrice },
    };
    setPriceOverrides(next);
    savePriceOverrides(next);
  };

  const handleResetPrices = () => {
    setPriceOverrides({});
    savePriceOverrides({});
    Alert.alert('Tayyor', 'Barcha paket narxlari boshlang‘ich holatga qaytarildi.');
  };

  const handleResetBalance = () => {
    persistBalance(DEMO_USER.initialBalance);
    Alert.alert(
      'Balans yangilandi',
      `Demo balansingiz ${formatCurrency(DEMO_USER.initialBalance)} ga tiklandi.`
    );
  };

  const handleClearDemoData = async () => {
    await clearAllDemoData();
    setOrders([]);
    setBalance(DEMO_USER.initialBalance);
    setPriceOverrides({});
    setCustomPricing(DEFAULT_CUSTOM_PRICING);
    Alert.alert('Tozalandi', 'Barcha demo ma’lumotlar boshlang‘ich holatga qaytarildi.');
  };

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <View style={styles.splash}>
          <ActivityIndicator size="large" color={colors.primary600} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style="dark" />
        <TopHeader
          balance={balance}
          onBalancePress={() => setActiveTab('admin')}
        />

        <View style={styles.body}>
          {activeTab === 'home' && (
            <HomeScreen
              packages={packages}
              customPricing={customPricing}
              balance={balance}
              isSubmitting={isSubmitting}
              onPurchase={handlePurchase}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersScreen
              orders={orders}
              onRetryOrder={handleRetryOrder}
            />
          )}

          {activeTab === 'admin' && (
            <AdminScreen
              orders={orders}
              packages={packages}
              customPricing={customPricing}
              balance={balance}
              onUpdateCustomPricing={handleUpdateCustomPricing}
              onUpdatePackagePrice={handleUpdatePackagePrice}
              onResetPrices={handleResetPrices}
              onResetBalance={handleResetBalance}
              onClearDemoData={handleClearDemoData}
            />
          )}
        </View>

        <BottomTabBar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          ordersCount={orders.length}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  body: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.slate50,
  },
});
