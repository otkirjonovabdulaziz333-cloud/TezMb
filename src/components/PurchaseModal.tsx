import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  InternetPackage,
  OperatorInfo,
  PackageOrderType,
  PaymentMethod,
} from '../types';
import { colors, radius, shadows, spacing } from '../theme/theme';
import { formatCurrency, formatFullPhone } from '../utils/format';

export interface PurchasePreviewDetails {
  pkg: InternetPackage;
  orderType: PackageOrderType;
  basePrice: number;
  markupAmount: number;
  markupPercent: number;
}

interface PurchaseModalProps {
  visible: boolean;
  operator: OperatorInfo;
  preview: PurchasePreviewDetails | null;
  normalizedPhone: string;
  balance: number;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (paymentMethod: PaymentMethod, simulateFailure: boolean) => void;
}

export const PurchaseModal: React.FC<PurchaseModalProps> = ({
  visible,
  operator,
  preview,
  normalizedPhone,
  balance,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('click');
  const [simulateFailure, setSimulateFailure] = useState(false);

  if (!preview) return null;

  const { pkg, orderType, basePrice, markupAmount, markupPercent } = preview;
  const hasEnoughBalance = balance >= pkg.salePrice;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <Pressable
        style={styles.backdrop}
        onPress={() => {
          if (!isSubmitting) onClose();
        }}
      >
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Buyurtmani tasdiqlash</Text>
                <Text style={styles.subtitle}>
                  TEST / DEMO rejim — real pul yechilmaydi
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                disabled={isSubmitting}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={colors.slate600} />
              </TouchableOpacity>
            </View>

            {/* Summary Card */}
            <View
              style={[
                styles.summaryCard,
                { borderLeftColor: operator.brandColor },
              ]}
            >
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Operator</Text>
                <View style={styles.opChip}>
                  <View
                    style={[
                      styles.opDot,
                      { backgroundColor: operator.brandColor },
                    ]}
                  />
                  <Text style={styles.summaryValue}>{operator.name}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Telefon raqam</Text>
                <Text style={styles.summaryValue}>
                  {formatFullPhone(normalizedPhone)}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Internet-paket</Text>
                <Text style={styles.summaryValue}>
                  {pkg.title} • {pkg.validityDays} kun (
                  {orderType === 'custom' ? 'Custom GB' : 'Tayyor'})
                </Text>
              </View>

              <View style={styles.divider} />

              {orderType === 'custom' ? (
                <>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Asosiy narx</Text>
                    <Text style={styles.summaryValue}>
                      {formatCurrency(basePrice)}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      Xizmat haqi ({markupPercent}%)
                    </Text>
                    <Text style={styles.summaryValue}>
                      +{formatCurrency(markupAmount)}
                    </Text>
                  </View>
                  <View style={styles.divider} />
                </>
              ) : (
                <>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Xizmat haqi</Text>
                    <Text
                      style={[
                        styles.summaryValue,
                        { color: colors.emerald700 },
                      ]}
                    >
                      0 so‘m (Ustamasiz)
                    </Text>
                  </View>
                  <View style={styles.divider} />
                </>
              )}

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Jami to‘lov</Text>
                <Text style={styles.priceValue}>
                  {formatCurrency(pkg.salePrice)}
                </Text>
              </View>
            </View>

            {!hasEnoughBalance && (
              <View style={styles.warningBox}>
                <Ionicons
                  name="alert-circle"
                  size={18}
                  color={colors.rose600}
                />
                <Text style={styles.warningText}>
                  Demo balansingizda mablag‘ yetarli emas (
                  {formatCurrency(balance)}). Admin bo‘limidan balansni
                  tiklashingiz mumkin.
                </Text>
              </View>
            )}

            {/* Payment Method */}
            <Text style={styles.sectionLabel}>To‘lov usuli (test/demo)</Text>
            <View style={styles.paymentRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isSubmitting}
                onPress={() => setPaymentMethod('click')}
                style={[
                  styles.paymentCard,
                  paymentMethod === 'click' && styles.paymentCardActiveClick,
                ]}
              >
                <View
                  style={[
                    styles.paymentIconBox,
                    { backgroundColor: '#0077FF' },
                  ]}
                >
                  <Ionicons name="card" size={18} color={colors.white} />
                </View>
                <View style={styles.paymentTextWrap}>
                  <Text style={styles.paymentName}>Click</Text>
                  <Text style={styles.paymentSub}>Demo to‘lov</Text>
                </View>
                {paymentMethod === 'click' && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#0077FF"
                  />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isSubmitting}
                onPress={() => setPaymentMethod('payme')}
                style={[
                  styles.paymentCard,
                  paymentMethod === 'payme' && styles.paymentCardActivePayme,
                ]}
              >
                <View
                  style={[
                    styles.paymentIconBox,
                    { backgroundColor: '#00CCCC' },
                  ]}
                >
                  <Ionicons name="wallet" size={18} color={colors.white} />
                </View>
                <View style={styles.paymentTextWrap}>
                  <Text style={styles.paymentName}>Payme</Text>
                  <Text style={styles.paymentSub}>Demo to‘lov</Text>
                </View>
                {paymentMethod === 'payme' && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color="#0D9488"
                  />
                )}
              </TouchableOpacity>
            </View>

            {/* Optional Failure Simulation Toggle */}
            <View style={styles.testToggleRow}>
              <View style={styles.testToggleTextWrap}>
                <Text style={styles.testToggleTitle}>
                  Test xatolikni simulyatsiya qilish
                </Text>
                <Text style={styles.testToggleSub}>
                  FAILED statusi va balans qaytishini tekshirish uchun
                </Text>
              </View>
              <Switch
                value={simulateFailure}
                onValueChange={setSimulateFailure}
                disabled={isSubmitting}
                trackColor={{ false: colors.slate200, true: colors.rose100 }}
                thumbColor={simulateFailure ? colors.rose600 : colors.white}
              />
            </View>

            {/* Actions */}
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={isSubmitting || !hasEnoughBalance}
              onPress={() => onConfirm(paymentMethod, simulateFailure)}
              style={[
                styles.confirmBtn,
                (!hasEnoughBalance || isSubmitting) && styles.confirmBtnDisabled,
              ]}
            >
              {isSubmitting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.confirmBtnText}>
                    Operatorga ulanmoqda...
                  </Text>
                </View>
              ) : (
                <>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={20}
                    color={colors.white}
                  />
                  <Text style={styles.confirmBtnText}>
                    Sotib olish — {formatCurrency(pkg.salePrice)}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              disabled={isSubmitting}
              onPress={onClose}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>Bekor qilish</Text>
            </TouchableOpacity>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius['2xl'],
    borderTopRightRadius: radius['2xl'],
    maxHeight: '90%',
    ...shadows.lg,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: radius.full,
    backgroundColor: colors.slate300,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sheetContent: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.slate900,
  },
  subtitle: {
    fontSize: 12,
    color: colors.amber700,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    backgroundColor: colors.slate50,
    borderRadius: radius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderLeftWidth: 4,
    marginBottom: spacing.base,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.slate500,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 14,
    color: colors.slate900,
    fontWeight: '700',
  },
  priceValue: {
    fontSize: 17,
    color: colors.primary600,
    fontWeight: '800',
  },
  opChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  opDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
  },
  divider: {
    height: 1,
    backgroundColor: colors.slate200,
    marginVertical: 2,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.rose50,
    borderWidth: 1,
    borderColor: colors.rose100,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.base,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: colors.rose700,
    fontWeight: '600',
    lineHeight: 17,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.slate700,
    marginBottom: spacing.sm,
  },
  paymentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  paymentCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  paymentCardActiveClick: {
    borderColor: '#0077FF',
    backgroundColor: '#EFF6FF',
  },
  paymentCardActivePayme: {
    borderColor: '#00CCCC',
    backgroundColor: '#F0FDFA',
  },
  paymentIconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentTextWrap: {
    flex: 1,
  },
  paymentName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.slate900,
  },
  paymentSub: {
    fontSize: 10,
    color: colors.slate500,
    fontWeight: '500',
  },
  testToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginBottom: spacing.lg,
  },
  testToggleTextWrap: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  testToggleTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate800,
  },
  testToggleSub: {
    fontSize: 11,
    color: colors.slate500,
    marginTop: 1,
  },
  confirmBtn: {
    backgroundColor: colors.primary600,
    borderRadius: radius.lg,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadows.sm,
  },
  confirmBtnDisabled: {
    backgroundColor: colors.slate300,
  },
  confirmBtnText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    marginTop: spacing.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.slate500,
  },
});
