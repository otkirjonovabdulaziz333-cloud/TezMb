import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { OPERATOR_MAP } from '../constants/operators';
import { Order, OrderStatus } from '../types';
import { colors, radius, shadows, spacing } from '../theme/theme';
import {
  formatCurrency,
  formatDateTime,
  formatFullPhone,
} from '../utils/format';

interface OrdersScreenProps {
  orders: Order[];
  onRetryOrder: (order: Order) => void;
}

type StatusFilter = 'ALL' | OrderStatus;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'Barchasi' },
  { key: 'SUCCESS', label: 'Muvaffaqiyatli' },
  { key: 'PENDING', label: 'Kutilmoqda' },
  { key: 'FAILED', label: 'Xato' },
];

const STATUS_STYLE: Record<
  OrderStatus,
  { bg: string; border: string; text: string; label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  SUCCESS: {
    bg: colors.emerald50,
    border: colors.emerald100,
    text: colors.emerald700,
    label: 'SUCCESS',
    icon: 'checkmark-circle',
  },
  PENDING: {
    bg: colors.amber50,
    border: colors.amber100,
    text: colors.amber700,
    label: 'PENDING',
    icon: 'time',
  },
  FAILED: {
    bg: colors.rose50,
    border: colors.rose100,
    text: colors.rose700,
    label: 'FAILED',
    icon: 'close-circle',
  },
};

export const OrdersScreen: React.FC<OrdersScreenProps> = ({
  orders,
  onRetryOrder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.order_id.toLowerCase().includes(q) ||
        order.phoneNumber.toLowerCase().includes(q) ||
        order.packageTitle.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter]);

  const renderItem = ({ item }: { item: Order }) => {
    const op = OPERATOR_MAP[item.operatorId];
    const st = STATUS_STYLE[item.status];

    return (
      <View style={styles.orderCard}>
        <View style={styles.cardTop}>
          <View style={styles.opRow}>
            <View
              style={[styles.opBadge, { backgroundColor: op.brandColor }]}
            >
              <Text
                style={[styles.opBadgeText, { color: op.textColorOnBrand }]}
              >
                {op.shortName}
              </Text>
            </View>
            <View>
              <Text style={styles.pkgTitle}>
                {op.name} • {item.packageTitle}
              </Text>
              <Text style={styles.phoneText}>
                {formatFullPhone(item.phoneNumber)}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusPill,
              { backgroundColor: st.bg, borderColor: st.border },
            ]}
          >
            <Ionicons name={st.icon} size={13} color={st.text} />
            <Text style={[styles.statusText, { color: st.text }]}>
              {st.label}
            </Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Order ID</Text>
            <Text style={styles.metaValueMono}>{item.order_id}</Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Turi / Ustama</Text>
            <Text style={styles.metaValue}>
              {item.orderType === 'custom'
                ? `Custom (+${formatCurrency(item.markupAmount ?? 0)})`
                : 'Tayyor (Ustamasiz)'}
            </Text>
          </View>
          <View style={styles.metaCell}>
            <Text style={styles.metaLabel}>Jami / To‘lov</Text>
            <Text style={styles.metaValue}>
              {formatCurrency(item.salePrice)} ({item.paymentMethod.toUpperCase()})
            </Text>
          </View>
        </View>

        {item.message && (
          <Text
            style={[
              styles.messageText,
              item.status === 'FAILED' && styles.messageError,
            ]}
          >
            {item.message}
          </Text>
        )}

        <View style={styles.cardBottom}>
          <Text style={styles.dateText}>{formatDateTime(item.createdAt)}</Text>
          {item.providerRef && (
            <Text style={styles.refText}>Ref: {item.providerRef}</Text>
          )}
          {item.status === 'FAILED' && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onRetryOrder(item)}
              style={styles.retryBtn}
            >
              <Ionicons name="refresh" size={13} color={colors.white} />
              <Text style={styles.retryText}>Qayta urinish</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search + Filters */}
      <View style={styles.topControls}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.slate400} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="order_id yoki telefon raqam bo‘yicha qidirish..."
            placeholderTextColor={colors.slate400}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.slate400}
              />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => {
            const active = statusFilter === item.key;
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setStatusFilter(item.key)}
                style={[
                  styles.filterChip,
                  active && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Orders List */}
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.order_id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons
              name="receipt-outline"
              size={44}
              color={colors.slate300}
            />
            <Text style={styles.emptyTitle}>Buyurtmalar topilmadi</Text>
            <Text style={styles.emptySubtitle}>
              {orders.length === 0
                ? 'Hali birorta paket sotib olinmagan. Asosiy ekrandan paket tanlang.'
                : 'Qidiruv yoki filtr bo‘yicha mos buyurtma topilmadi.'}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  topControls: {
    backgroundColor: colors.white,
    padding: spacing.base,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    gap: spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: colors.slate900,
    fontWeight: '500',
  },
  filterRow: {
    gap: 8,
    paddingTop: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.slate100,
  },
  filterChipActive: {
    backgroundColor: colors.primary600,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate600,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.md,
    paddingBottom: spacing['2xl'],
  },
  orderCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  opRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  opBadge: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opBadgeText: {
    fontSize: 13,
    fontWeight: '900',
  },
  pkgTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.slate900,
  },
  phoneText: {
    fontSize: 12,
    color: colors.slate500,
    fontWeight: '600',
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.slate50,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  metaCell: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    color: colors.slate500,
    fontWeight: '600',
  },
  metaValueMono: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate800,
    marginTop: 2,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.slate800,
    marginTop: 2,
  },
  messageText: {
    fontSize: 12,
    color: colors.slate600,
    lineHeight: 17,
    marginBottom: spacing.sm,
  },
  messageError: {
    color: colors.rose600,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
  },
  dateText: {
    fontSize: 11,
    color: colors.slate400,
    fontWeight: '600',
  },
  refText: {
    fontSize: 11,
    color: colors.slate500,
    fontWeight: '700',
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary600,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  retryText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.white,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.slate700,
    marginTop: spacing.md,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.slate500,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 19,
  },
});
