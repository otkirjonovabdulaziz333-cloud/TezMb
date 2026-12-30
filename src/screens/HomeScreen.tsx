import React, { useMemo, useState } from 'react';
import {
  Alert,
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import {
  DEMO_USER,
  OPERATORS,
  OPERATOR_MAP,
} from '../constants/operators';
import {
  CustomPricingConfig,
  InternetPackage,
  OperatorId,
  PackageOrderType,
  PaymentMethod,
} from '../types';
import { colors, radius, shadows, spacing } from '../theme/theme';
import {
  calcDiscountPercent,
  detectOperatorByPhone,
  extractLocalDigits,
  formatCurrency,
  formatUzPhoneDisplay,
  isValidUzPhone,
  normalizeUzPhone,
} from '../utils/format';
import {
  PurchaseModal,
  PurchasePreviewDetails,
} from '../components/PurchaseModal';
import { FaqFooter } from '../components/FaqFooter';

interface HomeScreenProps {
  packages: InternetPackage[];
  customPricing: CustomPricingConfig;
  balance: number;
  isSubmitting: boolean;
  onPurchase: (params: {
    operatorId: OperatorId;
    phoneNumber: string;
    pkg: InternetPackage;
    orderType: PackageOrderType;
    basePrice: number;
    markupAmount: number;
    paymentMethod: PaymentMethod;
    simulateFailure: boolean;
  }) => Promise<void>;
}

const CUSTOM_PRESETS = [5, 15, 25, 50, 75, 100];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  packages,
  customPricing,
  balance,
  isSubmitting,
  onPurchase,
}) => {
  const [selectedOperator, setSelectedOperator] =
    useState<OperatorId>('beeline');
  const [localDigits, setLocalDigits] = useState<string>(
    DEMO_USER.defaultPhone
  );
  const [autoDetectedOp, setAutoDetectedOp] = useState<OperatorId | null>(
    'beeline'
  );
  const [packageMode, setPackageMode] = useState<PackageOrderType>('ready');
  const [customGb, setCustomGb] = useState<number>(15);
  const [customGbInput, setCustomGbInput] = useState<string>('15');
  const [sliderWidth, setSliderWidth] = useState<number>(260);

  const [purchasePreview, setPurchasePreview] =
    useState<PurchasePreviewDetails | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const activeOperator = OPERATOR_MAP[selectedOperator];
  const phoneValid = isValidUzPhone(localDigits);

  const operatorPackages = useMemo(
    () => packages.filter((p) => p.operatorId === selectedOperator),
    [packages, selectedOperator]
  );

  // Custom GB live calculation
  const customCalc = useMemo(() => {
    const gb = Math.min(100, Math.max(1, customGb));
    const basePrice = Math.round(gb * customPricing.basePricePerGb);
    const markupAmount = Math.round(
      basePrice * (customPricing.markupPercent / 100)
    );
    const totalPrice = basePrice + markupAmount;
    const costPrice = Math.round(basePrice * 0.85);
    return {
      gb,
      basePrice,
      markupAmount,
      totalPrice,
      costPrice,
    };
  }, [customGb, customPricing]);

  const handlePhoneChange = (text: string) => {
    const digits = extractLocalDigits(text);
    setLocalDigits(digits);

    const detected = detectOperatorByPhone(digits);
    setAutoDetectedOp(detected);
    if (detected) {
      setSelectedOperator(detected);
    }
  };

  const handleUseMyNumber = () => {
    Haptics.selectionAsync().catch(() => {});
    setLocalDigits(DEMO_USER.defaultPhone);
    const detected = detectOperatorByPhone(DEMO_USER.defaultPhone);
    setAutoDetectedOp(detected);
    if (detected) {
      setSelectedOperator(detected);
    }
  };

  const handleSelectOperator = (opId: OperatorId) => {
    Haptics.selectionAsync().catch(() => {});
    setSelectedOperator(opId);
  };

  const updateCustomGb = (val: number) => {
    const clamped = Math.min(100, Math.max(1, Math.round(val)));
    setCustomGb(clamped);
    setCustomGbInput(String(clamped));
  };

  const handleCustomInputChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    setCustomGbInput(digits);
    if (!digits) return;
    const parsed = parseInt(digits, 10);
    if (Number.isFinite(parsed)) {
      setCustomGb(Math.min(100, Math.max(1, parsed)));
    }
  };

  const handleSliderLayout = (e: LayoutChangeEvent) => {
    setSliderWidth(Math.max(120, e.nativeEvent.layout.width));
  };

  const handleSliderTouch = (locationX: number) => {
    const ratio = Math.min(1, Math.max(0, locationX / sliderWidth));
    const value = Math.round(1 + ratio * 99);
    updateCustomGb(value);
  };

  const ensureValidPhone = (): boolean => {
    if (!phoneValid) {
      Alert.alert(
        'Raqam noto‘g‘ri',
        'Iltimos, +998 formatida 9 xonali telefon raqamini to‘liq kiriting (masalan: 90 123 45 67).'
      );
      return false;
    }
    return true;
  };

  const handleOpenReadyPackage = (pkg: InternetPackage) => {
    if (!ensureValidPhone()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setPurchasePreview({
      pkg,
      orderType: 'ready',
      basePrice: pkg.salePrice,
      markupAmount: 0,
      markupPercent: 0,
    });
    setModalVisible(true);
  };

  const handleOpenCustomPackage = () => {
    if (!ensureValidPhone()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const customPkg: InternetPackage = {
      id: `${selectedOperator}-custom-${customCalc.gb}gb`,
      operatorId: selectedOperator,
      volumeGb: customCalc.gb,
      title: `${customCalc.gb} GB`,
      validityDays: 30,
      salePrice: customCalc.totalPrice,
      costPrice: customCalc.costPrice,
      speedLabel: '4G / 5G',
      badge: 'Custom GB',
    };
    setPurchasePreview({
      pkg: customPkg,
      orderType: 'custom',
      basePrice: customCalc.basePrice,
      markupAmount: customCalc.markupAmount,
      markupPercent: customPricing.markupPercent,
    });
    setModalVisible(true);
  };

  const handleConfirmPurchase = async (
    paymentMethod: PaymentMethod,
    simulateFailure: boolean
  ) => {
    if (!purchasePreview) return;
    await onPurchase({
      operatorId: selectedOperator,
      phoneNumber: normalizeUzPhone(localDigits),
      pkg: purchasePreview.pkg,
      orderType: purchasePreview.orderType,
      basePrice: purchasePreview.basePrice,
      markupAmount: purchasePreview.markupAmount,
      paymentMethod,
      simulateFailure,
    });
    setModalVisible(false);
    setPurchasePreview(null);
  };

  const sliderPercent = ((customCalc.gb - 1) / 99) * 100;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Phone Input Section */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Telefon raqam</Text>
            <Text style={styles.sectionSubtitle}>
              Raqam kiritilganda operator avtomatik aniqlanadi
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleUseMyNumber}
            style={styles.myNumberBtn}
          >
            <Ionicons
              name="person-circle-outline"
              size={15}
              color={colors.primary600}
            />
            <Text style={styles.myNumberText}>Mening raqamim</Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.phoneInputBox,
            phoneValid && styles.phoneInputBoxValid,
            !phoneValid && localDigits.length > 0 && styles.phoneInputBoxWarn,
          ]}
        >
          <View style={styles.countryPrefix}>
            <Text style={styles.flagText}>🇺🇿</Text>
            <Text style={styles.prefixCode}>+998</Text>
          </View>

          <TextInput
            value={formatUzPhoneDisplay(localDigits)}
            onChangeText={handlePhoneChange}
            placeholder="90 123 45 67"
            placeholderTextColor={colors.slate400}
            keyboardType="phone-pad"
            maxLength={12}
            style={styles.phoneInput}
          />

          {localDigits.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                setLocalDigits('');
                setAutoDetectedOp(null);
              }}
              style={styles.clearBtn}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.slate400}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Auto-detection status */}
        <View style={styles.detectRow}>
          {autoDetectedOp ? (
            <View style={styles.detectChip}>
              <View
                style={[
                  styles.detectDot,
                  { backgroundColor: OPERATOR_MAP[autoDetectedOp].brandColor },
                ]}
              />
              <Text style={styles.detectText}>
                Aniqlangan operator:{' '}
                <Text style={styles.detectBold}>
                  {OPERATOR_MAP[autoDetectedOp].name}
                </Text>
              </Text>
            </View>
          ) : (
            <Text style={styles.detectHint}>
              Prefiks bo‘yicha aniqlash: 90/91 Beeline, 93/94/50 Ucell, 97/88
              Mobiuz, 99/95/77 Uzmobile
            </Text>
          )}
        </View>
      </View>

      {/* Operator Selection Cards */}
      <View style={styles.sectionHeaderOnly}>
        <Text style={styles.sectionTitle}>Mobil operatorni tanlang</Text>
        <Text style={styles.ussdPill}>USSD: {activeOperator.ussdCode}</Text>
      </View>

      <View style={styles.operatorsGrid}>
        {OPERATORS.map((op) => {
          const isSelected = op.id === selectedOperator;
          return (
            <TouchableOpacity
              key={op.id}
              activeOpacity={0.85}
              onPress={() => handleSelectOperator(op.id)}
              style={[
                styles.operatorCard,
                isSelected && {
                  borderColor: op.brandColor,
                  backgroundColor: op.softBg,
                },
              ]}
            >
              <View style={styles.operatorTopRow}>
                <View
                  style={[
                    styles.operatorAvatar,
                    { backgroundColor: op.brandColor },
                  ]}
                >
                  <Text
                    style={[
                      styles.operatorAvatarText,
                      { color: op.textColorOnBrand },
                    ]}
                  >
                    {op.shortName}
                  </Text>
                </View>

                {isSelected && (
                  <View
                    style={[
                      styles.selectedCheck,
                      { backgroundColor: op.brandColor },
                    ]}
                  >
                    <Ionicons
                      name="checkmark"
                      size={12}
                      color={op.textColorOnBrand}
                    />
                  </View>
                )}
              </View>

              <Text style={styles.operatorName}>{op.name}</Text>
              <Text style={styles.operatorPrefixes}>Kod: {op.tagline}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Packages Section Header */}
      <View style={styles.packagesHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            {activeOperator.name} — Paketlar
          </Text>
          <Text style={styles.sectionSubtitle}>
            Tayyor paket (ustamasiz) yoki kerakli GB miqdorini tanlang
          </Text>
        </View>
      </View>

      {/* Mode Switcher Tabs: Tayyor paketlar vs O'zim tanlayman (Custom GB) */}
      <View style={styles.modeTabs}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPackageMode('ready')}
          style={[
            styles.modeTab,
            packageMode === 'ready' && styles.modeTabActive,
          ]}
        >
          <Ionicons
            name="apps-outline"
            size={15}
            color={
              packageMode === 'ready' ? colors.primary600 : colors.slate500
            }
          />
          <Text
            style={[
              styles.modeTabText,
              packageMode === 'ready' && styles.modeTabTextActive,
            ]}
          >
            Tayyor paketlar
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setPackageMode('custom')}
          style={[
            styles.modeTab,
            packageMode === 'custom' && styles.modeTabActive,
          ]}
        >
          <Ionicons
            name="options-outline"
            size={15}
            color={
              packageMode === 'custom' ? colors.primary600 : colors.slate500
            }
          />
          <Text
            style={[
              styles.modeTabText,
              packageMode === 'custom' && styles.modeTabTextActive,
            ]}
          >
            O‘zim tanlayman (Custom GB)
          </Text>
        </TouchableOpacity>
      </View>

      {/* MODE 1: Tayyor paketlar */}
      {packageMode === 'ready' ? (
        <>
          <View style={styles.noMarkupBanner}>
            <Ionicons
              name="checkmark-circle"
              size={16}
              color={colors.emerald700}
            />
            <Text style={styles.noMarkupBannerText}>
              Ustamasiz — barcha standart operator paketlari 0% komissiya bilan
            </Text>
          </View>

          <View style={styles.packagesGrid}>
            {operatorPackages.map((pkg) => {
              const discount = calcDiscountPercent(pkg.salePrice, pkg.oldPrice);
              return (
                <TouchableOpacity
                  key={pkg.id}
                  activeOpacity={0.85}
                  onPress={() => handleOpenReadyPackage(pkg)}
                  style={[
                    styles.packageCard,
                    pkg.isPopular && {
                      borderColor: activeOperator.brandColor,
                      borderWidth: 1.5,
                    },
                  ]}
                >
                  {/* Top Badges */}
                  <View style={styles.pkgBadgeRow}>
                    <View style={styles.noMarkupBadge}>
                      <Text style={styles.noMarkupBadgeText}>Ustamasiz</Text>
                    </View>

                    {discount !== null && (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountText}>-{discount}%</Text>
                      </View>
                    )}
                  </View>

                  {/* Volume */}
                  <Text style={styles.pkgVolume}>{pkg.title}</Text>

                  {/* Meta */}
                  <View style={styles.pkgMetaRow}>
                    <View style={styles.metaChip}>
                      <Ionicons
                        name="time-outline"
                        size={12}
                        color={colors.slate500}
                      />
                      <Text style={styles.metaText}>
                        {pkg.validityDays} kun
                      </Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Ionicons
                        name="speedometer-outline"
                        size={12}
                        color={colors.slate500}
                      />
                      <Text style={styles.metaText}>{pkg.speedLabel}</Text>
                    </View>
                  </View>

                  {/* Price + Buy CTA */}
                  <View style={styles.pkgFooter}>
                    <View>
                      {pkg.oldPrice && pkg.oldPrice > pkg.salePrice && (
                        <Text style={styles.oldPrice}>
                          {formatCurrency(pkg.oldPrice)}
                        </Text>
                      )}
                      <Text style={styles.salePrice}>
                        {formatCurrency(pkg.salePrice)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.buyArrowBtn,
                        { backgroundColor: activeOperator.brandColor },
                      ]}
                    >
                      <Ionicons
                        name="arrow-forward"
                        size={16}
                        color={activeOperator.textColorOnBrand}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </>
      ) : (
        /* MODE 2: O'zim tanlayman (Custom GB) */
        <View style={styles.customCard}>
          <View style={styles.customTopRow}>
            <View>
              <Text style={styles.customLabel}>Kerakli internet hajmi</Text>
              <Text style={styles.customSub}>1 GB dan 100 GB gacha tanlang</Text>
            </View>
            <View style={styles.gbInputWrap}>
              <TextInput
                value={customGbInput}
                onChangeText={handleCustomInputChange}
                onBlur={() => setCustomGbInput(String(customCalc.gb))}
                keyboardType="number-pad"
                maxLength={3}
                style={styles.gbTextInput}
              />
              <Text style={styles.gbUnit}>GB</Text>
            </View>
          </View>

          {/* Interactive Slider + Stepper */}
          <View style={styles.sliderSection}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => updateCustomGb(customCalc.gb - 1)}
              style={styles.stepperBtn}
            >
              <Ionicons name="remove" size={18} color={colors.slate700} />
            </TouchableOpacity>

            <View
              style={styles.sliderTrackWrap}
              onLayout={handleSliderLayout}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={(e) =>
                handleSliderTouch(e.nativeEvent.locationX)
              }
              onResponderMove={(e) =>
                handleSliderTouch(e.nativeEvent.locationX)
              }
            >
              <View style={styles.sliderTrack}>
                <View
                  style={[
                    styles.sliderFill,
                    {
                      width: `${sliderPercent}%`,
                      backgroundColor: activeOperator.brandColor,
                    },
                  ]}
                />
              </View>
              <View
                style={[
                  styles.sliderThumb,
                  {
                    left: `${sliderPercent}%`,
                    borderColor: activeOperator.brandColor,
                  },
                ]}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => updateCustomGb(customCalc.gb + 1)}
              style={styles.stepperBtn}
            >
              <Ionicons name="add" size={18} color={colors.slate700} />
            </TouchableOpacity>
          </View>

          <View style={styles.sliderScaleRow}>
            <Text style={styles.sliderScaleText}>1 GB</Text>
            <Text style={styles.sliderScaleText}>50 GB</Text>
            <Text style={styles.sliderScaleText}>100 GB</Text>
          </View>

          {/* Quick GB Presets */}
          <View style={styles.presetsRow}>
            {CUSTOM_PRESETS.map((preset) => {
              const active = customCalc.gb === preset;
              return (
                <TouchableOpacity
                  key={preset}
                  activeOpacity={0.8}
                  onPress={() => updateCustomGb(preset)}
                  style={[
                    styles.presetChip,
                    active && styles.presetChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      active && styles.presetChipTextActive,
                    ]}
                  >
                    {preset} GB
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Price Breakdown */}
          <View style={styles.breakdownBox}>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                Asosiy narx ({customCalc.gb} GB ×{' '}
                {formatCurrency(customPricing.basePricePerGb)})
              </Text>
              <Text style={styles.breakdownValue}>
                {formatCurrency(customCalc.basePrice)}
              </Text>
            </View>

            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                Xizmat haqi (ustama {customPricing.markupPercent}%)
              </Text>
              <Text style={styles.breakdownMarkup}>
                +{formatCurrency(customCalc.markupAmount)}
              </Text>
            </View>

            <View style={styles.breakdownDivider} />

            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownTotalLabel}>Jami to‘lov</Text>
              <Text style={styles.breakdownTotalValue}>
                {formatCurrency(customCalc.totalPrice)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenCustomPackage}
            style={[
              styles.customBuyBtn,
              { backgroundColor: colors.primary600 },
            ]}
          >
            <Ionicons name="flash" size={18} color={colors.white} />
            <Text style={styles.customBuyBtnText}>
              {customCalc.gb} GB sotib olish —{' '}
              {formatCurrency(customCalc.totalPrice)}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* How it works + FAQ + Company Info + Telegram */}
      <FaqFooter />

      {/* Purchase Bottom Sheet Modal */}
      <PurchaseModal
        visible={modalVisible}
        operator={activeOperator}
        preview={purchasePreview}
        normalizedPhone={normalizeUzPhone(localDigits)}
        balance={balance}
        isSubmitting={isSubmitting}
        onClose={() => setModalVisible(false)}
        onConfirm={handleConfirmPurchase}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  content: {
    padding: spacing.base,
    paddingBottom: spacing['2xl'],
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionHeaderOnly: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.slate900,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
  },
  ussdPill: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.slate600,
    backgroundColor: colors.slate200,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  myNumberBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary50,
    borderWidth: 1,
    borderColor: colors.primary100,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  myNumberText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary600,
  },
  phoneInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.slate50,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    height: 52,
  },
  phoneInputBoxValid: {
    borderColor: colors.emerald600,
    backgroundColor: colors.white,
  },
  phoneInputBoxWarn: {
    borderColor: colors.amber500,
    backgroundColor: colors.white,
  },
  countryPrefix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: spacing.sm,
    borderRightWidth: 1,
    borderRightColor: colors.slate200,
    marginRight: spacing.sm,
  },
  flagText: {
    fontSize: 16,
  },
  prefixCode: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.slate900,
  },
  phoneInput: {
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
    color: colors.slate900,
    letterSpacing: 0.4,
  },
  clearBtn: {
    padding: 4,
  },
  detectRow: {
    marginTop: spacing.sm,
  },
  detectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detectDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
  },
  detectText: {
    fontSize: 12,
    color: colors.slate600,
  },
  detectBold: {
    fontWeight: '800',
    color: colors.slate900,
  },
  detectHint: {
    fontSize: 11,
    color: colors.slate400,
    lineHeight: 16,
  },
  operatorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  operatorCard: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  operatorTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  operatorAvatar: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  operatorAvatarText: {
    fontSize: 13,
    fontWeight: '900',
  },
  selectedCheck: {
    width: 20,
    height: 20,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  operatorName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.slate900,
  },
  operatorPrefixes: {
    fontSize: 11,
    color: colors.slate500,
    fontWeight: '600',
    marginTop: 2,
  },
  packagesHeader: {
    marginBottom: spacing.sm,
  },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: colors.slate200,
    borderRadius: radius.lg,
    padding: 4,
    gap: 4,
    marginBottom: spacing.md,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: radius.md,
  },
  modeTabActive: {
    backgroundColor: colors.white,
    ...shadows.sm,
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate600,
  },
  modeTabTextActive: {
    color: colors.primary600,
    fontWeight: '800',
  },
  noMarkupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald100,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    marginBottom: spacing.md,
  },
  noMarkupBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.emerald700,
  },
  packagesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  packageCard: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  pkgBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 22,
    marginBottom: spacing.xs,
  },
  noMarkupBadge: {
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald100,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  noMarkupBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.emerald700,
  },
  discountBadge: {
    backgroundColor: colors.amber50,
    borderRadius: radius.full,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.amber100,
  },
  discountText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.amber700,
  },
  pkgVolume: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.slate900,
    marginBottom: spacing.xs,
  },
  pkgMetaRow: {
    gap: 4,
    marginBottom: spacing.md,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: colors.slate500,
    fontWeight: '600',
  },
  pkgFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  oldPrice: {
    fontSize: 11,
    color: colors.slate400,
    textDecorationLine: 'line-through',
  },
  salePrice: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.slate900,
  },
  buyArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  customTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  customLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.slate900,
  },
  customSub: {
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
  },
  gbInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary50,
    borderWidth: 1.5,
    borderColor: colors.primary100,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  gbTextInput: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.primary700,
    minWidth: 38,
    textAlign: 'center',
    padding: 0,
  },
  gbUnit: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary600,
  },
  sliderSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 6,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sliderTrackWrap: {
    flex: 1,
    height: 32,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.slate200,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  sliderThumb: {
    position: 'absolute',
    width: 22,
    height: 22,
    marginLeft: -11,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    borderWidth: 3,
    ...shadows.sm,
  },
  sliderScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 44,
    marginBottom: spacing.md,
  },
  sliderScaleText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.slate400,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.base,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.slate100,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  presetChipActive: {
    backgroundColor: colors.primary600,
    borderColor: colors.primary600,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate700,
  },
  presetChipTextActive: {
    color: colors.white,
  },
  breakdownBox: {
    backgroundColor: colors.slate50,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    gap: 8,
    marginBottom: spacing.base,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  breakdownLabel: {
    flex: 1,
    fontSize: 12,
    color: colors.slate600,
    fontWeight: '600',
  },
  breakdownValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.slate900,
  },
  breakdownMarkup: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.amber700,
  },
  breakdownDivider: {
    height: 1,
    backgroundColor: colors.slate200,
    marginVertical: 2,
  },
  breakdownTotalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.slate900,
  },
  breakdownTotalValue: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.primary600,
  },
  customBuyBtn: {
    borderRadius: radius.lg,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadows.sm,
  },
  customBuyBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
