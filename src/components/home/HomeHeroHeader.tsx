import type { AppCardItem } from '@/context/CardContext';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const BAG_3D_IMG = require('../../../assets/images/home/icon-bag-3d.png');
const CARD_3D_IMG = require('../../../assets/images/home/icon-card-3d.png');
const CIKKA_LOGO_IMG = require('../../../assets/images/cikka-logo.png');

export interface HomeHeroHeaderProps {
  topInset: number;
  firstName: string;
  greeting: string;
  unreadCount: number;
  photoUri?: string | null;
  scale?: number;
  cards?: AppCardItem[];
  onPressProfile: () => void;
  onPressNotifications: () => void;
}

export const HomeHeroHeader = React.memo(function HomeHeroHeader({
  topInset,
  firstName,
  greeting,
  unreadCount,
  photoUri,
  scale = 1,
  cards = [],
  onPressProfile,
  onPressNotifications,
}: HomeHeroHeaderProps) {
  const activeCard = cards[0];

  const { dueText, dueDate, amountText } = useMemo(() => {
    if (!activeCard) {
      return {
        dueText: 'No dues',
        dueDate: '',
        amountText: '₹0.00',
      };
    }
    const rawDue = activeCard.dueText || 'No dues';
    const rawDate = activeCard.dueDate ? `(${activeCard.dueDate})` : '';
    const rawAmt = activeCard.dueAmount || activeCard.balance || '₹0.00';
    return {
      dueText: rawDue,
      dueDate: rawDate,
      amountText: rawAmt.startsWith('₹') ? rawAmt : `₹${rawAmt}`,
    };
  }, [activeCard]);
  return (
    <View style={styles.heroWrap}>
      <View style={[styles.inner, { paddingTop: topInset > 0 ? topInset + 30 : 48 }]}>
        {/* Greeting (Left) & Notification Bell + Profile Icon (Right) */}
        <View style={styles.topBar}>
          <Pressable
            onPress={onPressProfile}
            hitSlop={10}
            style={({ pressed }) => [styles.greetingCol, pressed && styles.pressedFade]}
            accessibilityRole="button"
            accessibilityLabel="Profile"
          >
            <Text style={[styles.greetingText, scale !== 1 && { fontSize: Math.round(15 * scale), lineHeight: Math.round(19 * scale) }]} numberOfLines={1}>
              {greeting},
            </Text>
            <Text style={[styles.greetingName, scale !== 1 && { fontSize: Math.round(19.5 * scale), lineHeight: Math.round(24 * scale) }]} numberOfLines={1}>
              {firstName}
            </Text>
          </Pressable>

          <View style={styles.topBarActions}>
            <Pressable
              onPress={onPressNotifications}
              hitSlop={10}
              style={({ pressed }) => [styles.bellBtn, pressed && styles.pressedFade]}
              accessibilityRole="button"
              accessibilityLabel="Notifications"
            >
              <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"
                  stroke="#ffffff"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <Path
                  d="M13.73 21a2 2 0 0 1-3.46 0"
                  stroke="#ffffff"
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              {unreadCount > 0 ? <View style={styles.unreadDot} /> : null}
            </Pressable>

            <Pressable
              onPress={onPressProfile}
              hitSlop={10}
              style={({ pressed }) => [pressed && styles.pressedFade]}
              accessibilityRole="button"
              accessibilityLabel="Profile"
            >
              <LinearGradient
                colors={['#a855f7', '#6d28d9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.profileRing}
              >
                <View style={styles.profileInner}>
                  {photoUri ? (
                    <Image
                      source={{ uri: photoUri }}
                      style={styles.profileAvatarImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  ) : (
                    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
                      <Circle cx="12" cy="8" r="4" stroke="#1f1f24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                      <Path d="M5 20a7 7 0 0 1 14 0" stroke="#1f1f24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  )}
                </View>
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* Promo Hero Row */}
        <View style={styles.heroRow}>
          <View style={styles.leftCopy}>
            <View style={styles.dueRow}>
              <Text
                style={[styles.dueLabel, scale !== 1 && { fontSize: Math.round(13.5 * scale) }]}
                numberOfLines={1}
              >
                {dueText}
              </Text>
              {dueDate ? (
                <Text
                  style={[styles.dueDate, scale !== 1 && { fontSize: Math.round(13 * scale) }]}
                  numberOfLines={1}
                >
                  {dueDate}
                </Text>
              ) : null}
            </View>
            <Text
              style={[
                styles.dueAmount,
                scale !== 1 && { fontSize: Math.round(30 * scale), lineHeight: Math.round(34 * scale) },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {amountText}
            </Text>
          </View>

          <View style={styles.phoneWrap}>
            <View style={styles.miniPhone}>
              <View style={styles.miniNotch} />
              <View style={styles.miniLogoCenter}>
                <Image
                  source={CIKKA_LOGO_IMG}
                  style={styles.miniCikkaLogo}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </View>
            </View>

            <View style={styles.qrBadge}>
              <LinearGradient
                colors={['#2756f5', '#5b3df5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.qrInner}
              >
                <Image source={BAG_3D_IMG} style={styles.badgeIcon} contentFit="contain" cachePolicy="memory-disk" />
              </LinearGradient>
            </View>

            <LinearGradient
              colors={['#ff64b4', '#8f3dff']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.coinBadge}
            >
              <Image source={CARD_3D_IMG} style={styles.badgeIconSmall} contentFit="contain" cachePolicy="memory-disk" />
            </LinearGradient>
          </View>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  heroWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  inner: {
    paddingHorizontal: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 34,
    paddingHorizontal: 2,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: -6,
  },
  pressedFade: {
    opacity: 0.78,
  },
  profileRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  profileInner: {
    flex: 1,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileAvatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 19,
  },
  greetingCol: {
    justifyContent: 'center',
  },
  greetingName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.25,
    lineHeight: 24,
  },
  greetingText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.78)',
    lineHeight: 19,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#f43f5e',
    borderWidth: 1,
    borderColor: '#1f1033',
  },
  heroRow: {
    minHeight: 148,
    paddingTop: 10,
    paddingHorizontal: 2,
    paddingBottom: 18,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  leftCopy: {
    flex: 1,
    paddingLeft: 8,
    paddingRight: 6,
    paddingBottom: 12,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginBottom: 4,
  },
  dueLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13.5,
    fontWeight: '600',
    color: '#fb923c',
    letterSpacing: -0.15,
  },
  dueDate: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.55)',
    letterSpacing: -0.15,
  },
  dueAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -1.1,
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  phoneWrap: {
    position: 'relative',
    width: 118,
    height: 122,
    marginRight: 20,
    marginBottom: -18,
  },
  miniPhone: {
    width: 96,
    height: 132,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderColor: '#594a7b',
    marginLeft: 16,
    paddingTop: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  miniNotch: {
    width: 34,
    height: 7,
    backgroundColor: '#3d3358',
    borderRadius: 99,
    marginBottom: 14,
  },
  miniLogoCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 14,
  },
  miniCikkaLogo: {
    width: 38,
    height: 38,
  },
  qrBadge: {
    position: 'absolute',
    left: -12,
    top: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  qrInner: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coinBadge: {
    position: 'absolute',
    right: -6,
    bottom: 20,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#f7a6ff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
    elevation: 5,
  },
  badgeIcon: {
    width: 22,
    height: 22,
  },
  badgeIconSmall: {
    width: 20,
    height: 20,
  },
});
