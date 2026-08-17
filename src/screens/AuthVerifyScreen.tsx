import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity,
  Animated, Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface AuthVerifyScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const STEPS = [
  { icon: 'CheckCircle', title: 'PAN Verified', sub: 'Details fetched securely', delay: 0 },
  { icon: 'Server', title: 'Credit Bureau', sub: 'Connected seamlessly', delay: 800 },
  { icon: 'UserCheck', title: 'User is Valid', sub: 'Ready to proceed', delay: 1600, final: true },
];

export default function AuthVerifyScreen({ onNavigate, data }: AuthVerifyScreenProps) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const stepOpacities = useRef(STEPS.map(() => new Animated.Value(0))).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;
  const [allDone, setAllDone] = useState(false);

  useEffect(() => {
    // Spin the conic ring
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 3000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Fade in each step sequentially
    STEPS.forEach((step, i) => {
      setTimeout(() => {
        Animated.timing(stepOpacities[i], {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();

        if (i === STEPS.length - 1) {
          setTimeout(() => {
            Animated.timing(btnOpacity, {
              toValue: 1,
              duration: 500,
              useNativeDriver: true,
            }).start(() => setAllDone(true));
          }, 500);
        }
      }, step.delay);
    });
  }, []);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#050507', '#050507', 'rgba(124, 58, 237, 0.14)']}
        locations={[0, 0.82, 1.0]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      <View style={styles.centeredContent}>
        {/* Spinning ring with shield */}
        <View style={styles.spinnerWrap}>
          <Animated.View style={[styles.spinRing, { transform: [{ rotate: spin }] }]}>
            <LinearGradient
              colors={['#7C3AED', '#EC4899', '#7C3AED']}
              style={styles.spinGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          </Animated.View>
          <View style={styles.spinnerInner}>
            <CikkaIcon name="Shield" color="#A78BFA" size={44} />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>Verifying Profile</Text>

        {/* Steps card */}
        <View style={styles.stepsCard}>
          {STEPS.map((step, i) => (
            <Animated.View
              key={i}
              style={[styles.stepRow, { opacity: stepOpacities[i] }]}
            >
              <View style={[styles.stepIcon, step.final && styles.stepIconFinal]}>
                <CikkaIcon
                  name={step.icon as any}
                  color={step.final ? '#fff' : '#A78BFA'}
                  size={18}
                />
              </View>
              <View>
                <Text style={[styles.stepTitle, step.final && styles.stepTitleFinal]}>
                  {step.title}
                </Text>
                <Text style={[styles.stepSub, step.final && styles.stepSubFinal]}>
                  {step.sub}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>

        {/* Enter App button — fades in last */}
        <Animated.View style={[styles.btnWrap, { opacity: btnOpacity }]}>
          <TouchableOpacity
            style={styles.enterBtn}
            activeOpacity={0.85}
            disabled={!allDone}
            onPress={() => onNavigate?.('home')}
          >
            <Text style={styles.enterBtnText}>Enter the App</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  centeredContent: {
    flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24,
  },
  spinnerWrap: {
    width: 96, height: 96, marginBottom: 32, alignItems: 'center', justifyContent: 'center',
  },
  spinRing: {
    position: 'absolute', inset: 0, width: 96, height: 96, borderRadius: 48,
  },
  spinGradient: {
    width: 96, height: 96, borderRadius: 48,
  },
  spinnerInner: {
    position: 'absolute', width: 88, height: 88, borderRadius: 44,
    backgroundColor: '#0A0810', alignItems: 'center', justifyContent: 'center',
  },
  title: {
    fontSize: 24, fontWeight: '800', color: '#A78BFA',
    letterSpacing: -0.5, marginBottom: 32, textAlign: 'center',
  },
  stepsCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 24, padding: 24, gap: 20, width: '100%',
    maxWidth: 300, marginBottom: 36,
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepIcon: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: 'rgba(124,58,237,0.15)',
    borderWidth: 1, borderColor: 'rgba(124,58,237,0.3)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  stepIconFinal: {
    backgroundColor: '#7C3AED', borderColor: '#4C1D95',
  },
  stepTitle: { fontSize: 14, fontWeight: '600', color: '#F1F5F9', marginBottom: 2 },
  stepTitleFinal: { color: '#fff' },
  stepSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },
  stepSubFinal: { color: 'rgba(255,255,255,0.6)' },
  btnWrap: { width: '100%', maxWidth: 320 },
  enterBtn: {
    width: '100%', height: 52, borderRadius: 14, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center',
  },
  enterBtnText: { fontSize: 15, fontWeight: '600', color: '#fff' },
});
