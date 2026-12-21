import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const REWARDS_3D_IMG = require('../../../assets/images/home/rewards-3d.png');
const PAY_CARD_3D_IMG = require('../../../assets/images/home/icon-pay-card-3d.png');
const BAG_3D_IMG = require('../../../assets/images/home/icon-bag-3d.png');

export interface HomeExploreBentoProps {
  scale?: number;
  onPressRewards: () => void;
  onPressPay: () => void;
  onPressMall: () => void;
}

export const HomeExploreBento = React.memo(function HomeExploreBento({
  scale = 1,
  onPressRewards,
  onPressPay,
  onPressMall,
}: HomeExploreBentoProps) {
  const smallRowH = Math.round(98 * scale);
  const tallH = smallRowH * 2 + 8;

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, scale !== 1 && { fontSize: Math.round(16 * scale) }]}>
        Explore services
      </Text>

      <View style={styles.bentoGrid}>
        {/* Left Tall Card: Rewards Store */}
        <Pressable
          onPress={onPressRewards}
          style={({ pressed }) => [
            styles.bentoColLeft,
            styles.rewardsCard,
            { height: tallH },
            pressed && styles.pressedCard,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Rewards Store"
        >
          <LinearGradient
            colors={['#f4f5f7', '#e2e4e9', '#cfd3dc']}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.rewardsContent}>
            <Text style={[styles.bentoTitle, scale !== 1 && { fontSize: Math.round(15.5 * scale), lineHeight: Math.round(19 * scale) }]}>
              Rewards Store
            </Text>
            <Text style={[styles.bentoSub, styles.rewardsSub, scale !== 1 && { fontSize: Math.round(12.5 * scale), lineHeight: Math.round(16.5 * scale) }]}>
              {'Redeem exclusive\ndeals & perks'}
            </Text>
          </View>
          <Image
            source={REWARDS_3D_IMG}
            style={[styles.rewardsArt, scale !== 1 && { width: Math.round(146 * scale), height: Math.round(128 * scale) }]}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        </Pressable>

        {/* Right Column: Cikka Pay + Cikka Mall */}
        <View style={[styles.bentoColRight, styles.rightStack]}>
          <Pressable
            onPress={onPressPay}
            style={({ pressed }) => [
              styles.smallCard,
              { height: smallRowH },
              pressed && styles.pressedCard,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Cikka Pay"
          >
            <Text style={[styles.smallTitle, scale !== 1 && { fontSize: Math.round(15 * scale), lineHeight: Math.round(18 * scale) }]}>
              Cikka Pay
            </Text>
            <Text style={[styles.smallSub, scale !== 1 && { fontSize: Math.round(11.5 * scale), lineHeight: Math.round(14.5 * scale) }]} numberOfLines={2}>
              Bill payments &amp; more
            </Text>
            <Image
              source={PAY_CARD_3D_IMG}
              style={[styles.payArt, scale !== 1 && { width: Math.round(48 * scale), height: Math.round(48 * scale) }]}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
            <LinearGradient
              colors={['#686b78', '#2c2e36', '#101115', '#050507']}
              locations={[0, 0.38, 0.82, 1]}
              start={{ x: 0.25, y: 0.15 }}
              end={{ x: 0.9, y: 0.95 }}
              style={styles.rupeeCoin}
            >
              <Text style={styles.rupeeText}>₹</Text>
            </LinearGradient>
          </Pressable>

          <Pressable
            onPress={onPressMall}
            style={({ pressed }) => [
              styles.smallCard,
              { height: smallRowH },
              pressed && styles.pressedCard,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Cikka Mall"
          >
            <Text style={[styles.smallTitle, scale !== 1 && { fontSize: Math.round(15 * scale), lineHeight: Math.round(18 * scale) }]}>
              Cikka Mall
            </Text>
            <Text style={[styles.smallSub, scale !== 1 && { fontSize: Math.round(11.5 * scale), lineHeight: Math.round(14.5 * scale) }]} numberOfLines={2}>
              Most rewarding products
            </Text>
            <Image
              source={BAG_3D_IMG}
              style={[styles.mallArt, scale !== 1 && { width: Math.round(54 * scale), height: Math.round(54 * scale) }]}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    fontWeight: '600',
    color: '#191922',
    letterSpacing: -0.15,
    marginBottom: 18,
    paddingHorizontal: 2,
  },
  bentoGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  bentoColLeft: {
    flex: 0.86,
  },
  bentoColRight: {
    flex: 1.14,
  },
  rightStack: {
    gap: 8,
    marginRight: 6,
  },
  rewardsCard: {
    borderRadius: 18,
    overflow: 'hidden',
    marginLeft: 6,
    shadowColor: '#181a26',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
    padding: 15,
  },
  rewardsContent: {
    zIndex: 2,
  },
  bentoTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15.5,
    fontWeight: '600',
    letterSpacing: -0.2,
    color: '#191922',
    lineHeight: 19,
  },
  bentoSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    lineHeight: 16.5,
    marginTop: 5,
  },
  rewardsSub: {
    color: '#5b5e6b',
  },
  rewardsArt: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 146,
    height: 128,
  },
  smallCard: {
    backgroundColor: '#f5f5f7',
    borderRadius: 18,
    paddingTop: 13,
    paddingHorizontal: 13,
    paddingBottom: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  smallTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
    color: '#191922',
    lineHeight: 18,
  },
  smallSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#848591',
    marginTop: 4,
    lineHeight: 14.5,
    maxWidth: '64%',
  },
  payArt: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    width: 48,
    height: 48,
    transform: [{ rotate: '-10deg' }],
  },
  rupeeCoin: {
    position: 'absolute',
    right: 6,
    bottom: 41,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  rupeeText: {
    fontFamily: 'Inter_800ExtraBold',
    color: '#f6f7fa',
    fontSize: 11,
    fontWeight: '800',
    includeFontPadding: false,
  },
  mallArt: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    width: 48,
    height: 48,
  },
  pressedCard: {
    transform: [{ scale: 0.98 }],
    opacity: 0.92,
  },
});

