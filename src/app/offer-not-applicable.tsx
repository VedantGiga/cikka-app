import React from 'react';
import { Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

/**
 * Shown when an EXISTING Cikka user opens / applies a referral invite.
 * Referral rewards are only for brand-new users.
 */

const OfferTicketIllustration = () => (
  <Svg width={220} height={170} viewBox="0 0 220 170" fill="none">
    <Defs>
      <RadialGradient id="ticketShadow" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#6D28D9" stopOpacity="0.16" />
        <Stop offset="60%" stopColor="#8B5CF6" stopOpacity="0.06" />
        <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </RadialGradient>
      <LinearGradient id="ticketBody" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor="#D8C8FF" />
        <Stop offset="55%" stopColor="#C4ADFF" />
        <Stop offset="100%" stopColor="#A98BFF" />
      </LinearGradient>
      <LinearGradient id="ticketDepth" x1="0%" y1="0%" x2="0%" y2="100%">
        <Stop offset="0%" stopColor="#9B7AF7" />
        <Stop offset="100%" stopColor="#8661EE" />
      </LinearGradient>
      <LinearGradient id="badgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor="#6D28D9" />
        <Stop offset="100%" stopColor="#4C1D95" />
      </LinearGradient>
    </Defs>

    {/* Soft ambient floor shadow */}
    <Rect x={26} y={128} width={168} height={28} rx={14} fill="url(#ticketShadow)" />

    {/* Tilted 3D Ticket */}
    <G transform="translate(110 80) rotate(-9) translate(-72 -48)">
      {/* 3D bottom/edge depth */}
      <Path
        d="M14 4 H130 A12 12 0 0 1 142 16 V34 A11 11 0 0 0 142 62 V80 A12 12 0 0 1 130 92 H14 A12 12 0 0 1 2 80 V62 A11 11 0 0 0 2 34 V16 A12 12 0 0 1 14 4 Z"
        transform="translate(2, 5)"
        fill="url(#ticketDepth)"
      />
      {/* Ticket face */}
      <Path
        d="M14 4 H130 A12 12 0 0 1 142 16 V34 A11 11 0 0 0 142 62 V80 A12 12 0 0 1 130 92 H14 A12 12 0 0 1 2 80 V62 A11 11 0 0 0 2 34 V16 A12 12 0 0 1 14 4 Z"
        fill="url(#ticketBody)"
      />

      {/* Top perforation dots */}
      {[20, 34, 48, 62, 76, 90, 104, 118].map((x) => (
        <Circle key={`t-${x}`} cx={x} cy={14} r={2.1} fill="#8F6FF0" opacity={0.6} />
      ))}
      {/* Bottom perforation dots */}
      {[20, 34, 48, 62, 76, 90, 104, 118].map((x) => (
        <Circle key={`b-${x}`} cx={x} cy={82} r={2.1} fill="#8F6FF0" opacity={0.6} />
      ))}

      {/* Center white 3D gift box */}
      <G transform="translate(50 26)">
        {/* Shadow */}
        <Rect x={5} y={18} width={34} height={24} rx={4} fill="#8B6BE8" opacity={0.28} />
        {/* Box body */}
        <Rect x={4} y={16} width={34} height={23} rx={4} fill="#FFFFFF" />
        {/* Lid */}
        <Rect x={1} y={11} width={40} height={8} rx={3} fill="#F8FAFC" />
        {/* Vertical ribbon */}
        <Rect x={19} y={11} width={4} height={28} fill="#E5DEFF" />
        {/* Bow loops */}
        <Path
          d="M21 11 C17 3, 9 4, 11 10 C12 12, 18 11, 21 11 Z"
          fill="#FFFFFF"
        />
        <Path
          d="M21 11 C25 3, 33 4, 31 10 C30 12, 24 11, 21 11 Z"
          fill="#FFFFFF"
        />
      </G>
    </G>

    {/* Overlapping Info Badge ("i") */}
    <G transform="translate(132 92)">
      <Circle cx={22} cy={24} r={21} fill="#4C1D95" opacity={0.22} />
      <Circle cx={22} cy={22} r={21} fill="url(#badgeGrad)" />
      {/* White 'i' dot & stem */}
      <Circle cx={22} cy={13.5} r={2.4} fill="#FFFFFF" />
      <Rect x={19.8} y={19} width={4.4} height={13} rx={2.2} fill="#FFFFFF" />
    </G>
  </Svg>
);

export default function OfferNotApplicableScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(main)/(tabs)/home' as any);
    }
  };

  const handleBackToHome = () => {
    router.replace('/(main)/(tabs)/home' as any);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom + 12, 24) }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top-right circular close button */}
      <View style={styles.topRow}>
        <Pressable
          onPress={handleClose}
          style={({ pressed }) => [styles.closeBtn, pressed && { opacity: 0.7 }]}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth={2.4} strokeLinecap="round">
            <Path d="M18 6L6 18M6 6l12 12" />
          </Svg>
        </Pressable>
      </View>

      {/* Centered content */}
      <View style={styles.centerContent}>
        <View style={styles.illustrationWrap}>
          <OfferTicketIllustration />
        </View>

        <Text style={styles.title}>
          {"This offer isn't available\nfor your account"}
        </Text>

        <Text style={styles.subtitle}>
          {"Referral rewards are for new Cikka users\nonly. Since you already have an account,\nthis invite can't be applied."}
        </Text>
      </View>

      {/* Bottom primary button */}
      <View style={styles.bottomWrap}>
        <Pressable
          onPress={handleBackToHome}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.actionBtnPressed]}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
        >
          <Text style={styles.actionBtnText}>Back to home</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingBottom: 32,
  },
  illustrationWrap: {
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    width: '100%',
    paddingHorizontal: 6,
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 32,
    color: '#111018',
    textAlign: 'center',
    letterSpacing: -0.4,
    includeFontPadding: false,
  },
  subtitle: {
    width: '100%',
    paddingHorizontal: 6,
    marginTop: 14,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
    color: '#52525B',
    textAlign: 'center',
    includeFontPadding: false,
  },
  bottomWrap: {
    paddingHorizontal: 20,
  },
  actionBtn: {
    width: '100%',
    height: 54,
    borderRadius: 16,
    backgroundColor: '#5B21B6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  actionBtnPressed: {
    backgroundColor: '#4C1D95',
  },
  actionBtnText: {
    width: '100%',
    textAlign: 'center',
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
});
