import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Clipboard,
  Easing,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, Line, LinearGradient as SvgLinearGradient, Path, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { BrandGroup } from './MyCouponsScreen';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';

interface CouponDetailScreenProps {
  group: BrandGroup;
  onBack: () => void;
}

export default function CouponDetailScreen({ group, onBack }: CouponDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const later = useSafeTimeout();
  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedType, setCopiedType] = useState<'code' | 'pin' | null>(null);
  const [showPin, setShowPin] = useState(false);

  const cardEnterAnim = useState(() => new Animated.Value(0))[0];
  const cardFloatAnim = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    cardEnterAnim.setValue(0);
    Animated.spring(cardEnterAnim, {
      toValue: 1,
      damping: 15,
      stiffness: 140,
      mass: 0.9,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cardFloatAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(cardFloatAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [activeIdx]);

  const voucher = group.vouchers[activeIdx] || group.vouchers[0];
  if (!voucher) return null;

  const formattedExpiry = voucher.validTill
    ? (() => {
      const d = new Date(voucher.validTill);
      return isNaN(d.getTime())
        ? voucher.validTill
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    })()
    : 'No Expiry';

  const handleCopyCode = () => {
    Clipboard.setString(voucher.cardNumber);
    setCopiedType('code');
    later(() => setCopiedType(null), 1800);
  };

  const handlePinAction = () => {
    if (voucher.cardPin) {
      setShowPin((prev) => !prev);
      Clipboard.setString(voucher.cardPin);
      setCopiedType('pin');
      later(() => setCopiedType(null), 1800);
    } else {
      handleCopyCode();
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${group.brandTitle} Voucher (₹${voucher.denomination}): ${voucher.cardNumber}${voucher.cardPin ? ` | PIN: ${voucher.cardPin}` : ''}`,
      });
    } catch {
      // ignore cancelled share
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#211245" />

      {/* Top Half Dark Purple Backdrop with Smooth Center Glow & Scalloped White Seam */}
      <View style={styles.blueTopBackdrop}>
        <Svg width="100%" height="100%" preserveAspectRatio="none" style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <RadialGradient id="upperCenterGlow" cx="50%" cy="50%" rx="85%" ry="85%">
              <Stop offset="0" stopColor="#382073" stopOpacity="1" />
              <Stop offset="0.35" stopColor="#2D195E" stopOpacity="1" />
              <Stop offset="0.65" stopColor="#231349" stopOpacity="1" />
              <Stop offset="1" stopColor="#1A0E37" stopOpacity="1" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#upperCenterGlow)" />
        </Svg>
        <View style={styles.bgScallopWaveRow} pointerEvents="none">
          {Array.from({ length: 30 }).map((_, i) => (
            <View key={i} style={styles.bgScallopBump} />
          ))}
        </View>
      </View>

      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 18) }]}>
        <TouchableOpacity accessibilityLabel="Go back"
          style={styles.backBtn}
          onPress={onBack}
          activeOpacity={0.75}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={30} height={30} viewBox="0 0 24 24" fill="none">
            <Line x1="19" y1="12" x2="5" y2="12" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" />
            <Polyline points="12 19 5 12 12 5" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {group.brandTitle}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Multi-voucher selector if brand has >1 voucher */}
        {group.vouchers.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.voucherTabsRow}
          >
            {group.vouchers.map((v, idx) => (
              <TouchableOpacity
                key={v.id}
                onPress={() => {
                  setActiveIdx(idx);
                  setShowPin(false);
                }}
                style={[styles.voucherTabPill, idx === activeIdx && styles.voucherTabPillActive]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.voucherTabText,
                    idx === activeIdx && styles.voucherTabTextActive,
                  ]}
                >
                  #{idx + 1} • ₹{v.denomination}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* 3D Glassmorphic Serrated Ticket Card */}
        <Animated.View
          style={[
            styles.ticketCardOuter,
            {
              opacity: cardEnterAnim,
              transform: [
                { perspective: 1000 },
                {
                  translateY: Animated.add(
                    cardEnterAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [28, 0],
                    }),
                    cardFloatAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -5],
                    })
                  ),
                },
                {
                  rotateX: cardEnterAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['10deg', '0deg'],
                  }),
                },
                {
                  scale: cardEnterAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.94, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.ticketCard}>
            {/* True SVG Serrated 3D Glassmorphic Ticket Shape + Soft Diffused Shadow */}
            <Svg
              width="100%"
              height="108%"
              viewBox="0 0 300 432"
              preserveAspectRatio="none"
              style={[
                StyleSheet.absoluteFill,
                { top: 0 },
                Platform.OS === 'web' && ({
                  filter: 'drop-shadow(-16px 18px 22px rgba(15, 23, 42, 0.50))',
                } as any),
              ]}
              pointerEvents="none"
            >
              <Defs>
                <SvgLinearGradient id="glassTicketGrad" x1="0" y1="0" x2="260" y2="400" gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
                  <Stop offset="0.52" stopColor="#F3F4F6" stopOpacity="1" />
                  <Stop offset="0.82" stopColor="#EAE8F3" stopOpacity="1" />
                  <Stop offset="1" stopColor="#E1D8F7" stopOpacity="1" />
                </SvgLinearGradient>
                <RadialGradient id="ticketSoftShadow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#0F172A" stopOpacity="0.48" />
                  <Stop offset="0.5" stopColor="#0F172A" stopOpacity="0.22" />
                  <Stop offset="1" stopColor="#0F172A" stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="ticketLeftShadow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#0F172A" stopOpacity="0.42" />
                  <Stop offset="0.55" stopColor="#0F172A" stopOpacity="0.16" />
                  <Stop offset="1" stopColor="#0F172A" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              {Platform.OS !== 'web' && (
                <>
                  <Ellipse cx="4" cy="220" rx="24" ry="185" fill="url(#ticketLeftShadow)" />
                  <Ellipse cx="136" cy="408" rx="148" ry="20" fill="url(#ticketSoftShadow)" />
                </>
              )}
              {/* Main 3D Glass Ticket Body */}
              <Path
                d="M 10,0 L 22,0 A 8,10 0 0 0 38,0 L 52,0 A 8,10 0 0 0 68,0 L 82,0 A 8,10 0 0 0 98,0 L 112,0 A 8,10 0 0 0 128,0 L 142,0 A 8,10 0 0 0 158,0 L 172,0 A 8,10 0 0 0 188,0 L 202,0 A 8,10 0 0 0 218,0 L 232,0 A 8,10 0 0 0 248,0 L 262,0 A 8,10 0 0 0 278,0 L 290,0 L 300,10 L 300,390 L 290,400 L 278,400 A 8,10 0 0 0 262,400 L 248,400 A 8,10 0 0 0 232,400 L 218,400 A 8,10 0 0 0 202,400 L 188,400 A 8,10 0 0 0 172,400 L 158,400 A 8,10 0 0 0 142,400 L 128,400 A 8,10 0 0 0 112,400 L 98,400 A 8,10 0 0 0 82,400 L 68,400 A 8,10 0 0 0 52,400 L 38,400 A 8,10 0 0 0 22,400 L 10,400 L 0,390 L 0,10 Z"
                fill="url(#glassTicketGrad)"
              />
            </Svg>

            {/* Top Centered Brand Logo Only + Share */}
            <View style={styles.ticketBrandHeader}>
              <View style={styles.logoBox}>
                {group.brandLogo ? (
                  <ExpoImage
                    source={{ uri: group.brandLogo }}
                    style={styles.logoImg}
                    contentFit="contain"
                  />
                ) : (
                  <Text style={styles.logoFallbackText}>
                    {group.brandTitle.slice(0, 2).toUpperCase()}
                  </Text>
                )}
              </View>
            </View>

            {/* Centered Hero Headline (Pulse Ticket Style) */}
            <View style={styles.ticketHeroBlock}>
              <Text style={styles.ticketHeroLine1}>Redeem Your</Text>
              <Text style={styles.ticketHeroLine2}>
                ₹{voucher.denomination.toLocaleString('en-IN')} Voucher
              </Text>
              <Text style={styles.ticketHeroSub}>
                Credit unlocked for {group.brandTitle} Store.
              </Text>
            </View>

            {/* 3 Dotted-Leader Info Rows */}
            <View style={styles.ticketRowsBlock}>
              <View style={styles.ticketLeaderRow}>
                <Text style={styles.ticketLeaderKey}>Store</Text>
                <View style={styles.ticketLeaderDots} />
                <Text style={styles.ticketLeaderVal}>{group.brandTitle}</Text>
              </View>
              <View style={styles.ticketLeaderRow}>
                <Text style={styles.ticketLeaderKey}>Status</Text>
                <View style={styles.ticketLeaderDots} />
                <Text style={styles.ticketLeaderVal}>
                  {voucher.status === 'REDEEMED' ? 'Used' : voucher.status === 'EXPIRED' ? 'Expired' : 'Active'}
                </Text>
              </View>
              <View style={styles.ticketLeaderRow}>
                <Text style={styles.ticketLeaderKey}>Valid</Text>
                <View style={styles.ticketLeaderDots} />
                <Text style={styles.ticketLeaderVal}>{formattedExpiry}</Text>
              </View>
            </View>

            {/* Large Embossed Footer Number (Global Cikka Issued Sequence) */}
            <Text style={styles.ticketWatermarkNumber}>
              #{(voucher as any).globalSerialNumber ?? voucher.cardNumber.replace(/[^A-Z0-9]/gi, '').slice(-5)}
            </Text>
          </View>
        </Animated.View>

        {/* Seamless Lower Code Section */}
        <View style={styles.lowerWhiteSection}>

          <Text style={styles.codeHeading}>CODE</Text>

          <TouchableOpacity
            style={styles.codeBox}
            onPress={handleCopyCode}
            activeOpacity={0.8}
          >
            <Text style={styles.codeValue} selectable>
              {voucher.cardNumber}
            </Text>
          </TouchableOpacity>

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionPrimaryBtn}
              onPress={handleCopyCode}
              activeOpacity={0.85}
            >
              <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                <Rect x="9" y="9" width="13" height="13" rx="2" stroke="#FFFFFF" strokeWidth={2} />
                <Path
                  d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              </Svg>
              <Text style={styles.actionPrimaryText}>
                {copiedType === 'code' ? 'Copied' : 'Copy'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionSecondaryBtn}
              onPress={handlePinAction}
              activeOpacity={0.85}
            >
              {showPin ? (
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Rect x="3" y="11" width="18" height="11" rx="2" stroke="#0F172A" strokeWidth={2} />
                  <Path
                    d="M7 11V7a5 5 0 0 1 9.9-1"
                    stroke="#0F172A"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </Svg>
              ) : (
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none">
                  <Rect x="3" y="11" width="18" height="11" rx="2" stroke="#0F172A" strokeWidth={2} />
                  <Path
                    d="M7 11V7a5 5 0 0 1 10 0v4"
                    stroke="#0F172A"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                </Svg>
              )}
              <Text style={styles.actionSecondaryText}>PIN</Text>
            </TouchableOpacity>
          </View>

          {showPin && voucher.cardPin ? (
            <View style={styles.pinRevealBanner}>
              <Text style={styles.pinRevealLabel}>PIN</Text>
              <Text style={styles.pinRevealValue}>{voucher.cardPin}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  blueTopBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
    backgroundColor: '#1A0E37',
    overflow: 'hidden',
  },
  bgScallopWaveRow: {
    position: 'absolute',
    bottom: -10,
    left: -6,
    right: -6,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bgScallopBump: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 82,
  },
  voucherTabsRow: {
    paddingHorizontal: 24,
    gap: 8,
    paddingBottom: 14,
  },
  voucherTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  voucherTabPillActive: {
    backgroundColor: '#FFFFFF',
  },
  voucherTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  voucherTabTextActive: {
    color: '#7C3AED',
  },
  ticketCardOuter: {
    marginHorizontal: 62,
    zIndex: 10,
  },
  ticketCard: {
    paddingHorizontal: 20,
    paddingTop: 38,
    paddingBottom: 30,
  },
  ticketBrandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  logoBox: {
    width: 88,
    height: 88,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  logoFallbackText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#7C3AED',
  },
  shareSquareBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketHeroBlock: {
    alignItems: 'center',
    marginBottom: 34,
  },
  ticketHeroLine1: {
    fontSize: 25,
    fontWeight: '400',
    color: '#475569',
    letterSpacing: -0.5,
  },
  ticketHeroLine2: {
    fontSize: 27,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.6,
    marginBottom: 8,
  },
  ticketHeroSub: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
  },
  ticketRowsBlock: {
    gap: 12,
    marginBottom: 36,
  },
  ticketLeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketLeaderKey: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  ticketLeaderDots: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderStyle: 'dotted',
    borderColor: 'rgba(15, 23, 42, 0.16)',
    marginHorizontal: 8,
  },
  ticketLeaderVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  ticketWatermarkNumber: {
    fontSize: 38,
    fontWeight: '900',
    color: 'rgba(109, 40, 217, 0.14)',
    textAlign: 'center',
    letterSpacing: 1,
    marginTop: 4,
  },
  lowerWhiteSection: {
    backgroundColor: 'transparent',
    paddingHorizontal: 44,
    paddingTop: 34,
    paddingBottom: 40,
    alignItems: 'center',
  },
  codeHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 10,
  },
  codeBox: {
    width: '100%',
    maxWidth: 260,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  codeValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 1.2,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pinRevealBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    minWidth: 140,
  },
  pinRevealLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  pinRevealValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 1.5,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  actionsRow: {
    width: '100%',
    maxWidth: 260,
    flexDirection: 'row',
    gap: 12,
  },
  actionPrimaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#111827',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  actionPrimaryText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionSecondaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  actionSecondaryText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
});
