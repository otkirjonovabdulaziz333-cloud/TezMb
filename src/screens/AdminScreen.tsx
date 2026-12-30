import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OPERATORS, OPERATOR_MAP } from '../constants/operators';
import {
  CustomPricingConfig,
  InternetPackage,
  OperatorId,
  Order,
} from '../types';
import { colors, radius, shadows, spacing } from '../theme/theme';
import { formatCurrency } from '../utils/format';

interface AdminScreenProps {
  orders: Order[];
  packages: InternetPackage[];
  customPricing: CustomPricingConfig;
  balance: number;
  onUpdateCustomPricing: (config: CustomPricingConfig) => void;
  onUpdatePackagePrice: (
    packageId: string,
    salePrice: number,
    costPrice: number
  ) => void;
  onResetPrices: () => void;
  onResetBalance: () => void;
  onClearDemoData: () => void;
}

export const AdminScreen: React.FC<AdminScreenProps> = ({
  orders,
  packages,
  customPricing,
  balance,
  onUpdateCustomPricing,
  onUpdatePackagePrice,
  onResetPrices,
  onResetBalance,
  onClearDemoData,
}) => {
  const [selectedOp, setSelectedOp] = useState<OperatorId>('beeline');
  const [editingPkg, setEditingPkg] = useState<InternetPackage | null>(null);
  const [saleInput, setSaleInput] = useState('');
  const [costInput, setCostInput] = useState('');
  const [gbPriceInput, setGbPriceInput] = useState(
    String(customPricing.basePricePerGb)
  );
  const [markupInput, setMarkupInput] = useState(
    String(customPricing.markupPercent)
  );

  const stats = useMemo(() => {
    const total = orders.length;
    const successOrders = orders.filter((o) => o.status === 'SUCCESS');
    const failedCount = orders.filter((o) => o.status === 'FAILED').length;
    const pendingCount = orders.filter((o) => o.status === 'PENDING').length;

    const revenue = successOrders.reduce((acc, o) => acc + o.salePrice, 0);
    const totalCost = successOrders.reduce((acc, o) => acc + o.costPrice, 0);
    const profit = revenue - totalCost;

    return {
      total,
      successCount: successOrders.length,
      failedCount,
      pendingCount,
      revenue,
      profit,
    };
  }, [orders]);

  const opPackages = useMemo(
    () => packages.filter((p) => p.operatorId === selectedOp),
    [packages, selectedOp]
  );

  const openEditor = (pkg: InternetPackage) => {
    setEditingPkg(pkg);
    setSaleInput(String(pkg.salePrice));
    setCostInput(String(pkg.costPrice));
  };

  const handleSavePrice = () => {
    if (!editingPkg) return;
    const sale = Number(saleInput.replace(/\D/g, ''));
    const cost = Number(costInput.replace(/\D/g, ''));

    if (!Number.isFinite(sale) || sale < 1000) {
      Alert.alert('Xatolik', 'Sotuv narxi kamida 1 000 so‘m bo‘lishi kerak.');
      return;
    }
    if (!Number.isFinite(cost) || cost < 500) {
      Alert.alert('Xatolik', 'Tannarx kamida 500 so‘m bo‘lishi kerak.');
      return;
    }

    onUpdatePackagePrice(editingPkg.id, sale, cost);
    setEditingPkg(null);
  };

  const handleSaveCustomConfig = () => {
    const basePricePerGb = Number(gbPriceInput.replace(/\D/g, ''));
    const markupPercent = Number(markupInput.replace(/[^0-9.]/g, ''));

    if (!Number.isFinite(basePricePerGb) || basePricePerGb < 500) {
      Alert.alert(
        'Xatolik',
        '1 GB bazaviy narxi kamida 500 so‘m bo‘lishi kerak.'
      );
      return;
    }
    if (
      !Number.isFinite(markupPercent) ||
      markupPercent < 0 ||
      markupPercent > 200
    ) {
      Alert.alert(
        'Xatolik',
        'Custom GB ustama foizi 0% dan 200% gacha bo‘lishi kerak.'
      );
      return;
    }

    onUpdateCustomPricing({
      basePricePerGb: Math.round(basePricePerGb),
      markupPercent: Math.round(markupPercent * 10) / 10,
    });
    Alert.alert('Saqlandi', 'Custom GB narx va ustama sozlamalari yangilandi.');
  };

  const confirmClearAll = () => {
    Alert.alert(
      'Demo ma’lumotlarni tozalash',
      'Barcha buyurtmalar tarixi, tahrirlangan narxlar va demo balans boshlang‘ich holatga qaytarilsinmi?',
      [
        { text: 'Bekor qilish', style: 'cancel' },
        {
          text: 'Tozalash',
          style: 'destructive',
          onPress: onClearDemoData,
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Metrics Grid */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Admin statistika (Demo)</Text>
        <View style={styles.demoTag}>
          <Text style={styles.demoTagText}>B2B Panel</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: colors.primary50 }]}>
            <Ionicons name="layers" size={18} color={colors.primary600} />
          </View>
          <Text style={styles.statLabel}>Jami buyurtmalar</Text>
          <Text style={styles.statValue}>{stats.total}</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: colors.emerald50 }]}>
            <Ionicons
              name="checkmark-done"
              size={18}
              color={colors.emerald600}
            />
          </View>
          <Text style={styles.statLabel}>Muvaffaqiyatli</Text>
          <Text style={[styles.statValue, { color: colors.emerald700 }]}>
            {stats.successCount}
          </Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: colors.rose50 }]}>
            <Ionicons name="alert-circle" size={18} color={colors.rose600} />
          </View>
          <Text style={styles.statLabel}>Xato (FAILED)</Text>
          <Text style={[styles.statValue, { color: colors.rose600 }]}>
            {stats.failedCount}
          </Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: colors.amber50 }]}>
            <Ionicons name="trending-up" size={18} color={colors.amber600} />
          </View>
          <Text style={styles.statLabel}>Taxminiy foyda</Text>
          <Text style={[styles.statValueSmall, { color: colors.emerald700 }]}>
            {formatCurrency(stats.profit)}
          </Text>
        </View>
      </View>

      {/* Demo Controls */}
      <View style={styles.actionCard}>
        <View style={styles.actionRow}>
          <View>
            <Text style={styles.actionTitle}>Demo balans boshqaruvi</Text>
            <Text style={styles.actionSub}>
              Joriy balans: {formatCurrency(balance)}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onResetBalance}
            style={styles.topUpBtn}
          >
            <Ionicons name="add-circle-outline" size={16} color={colors.white} />
            <Text style={styles.topUpBtnText}>250 000 so‘m</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        <View style={styles.quickButtonsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onResetPrices}
            style={styles.secondaryBtn}
          >
            <Ionicons name="refresh-outline" size={15} color={colors.slate700} />
            <Text style={styles.secondaryBtnText}>Narxlarni tiklash</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={confirmClearAll}
            style={styles.dangerBtn}
          >
            <Ionicons name="trash-outline" size={15} color={colors.rose600} />
            <Text style={styles.dangerBtnText}>Hammasini tozalash</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Custom GB Config Card */}
      <View style={styles.actionCard}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Custom GB sozlamalari</Text>
            <Text style={styles.sectionSub}>
              “O‘zim tanlayman (Custom GB)” rejimi uchun bazaviy narx va ustama
            </Text>
          </View>
        </View>

        <View style={styles.customConfigRow}>
          <View style={styles.customConfigField}>
            <Text style={styles.inputLabel}>1 GB bazaviy narxi (so‘m)</Text>
            <TextInput
              value={gbPriceInput}
              onChangeText={setGbPriceInput}
              keyboardType="numeric"
              style={styles.configInput}
              placeholder="4500"
            />
          </View>

          <View style={styles.customConfigField}>
            <Text style={styles.inputLabel}>Custom GB ustama foizi (%)</Text>
            <TextInput
              value={markupInput}
              onChangeText={setMarkupInput}
              keyboardType="decimal-pad"
              style={styles.configInput}
              placeholder="10"
            />
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSaveCustomConfig}
          style={styles.saveConfigBtn}
        >
          <Ionicons name="save-outline" size={16} color={colors.white} />
          <Text style={styles.saveConfigBtnText}>
            Custom GB sozlamalarini saqlash
          </Text>
        </TouchableOpacity>
      </View>

      {/* Orders Table with Type & Markup */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Buyurtmalar jadvali</Text>
          <Text style={styles.sectionSub}>
            Buyurtma turi (Tayyor / Custom) va undan olingan ustama summasi
          </Text>
        </View>
      </View>

      <View style={styles.tableCard}>
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.tableHeaderCell, { flex: 1.4 }]}>Buyurtma</Text>
          <Text style={[styles.tableHeaderCell, { flex: 0.9 }]}>Turi</Text>
          <Text
            style={[
              styles.tableHeaderCell,
              { flex: 1.1, textAlign: 'right' },
            ]}
          >
            Ustama
          </Text>
        </View>

        {orders.length === 0 ? (
          <Text style={styles.tableEmptyText}>
            Hozircha buyurtmalar mavjud emas
          </Text>
        ) : (
          orders.slice(0, 15).map((order, idx) => {
            const isCustom = order.orderType === 'custom';
            const markupVal = order.markupAmount ?? 0;
            return (
              <View
                key={order.order_id}
                style={[
                  styles.tableRow,
                  idx < Math.min(orders.length, 15) - 1 &&
                    styles.tableRowBorder,
                ]}
              >
                <View style={{ flex: 1.4 }}>
                  <Text style={styles.tableOrderTitle} numberOfLines={1}>
                    {OPERATOR_MAP[order.operatorId].name} {order.packageTitle}
                  </Text>
                  <Text style={styles.tableOrderSub} numberOfLines={1}>
                    {order.order_id} • {order.status}
                  </Text>
                </View>

                <View style={{ flex: 0.9, alignItems: 'flex-start' }}>
                  <View
                    style={[
                      styles.typeBadge,
                      isCustom ? styles.typeBadgeCustom : styles.typeBadgeReady,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeBadgeText,
                        isCustom
                          ? styles.typeBadgeTextCustom
                          : styles.typeBadgeTextReady,
                      ]}
                    >
                      {isCustom ? 'Custom' : 'Tayyor'}
                    </Text>
                  </View>
                </View>

                <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                  <Text
                    style={[
                      styles.tableMarkupVal,
                      isCustom && markupVal > 0 && { color: colors.emerald700 },
                    ]}
                  >
                    {isCustom ? `+${formatCurrency(markupVal)}` : '0 so‘m'}
                  </Text>
                  <Text style={styles.tableTotalSub}>
                    Jami: {formatCurrency(order.salePrice)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Price & Margin Editor */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Paket narxlari va marja</Text>
          <Text style={styles.sectionSub}>
            Vaqtinchalik narx va tannarxni tahrirlash uchun paketni bosing
          </Text>
        </View>
      </View>

      {/* Operator Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.opTabs}
      >
        {OPERATORS.map((op) => {
          const active = op.id === selectedOp;
          return (
            <TouchableOpacity
              key={op.id}
              activeOpacity={0.8}
              onPress={() => setSelectedOp(op.id)}
              style={[
                styles.opTab,
                active && {
                  backgroundColor: op.brandColor,
                  borderColor: op.brandColor,
                },
              ]}
            >
              <Text
                style={[
                  styles.opTabText,
                  active && { color: op.textColorOnBrand },
                ]}
              >
                {op.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Packages Table */}
      <View style={styles.pkgList}>
        {opPackages.map((pkg) => {
          const margin = pkg.salePrice - pkg.costPrice;
          return (
            <TouchableOpacity
              key={pkg.id}
              activeOpacity={0.8}
              onPress={() => openEditor(pkg)}
              style={styles.pkgRowCard}
            >
              <View style={styles.pkgLeft}>
                <Text style={styles.pkgName}>
                  {OPERATOR_MAP[pkg.operatorId].name} {pkg.title}
                </Text>
                <Text style={styles.pkgCost}>
                  Tannarx: {formatCurrency(pkg.costPrice)}
                </Text>
              </View>

              <View style={styles.pkgRight}>
                <Text style={styles.pkgSale}>
                  {formatCurrency(pkg.salePrice)}
                </Text>
                <Text
                  style={[
                    styles.pkgMargin,
                    margin < 0 && { color: colors.rose600 },
                  ]}
                >
                  Marja: {margin >= 0 ? '+' : ''}
                  {formatCurrency(margin)}
                </Text>
              </View>

              <Ionicons
                name="create-outline"
                size={18}
                color={colors.primary600}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Edit Price Modal */}
      <Modal
        visible={!!editingPkg}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingPkg(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setEditingPkg(null)}
        >
          <Pressable
            style={styles.modalCard}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={styles.modalTitle}>
              {editingPkg
                ? `${OPERATOR_MAP[editingPkg.operatorId].name} ${editingPkg.title} narxini tahrirlash`
                : ''}
            </Text>

            <Text style={styles.inputLabel}>Sotuv narxi (so‘m)</Text>
            <TextInput
              value={saleInput}
              onChangeText={setSaleInput}
              keyboardType="numeric"
              style={styles.modalInput}
              placeholder="Masalan: 39000"
            />

            <Text style={styles.inputLabel}>Operator tannarxi (so‘m)</Text>
            <TextInput
              value={costInput}
              onChangeText={setCostInput}
              keyboardType="numeric"
              style={styles.modalInput}
              placeholder="Masalan: 33500"
            />

            <View style={styles.previewMargin}>
              <Text style={styles.previewLabel}>Hisoblangan marja:</Text>
              <Text style={styles.previewValue}>
                {formatCurrency(
                  (Number(saleInput.replace(/\D/g, '')) || 0) -
                    (Number(costInput.replace(/\D/g, '')) || 0)
                )}
              </Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setEditingPkg(null)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>Bekor qilish</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSavePrice}
                style={styles.modalSaveBtn}
              >
                <Text style={styles.modalSaveText}>Saqlash</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  sectionHeader: {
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
  sectionSub: {
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
  },
  demoTag: {
    backgroundColor: colors.primary50,
    borderWidth: 1,
    borderColor: colors.primary100,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  demoTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary600,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  statCard: {
    width: '48.5%',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  statLabel: {
    fontSize: 11,
    color: colors.slate500,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.slate900,
    marginTop: 2,
  },
  statValueSmall: {
    fontSize: 15,
    fontWeight: '900',
    color: colors.slate900,
    marginTop: 4,
  },
  actionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.slate900,
  },
  actionSub: {
    fontSize: 12,
    color: colors.slate500,
    marginTop: 2,
  },
  topUpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary600,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.lg,
  },
  topUpBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: colors.slate100,
    marginVertical: spacing.md,
  },
  quickButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.slate100,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate700,
  },
  dangerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.rose50,
    borderWidth: 1,
    borderColor: colors.rose100,
    paddingVertical: 10,
    borderRadius: radius.lg,
  },
  dangerBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.rose600,
  },
  opTabs: {
    gap: 8,
    paddingBottom: spacing.md,
  },
  opTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  opTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.slate700,
  },
  pkgList: {
    gap: spacing.sm,
  },
  pkgRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  pkgLeft: {
    flex: 1,
  },
  pkgName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.slate900,
  },
  pkgCost: {
    fontSize: 11,
    color: colors.slate500,
    marginTop: 2,
  },
  pkgRight: {
    alignItems: 'flex-end',
  },
  pkgSale: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.slate900,
  },
  pkgMargin: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.emerald700,
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...shadows.lg,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.slate900,
    marginBottom: spacing.base,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate700,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.md,
  },
  previewMargin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.emerald50,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.base,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.emerald700,
  },
  previewValue: {
    fontSize: 14,
    fontWeight: '900',
    color: colors.emerald700,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.slate100,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.slate600,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.primary600,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  customConfigRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  customConfigField: {
    flex: 1,
  },
  configInput: {
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '800',
    color: colors.slate900,
  },
  saveConfigBtn: {
    backgroundColor: colors.primary600,
    borderRadius: radius.lg,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveConfigBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.white,
  },
  tableCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    marginBottom: spacing.xs,
  },
  tableHeaderCell: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.slate500,
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 6,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  tableOrderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.slate900,
  },
  tableOrderSub: {
    fontSize: 10,
    color: colors.slate500,
    marginTop: 1,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  typeBadgeReady: {
    backgroundColor: colors.emerald50,
    borderColor: colors.emerald100,
  },
  typeBadgeCustom: {
    backgroundColor: colors.amber50,
    borderColor: colors.amber100,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  typeBadgeTextReady: {
    color: colors.emerald700,
  },
  typeBadgeTextCustom: {
    color: colors.amber700,
  },
  tableMarkupVal: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.slate700,
  },
  tableTotalSub: {
    fontSize: 10,
    color: colors.slate400,
    marginTop: 1,
  },
  tableEmptyText: {
    textAlign: 'center',
    paddingVertical: spacing.lg,
    fontSize: 12,
    color: colors.slate400,
  },
});
