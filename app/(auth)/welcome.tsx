import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { View, ScrollView, StyleSheet, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemeColors, Typography } from '../../constants/theme';
import { HeroDotPattern, HeroGraphic } from '../../components/auth/HeroIllustration';
import { AuthPrimaryButton } from '../../components/auth/AuthPrimaryButton';

const Welcome = (): ReactNode => {
  const router = useRouter();

  return (
    <View style={styles.screen}>
      {/* Top 45% - Hero */}
      <LinearGradient
        colors={['#EEF0FF', '#F7F8FC', '#E8F5FF']}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={styles.hero}
      >
        <HeroDotPattern />
        <View style={styles.heroContent}>
          <HeroGraphic />
        </View>
      </LinearGradient>

      {/* Bottom 55% - Card */}
      <View style={styles.card}>
        <ScrollView
          style={styles.cardScroll}
          contentContainerStyle={styles.cardContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Brand lockup */}
          <View style={styles.badge}>
            <View style={styles.badgePill}>
              <Ionicons name="sparkles" size={12} color={ThemeColors.primary} style={styles.badgeIcon} />
              <Text style={[styles.badgeText, { fontFamily: Typography.fontBody }]}>
                AI-Powered Nutrition
              </Text>
            </View>
          </View>
          <Text
            style={[
              styles.title,
              { fontFamily: Typography.fontDisplay, color: ThemeColors.textPrimary },
            ]}
          >
            NutriTrack
          </Text>
          <Text
            style={[
              styles.subtitle,
              { fontFamily: Typography.fontBody, color: ThemeColors.textSecondary },
            ]}
          >
            Your intelligent nutrition companion.{'\n'}Track smarter, feel better.
          </Text>

          {/* Feature pills */}
          <View style={styles.pillsWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.pillsScroll}
              contentContainerStyle={styles.pillsContent}
            >
              <View style={styles.pill}>
                <Ionicons name="flame" size={14} color={ThemeColors.accentAmber} style={styles.pillIcon} />
                <Text style={[styles.pillText, { fontFamily: Typography.fontMedium }]}>
                  Calorie Tracking
                </Text>
              </View>
              <View style={styles.pill}>
                <Ionicons name="time" size={14} color={ThemeColors.primary} style={styles.pillIcon} />
                <Text style={[styles.pillText, { fontFamily: Typography.fontMedium }]}>
                  Fasting Timer
                </Text>
              </View>
              <View style={styles.pill}>
                <Ionicons name="bar-chart" size={14} color={ThemeColors.accentGreen} style={styles.pillIcon} />
                <Text style={[styles.pillText, { fontFamily: Typography.fontMedium }]}>
                  AI Insights
                </Text>
              </View>
            </ScrollView>
            <LinearGradient
              colors={['transparent', ThemeColors.surface]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.pillsFade}
              pointerEvents="none"
            />
          </View>

          {/* CTAs */}
          <View style={styles.primaryBtnWrap}>
            <AuthPrimaryButton
              onPress={() => router.push('/(auth)/sign-up')}
              trailingIcon=" →"
              accessibilityLabel="Get started with NutriTrack"
            >
              Get Started
            </AuthPrimaryButton>
          </View>
          <Pressable style={styles.secondaryRow} onPress={() => router.push('/(auth)/sign-in')}>
            <Text
              style={[styles.secondaryText, { fontFamily: Typography.fontMedium }]}
            >
              I already have an account {' '}
              <Text style={styles.signInLink}>Sign In</Text>
            </Text>
          </Pressable>

          {/* Social proof */}
          <View style={styles.socialProofRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Ionicons key={i} name="star" size={14} color={ThemeColors.accentAmber} />
            ))}
            <Text
              style={[
                styles.socialProofText,
                { fontFamily: Typography.fontBody, color: ThemeColors.textTertiary },
              ]}
            >
              {'  '}Loved by 50,000+ users
            </Text>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ThemeColors.background },
  hero: {
    height: '45%',
    minHeight: 280,
    position: 'relative',
  },
  heroContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flex: 1,
    backgroundColor: ThemeColors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    shadowColor: ThemeColors.shadowColor,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 8,
  },
  cardScroll: { flex: 1 },
  cardContent: {
    paddingHorizontal: 32,
    paddingTop: 40,
    paddingBottom: 48,
  },
  badge: { marginBottom: 12 },
  badgePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ThemeColors.primaryLight,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 100,
  },
  badgeIcon: { marginRight: 4 },
  badgeText: {
    fontSize: 12,
    letterSpacing: 0.5,
    color: ThemeColors.primary,
  },
  title: {
    fontSize: 38,
    letterSpacing: -1,
    color: ThemeColors.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    color: ThemeColors.textSecondary,
  },
  pillsScroll: { marginTop: 24 },
  pillsWrap: { marginTop: 24, position: 'relative' },
  pillsContent: { flexDirection: 'row', gap: 10, paddingRight: 32 },
  pillsFade: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 48,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ThemeColors.surface,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    borderRadius: 100,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  pillIcon: { marginRight: 6 },
  pillText: { fontSize: 12, color: ThemeColors.label },
  primaryBtnWrap: { marginTop: 28, width: '100%' },
  secondaryRow: { marginTop: 16, alignItems: 'center' },
  secondaryText: { fontSize: 15, color: ThemeColors.textSecondary },
  signInLink: { color: ThemeColors.primary, textDecorationLine: 'underline' },
  socialProofRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    gap: 2,
  },
  socialProofText: { fontSize: 13 },
});

export default Welcome;
