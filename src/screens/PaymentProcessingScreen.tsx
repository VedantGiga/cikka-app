import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Animated, Easing } from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface PaymentProcessingScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  data?: any;
}

export default function PaymentProcessingScreen({ onNavigate, data }: PaymentProcessingScreenProps) {
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Progress bar animation
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 3000, // 3 seconds delay
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) {
        onNavigate?.('payment-success', data);
      }
    });
  }, []);

  const scale1 = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });
  const opacity1 = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.0] });

  const scale2 = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] });
  const opacity2 = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0] });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <View style={styles.container}>
      <View style={styles.centerContent}>
        {/* Pulsing Icon */}
        <View style={styles.iconContainer}>
          <Animated.View style={[styles.pulseCircle, styles.circle2, { transform: [{ scale: scale2 }], opacity: opacity2 }]} />
          <Animated.View style={[styles.pulseCircle, styles.circle1, { transform: [{ scale: scale1 }], opacity: opacity1 }]} />
          <View style={styles.iconInner}>
            <CikkaIcon name="RefreshCcw" color="#A78BFA" size={24} />
          </View>
        </View>

        {/* Text */}
        <Text style={styles.title}>Opening Partner App...</Text>
        <Text style={styles.subtext}>Please complete the payment securely.</Text>

        {/* Loading Bar */}
        <View style={styles.progressBarContainer}>
          <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070c',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContent: {
    alignItems: 'center',
    width: '100%',
  },
  iconContainer: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    position: 'relative',
  },
  pulseCircle: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: '#7C3AED',
  },
  circle1: {
    width: 86,
    height: 86,
  },
  circle2: {
    width: 140,
    height: 140,
  },
  iconInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(124, 58, 237, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  subtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 40,
  },
  progressBarContainer: {
    width: 140,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#7C3AED',
    borderRadius: 2,
  },
});
