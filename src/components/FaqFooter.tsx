import React, { useState } from 'react';
import {
  Alert,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  COMPANY_INFO,
  FAQ_ITEMS,
  HOW_IT_WORKS_STEPS,
} from '../constants/operators';
import { colors, radius, shadows, spacing } from '../theme/theme';

export const FaqFooter: React.FC = () => {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const handleOpenTelegram = async () => {
    try {
      const supported = await Linking.canOpenURL(COMPANY_INFO.telegramBotUrl);
      if (supported) {
        await Linking.openURL(COMPANY_INFO.telegramBotUrl);
      } else {
        Alert.alert(
          'Telegram-bot',
          `Bot manzili: ${COMPANY_INFO.telegramHandle} (${COMPANY_INFO.telegramBotUrl})`
        );
      }
    } catch {
      Alert.alert(
        'Telegram-bot',
        `Botni ochib bo‘lmadi. Qidiruv orqali kiring: ${COMPANY_INFO.telegramHandle}`
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Qanday ishlaydi? */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons name="rocket-outline" size={18} color={colors.primary600} />
          <Text style={styles.sectionTitle}>Qanday ishlaydi?</Text>
        </View>

        <View style={styles.stepsList}>
          {HOW_IT_WORKS_STEPS.map((item, idx) => (
            <View key={item.step} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepNum}>{item.step}</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <Text style={styles.stepDesc}>{item.desc}</Text>
                {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                  <View style={styles.stepDivider} />
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* FAQ */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="help-circle-outline"
            size={18}
            color={colors.primary600}
          />
          <Text style={styles.sectionTitle}>Ko‘p so‘raladigan savollar (FAQ)</Text>
        </View>

        {FAQ_ITEMS.map((item, index) => {
          const isOpen = openFaqId === item.id;
          return (
            <View
              key={item.id}
              style={[
                styles.faqItem,
                index < FAQ_ITEMS.length - 1 && styles.faqItemBorder,
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setOpenFaqId(isOpen ? null : item.id)}
                style={styles.faqTrigger}
              >
                <Text style={styles.faqQuestion}>{item.question}</Text>
                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.slate500}
                />
              </TouchableOpacity>
              {isOpen && <Text style={styles.faqAnswer}>{item.answer}</Text>}
            </View>
          );
        })}
      </View>

      {/* Company Info + Telegram Bot */}
      <View style={styles.footerCard}>
        <View style={styles.companyHeader}>
          <View style={styles.companyIcon}>
            <Ionicons name="business" size={18} color={colors.white} />
          </View>
          <View style={styles.companyTextWrap}>
            <Text style={styles.companyName}>{COMPANY_INFO.name}</Text>
            <Text style={styles.companyHours}>{COMPANY_INFO.supportHours}</Text>
          </View>
        </View>

        <Text style={styles.companyDesc}>{COMPANY_INFO.shortDesc}</Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleOpenTelegram}
          style={styles.telegramBtn}
        >
          <Ionicons name="paper-plane" size={18} color={colors.white} />
          <Text style={styles.telegramBtnText}>
            Telegram-botga o‘tish ({COMPANY_INFO.telegramHandle})
          </Text>
        </TouchableOpacity>

        <Text style={styles.copyright}>
          © {new Date().getFullYear()} TezMB • Barcha huquqlar himoyalangan
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xl,
    gap: spacing.base,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...shadows.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.slate900,
  },
  stepsList: {
    gap: spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: colors.primary50,
    borderWidth: 1,
    borderColor: colors.primary100,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary600,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.slate900,
  },
  stepDesc: {
    fontSize: 12,
    color: colors.slate500,
    lineHeight: 18,
    marginTop: 2,
  },
  stepDivider: {
    height: 1,
    backgroundColor: colors.slate100,
    marginTop: spacing.sm,
  },
  faqItem: {
    paddingVertical: 10,
  },
  faqItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  faqTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.slate800,
    lineHeight: 19,
  },
  faqAnswer: {
    fontSize: 12,
    color: colors.slate600,
    lineHeight: 18,
    marginTop: 6,
  },
  footerCard: {
    backgroundColor: colors.slate900,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...shadows.md,
  },
  companyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  companyIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primary600,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyTextWrap: {
    flex: 1,
  },
  companyName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.white,
  },
  companyHours: {
    fontSize: 11,
    color: colors.slate400,
    marginTop: 1,
  },
  companyDesc: {
    fontSize: 12,
    color: colors.slate300,
    lineHeight: 18,
    marginBottom: spacing.base,
  },
  telegramBtn: {
    backgroundColor: '#0088CC',
    borderRadius: radius.lg,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  telegramBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  copyright: {
    marginTop: spacing.md,
    fontSize: 11,
    color: colors.slate400,
    textAlign: 'center',
  },
});
