import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

const CI_COIN_IMAGE = require('../../../assets/images/ci-coin.png');
const CASHBACK_NOTE_IMAGE = require('../../../assets/images/cashback-note.png');

const formatRupees = (val: number) =>
  `₹${(Number(val) || 0).toLocaleString('en-IN', {
    minimumFractionDigits: val % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

export interface RewardRevealViewProps {
  cashbackAmount: number;
  ciPoints: number;
  ctaLabel?: string;
  onContinue: () => void;
  onBack?: () => void;
}

export function RewardRevealView({
  cashbackAmount,
  ciPoints,
  ctaLabel = 'Continue →',
  onContinue,
  onBack,
}: RewardRevealViewProps) {
  const insets = useSafeAreaInsets();
  const rewardLeftAnim = useRef(new Animated.Value(0)).current;
  const rewardRightAnim = useRef(new Animated.Value(0)).current;
  const rewardCardAnim = useRef(new Animated.Value(0)).current;
  const rewardBtnAnim = useRef(new Animated.Value(0)).current;
  const rewardFloatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    rewardLeftAnim.setValue(0);
    rewardRightAnim.setValue(0);
    rewardCardAnim.setValue(0);
    rewardBtnAnim.setValue(0);
    rewardFloatAnim.setValue(0);

    Animated.stagger(95, [
      Animated.spring(rewardLeftAnim, {
        toValue: 1,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(rewardRightAnim, {
        toValue: 1,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(rewardCardAnim, {
        toValue: 1,
        tension: 60,
        friction: 9,
        useNativeDriver: true,
      }),
      Animated.spring(rewardBtnAnim, {
        toValue: 1,
        tension: 65,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(rewardFloatAnim, {
          toValue: 1,
          duration: 1900,
          useNativeDriver: true,
        }),
        Animated.timing(rewardFloatAnim, {
          toValue: 0,
          duration: 1900,
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();
    return () => floatLoop.stop();
  }, [cashbackAmount, ciPoints]);

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top + 8,
          paddingBottom: Math.max(insets.bottom + 16, 24),
        },
      ]}
    >
      <LinearGradient
        colors={['#D4F6DF', '#E8FCE9', '#F4ECFF', '#E4DCFF', '#CFD8FF', '#F5F6F8']}
        locations={[0, 0.2, 0.36, 0.52, 0.64, 0.78]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBack || onContinue}
          style={styles.backBtn}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M15 18L9 12L15 6"
              stroke="#111827"
              strokeWidth={2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rewards</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View>
          {/* Symmetrical 2-Column Hero: Cashback (Left) & CI Points (Right) */}
          <View style={styles.dualHero}>
            <Animated.View
              style={[
                styles.heroCol,
                {
                  opacity: rewardLeftAnim,
                  transform: [
                    {
                      translateY: rewardLeftAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [28, 0],
                      }),
                    },
                    {
                      scale: rewardLeftAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.65, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.heroMediaStage,
                  {
                    transform: [
                      {
                        translateY: rewardFloatAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, -6],
                        }),
                      },
                      {
                        rotate: rewardLeftAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['-10deg', '0deg'],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Image
                  source={CASHBACK_NOTE_IMAGE}
                  style={{ width: 124, height: 86 }}
                  resizeMode="contain"
                />
              </Animated.View>
              <Text style={styles.balanceValue}>+{formatRupees(cashbackAmount)}</Text>
            </Animated.View>

            <Animated.View
              style={[
                styles.heroCol,
                {
                  opacity: rewardRightAnim,
                  transform: [
                    {
                      translateY: rewardRightAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [28, 0],
                      }),
                    },
                    {
                      scale: rewardRightAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.65, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.heroMediaStage,
                  {
                    transform: [
                      { perspective: 900 },
                      {
                        translateY: rewardFloatAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-6, 0],
                        }),
                      },
                      {
                        rotateY: rewardRightAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['180deg', '0deg'],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Image
                  source={CI_COIN_IMAGE}
                  style={{ width: 96, height: 96 }}
                  resizeMode="contain"
                />
              </Animated.View>
              <Text style={styles.tierPointsText}>
                +{ciPoints.toLocaleString('en-IN')}
              </Text>
            </Animated.View>
          </View>

          {/* Reward Credits Card */}
          <Animated.View
            style={[
              styles.secondaryCard,
              {
                opacity: rewardCardAnim,
                transform: [
                  {
                    translateY: rewardCardAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [32, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.sectionHeading}>Reward Credits</Text>

            <View style={styles.listRow}>
              <View style={[styles.listIcon, { backgroundColor: '#F1F5F9' }]}>
                <Image
                  source={CASHBACK_NOTE_IMAGE}
                  style={{ width: 26, height: 18 }}
                  resizeMode="contain"
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.listTitleRow}>
                  <Text style={styles.listTitle}>Cashback Earned</Text>
                  <Text style={styles.listInlineVal}>{formatRupees(cashbackAmount)}</Text>
                </View>
                <Text style={styles.listSub}>Added to your Cikka Wallet</Text>
              </View>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>Done</Text>
              </View>
            </View>

            <View style={styles.listDivider} />

            <View style={[styles.listRow, { marginBottom: 0, paddingTop: 14 }]}>
              <View style={[styles.listIcon, { backgroundColor: '#F5F3FF' }]}>
                <Image
                  source={CI_COIN_IMAGE}
                  style={{ width: 24, height: 24 }}
                  resizeMode="contain"
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.listTitleRow}>
                  <Text style={styles.listTitle}>CI Points Earned</Text>
                  <Text style={styles.listInlineVal}>{ciPoints.toLocaleString('en-IN')}</Text>
                </View>
                <Text style={styles.listSub}>Added to your Rewards Wallet</Text>
              </View>
              <View style={styles.statusPillActive}>
                <Text style={styles.statusPillActiveText}>Credited</Text>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* Bottom-Anchored CTA */}
        <Animated.View
          style={{
            opacity: rewardBtnAnim,
            transform: [
              {
                translateY: rewardBtnAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [24, 0],
                }),
              },
            ],
          }}
        >
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onContinue}
            style={styles.continueBtn}
          >
            <Text style={styles.continueBtnText}>{ctaLabel}</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: '#F5F6F8',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 44,
    marginBottom: 8,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 12,
  },
  dualHero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 22,
    paddingVertical: 22,
    paddingHorizontal: 8,
    gap: 16,
  },
  heroCol: {
    flex: 1,
    alignItems: 'center',
  },
  heroMediaStage: {
    width: 128,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  balanceValue: {
    fontSize: 30,
    fontFamily: 'Inter_900Black',
    color: '#0F172A',
    letterSpacing: -0.8,
  },
  tierPointsText: {
    fontSize: 30,
    fontFamily: 'Inter_900Black',
    color: '#6D28D9',
    letterSpacing: -0.8,
  },
  secondaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 24,
    padding: 20,
    marginTop: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 4,
  },
  sectionHeading: {
    fontSize: 16,
    fontFamily: 'Inter_800ExtraBold',
    color: '#0F172A',
    marginBottom: 16,
    letterSpacing: -0.2,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
  },
  listDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  listIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  listTitle: {
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
  },
  listInlineVal: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    color: '#111827',
  },
  listSub: {
    fontSize: 11.5,
    fontFamily: 'Inter_500Medium',
    color: '#6B7280',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#EAF7EC',
  },
  statusPillText: {
    fontSize: 12.5,
    fontFamily: 'Inter_700Bold',
    color: '#3D9943',
  },
  statusPillActive: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#59B95E',
  },
  statusPillActiveText: {
    fontSize: 12.5,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  continueBtn: {
    width: '100%',
    height: 56,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  continueBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: '#ffffff',
    letterSpacing: 0.1,
  },
});
