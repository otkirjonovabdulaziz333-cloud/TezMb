import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabKey } from '../types';
import { colors, radius, shadows, spacing } from '../theme/theme';

interface BottomTabBarProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  ordersCount: number;
}

const TABS: {
  key: TabKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: 'home',
    label: 'Asosiy',
    icon: 'wifi-outline',
    activeIcon: 'wifi',
  },
  {
    key: 'orders',
    label: 'Buyurtmalar',
    icon: 'receipt-outline',
    activeIcon: 'receipt',
  },
  {
    key: 'admin',
    label: 'Admin',
    icon: 'stats-chart-outline',
    activeIcon: 'stats-chart',
  },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({
  activeTab,
  onTabChange,
  ordersCount,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing.sm) },
      ]}
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            activeOpacity={0.75}
            onPress={() => onTabChange(tab.key)}
            style={styles.tabItem}
          >
            <View
              style={[
                styles.iconPill,
                isActive && styles.iconPillActive,
              ]}
            >
              <Ionicons
                name={isActive ? tab.activeIcon : tab.icon}
                size={20}
                color={isActive ? colors.primary600 : colors.slate500}
              />
              {tab.key === 'orders' && ordersCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {ordersCount > 99 ? '99+' : ordersCount}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    ...shadows.md,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconPill: {
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: radius.full,
    position: 'relative',
  },
  iconPillActive: {
    backgroundColor: colors.primary50,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.slate500,
  },
  labelActive: {
    color: colors.primary600,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.rose600,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.white,
  },
});
