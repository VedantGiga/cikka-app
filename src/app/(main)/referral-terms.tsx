import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { copyToClipboard } from '../../utils/clipboard';
import { goBackOrToTab } from '../../utils/mainNavigation';
import { buildReferralInviteUrl, buildReferralShareMessage } from '../../utils/shareLinks';

/**
 * Cikka Referral Program — Terms & Conditions.
 * Keep in sync with cikka-backend/src/services/referral.service.ts and referralRules.ts.
 */
const SECTIONS: { title: string; bullets: string[] }[] = [
  {
    title: 'Eligibility (new users only)',
    bullets: [
      'Referral rewards apply only when your invited friend is a brand-new user who joins Cikka by opening your referral link and signing up with a mobile number that has never been registered on Cikka before.',
      'Referrals work only through your referral link, and only at sign-up. A mobile number that is already registered with Cikka cannot be referred, even if that account has not yet updated its profile, paid a bill or placed an order. A referral cannot be added later.',
      'Each mobile number can qualify for a referral reward only once.',
    ],
  },
  {
    title: 'What your friend earns',
    bullets: [
      'Your invited friend receives ₹50 Cashback + 300 CI Points in their Cikka account once their Profile Update (email, address and verified alternate number) is completed.',
    ],
  },
  {
    title: 'What you earn (unlimited referrals)',
    bullets: [
      'There is no limit on the number of friends you can refer. Your referral rewards are credited to your Rewards Wallet for each successful referral:',
      '1st successful referral: 300 CI Points',
      '2nd successful referral: 200 CI Points',
      '3rd successful referral onwards: 50 CI Points per referral',
    ],
  },
  {
    title: 'Qualifying first transaction',
    bullets: [
      'To unlock your referral reward, your invited friend must complete their Profile Update and make their first qualifying real-money transaction:',
      'Cikka Pay: a successful bill payment of ₹250 or more, OR',
      'Cikka Mall: a real-money product purchase (redemptions paid with CI Points / C-Cart do not qualify).',
    ],
  },
  {
    title: 'Reward hold & unlock timeline',
    bullets: [
      'Cikka Pay: your referral CI Points unlock as soon as the bill payment is confirmed (usually within seconds to 10 minutes).',
      'Cikka Mall: your referral CI Points appear in your Rewards Wallet On Hold through shipping & delivery (approx. 4–6 days) plus the product’s applicable post-delivery return window (if returnable). Once the order is delivered and no longer eligible for return, the points unlock automatically.',
      'Your previously earned Cashback and CI Points remain unaffected and freely usable during any referral hold.',
    ],
  },
  {
    title: 'Cancellations, failed payments & returns',
    bullets: [
      'If your friend’s bill payment fails or is refunded, or if their Cikka Mall order is cancelled before dispatch, undelivered / refused at the doorstep, or returned within the return window, the referral CI Points for that order will be reversed.',
      'Cancelled or returned orders do not use up your 1st or 2nd referral reward.',
    ],
  },
  {
    title: 'Fair use & anti-abuse',
    bullets: [
      'Self-referrals, duplicate accounts, mobile numbers shared across multiple accounts, or suspicious / abusive activity are prohibited and will lead to forfeiture of referral rewards.',
      'Cikka reserves the right to review, modify, or discontinue referral offers at its discretion.',
    ],
  },
];

export default function ReferralTermsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);

  const referralCode = useMemo(
    () => String((user as any)?.referralCode || '').trim().toUpperCase(),
    [(user as any)?.referralCode]
  );
  const referralInviteUrl = useMemo(() => buildReferralInviteUrl(referralCode), [referralCode]);

  const handleCopy = async () => {
    if (!referralCode) return;
    await copyToClipboard(referralInviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (!referralCode) return;
    try {
      const { message } = buildReferralShareMessage(referralCode);
      await Share.share({
        message,
        ...(Platform.OS === 'ios' ? { url: referralInviteUrl } : {}),
      });
    } catch {
      await copyToClipboard(referralInviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : goBackOrToTab(router, 'profile'))}
          style={styles.backBtn}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4}>
            <Path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <Text style={styles.headerTitle}>Referral Terms &amp; Conditions</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>Cikka Referral Program</Text>
        {SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            {section.bullets.map((b) => (
              <View key={b} style={styles.bulletRow}>
                <Text style={styles.bulletDot}>•</Text>
                <Text style={styles.bulletText}>{b}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      {referralCode ? (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom + 12, 20) }]}>
          <Pressable
            onPress={handleCopy}
            style={({ pressed }) => [styles.copyBtn, pressed && { opacity: 0.78 }]}
            accessibilityRole="button"
            accessibilityLabel="Copy invite"
          >
            <Text style={styles.copyBtnText}>{copied ? 'Copied!' : 'Copy invite'}</Text>
          </Pressable>

          <Pressable
            onPress={handleShare}
            style={({ pressed }) => [styles.shareBtn, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Share"
          >
            <Text style={styles.shareBtnText}>Share</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e2e8f0',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a', flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 20 },
  intro: { fontSize: 22, fontWeight: '800', color: '#0f172a', marginBottom: 18 },
  section: { marginBottom: 22 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#7c3aed', marginBottom: 8 },
  bulletRow: { flexDirection: 'row', marginBottom: 8, paddingRight: 4 },
  bulletDot: { fontSize: 14, lineHeight: 21, color: '#475569', width: 16 },
  bulletText: { flex: 1, fontSize: 14, lineHeight: 21, color: '#334155' },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e2e8f0',
  },
  copyBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#212124',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shareBtn: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#111218',
  },
});
