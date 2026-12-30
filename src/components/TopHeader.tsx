import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadows, spacing } from '../theme/theme';
import { formatCurrency } from '../utils/format';

interface TopHeaderProps {
  balance: number;
  onBalancePress?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  balance,
  onBalancePress,
}) => {
  return (
    <View style={styles.wrapper}>
      {/* Demo Mode Banner */}
      <View style={styles.demoBanner}>
        <Ionicons name="flask-outline" size={14} color={colors.amber700} />
        <Text style={styles.demoBannerText}>
          TEST / DEMO REJIM — real pul yechilmaydi
        </Text>
      </View>

      {/* Brand + User Profile / Balance Row */}
      <View style={styles.mainRow}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Ionicons name="flash" size={20} color={colors.white} />
          </View>
          <View>
            <Text style={styles.brandTitle}>TezMB</Text>
            <Text style={styles.brandSubtitle}>Avtomatik internet-paketlar</Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onBalancePress}
          style={styles.balanceCard}
        >
          <View style={styles.avatar}>
            <Ionicons name="person" size={14} color={colors.primary600} />
          </View>
          <View style={styles.balanceTextWrap}>
            <Text style={styles.balanceLabel}>Demo balans</Text>
            <Text style={styles.balanceValue}>{formatCurrency(balance)}</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
    ...shadows.sm,
  },
  demoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.amber50,
    borderWidth: 1,
    borderColor: colors.amber100,
    borderRadius: radius.full,
    paddingVertical: 5,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  demoBannerText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.amber700,
    letterSpacing: 0.2,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoBox: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primary600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.slate900,
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    fontSize: 11,
    color: colors.slate500,
    marginTop: -1,
  },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.slate50,
    borderWidth: 1,
    borderColor: colors.slate200,
    borderRadius: radius.lg,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceTextWrap: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    fontSize: 10,
    color: colors.slate500,
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.slate900,
  },
});
