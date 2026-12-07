import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Image, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export interface SplashScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function SplashScreen({ onNavigate }: SplashScreenProps) {
  const logoScale = useState(() => new Animated.Value(0.85))[0];
  const textOpacity = useState(() => new Animated.Value(0))[0];
  const textTranslateY = useState(() => new Animated.Value(8))[0];

  const onNavigateRef = useRef(onNavigate);
  useEffect(() => {
    onNavigateRef.current = onNavigate;
  }, [onNavigate]);

  useEffect(() => {
    // Animations
    Animated.parallel([
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(400),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(textTranslateY, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    // Auto-navigate after splash animation finishes if callback provided
    const timer = setTimeout(() => {
      onNavigateRef.current?.('onboarding');
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1a0f30', '#050507', '#1a0f30']}
        locations={[0, 0.5, 1.0]}
        style={StyleSheet.absoluteFill}
      />
      
      <Animated.View style={[styles.content, { transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoWrapper}>
          <Image
            source={require('../../assets/images/image.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        
        <Animated.View style={{ opacity: textOpacity, transform: [{ translateY: textTranslateY }] }}>
          <Text style={styles.tagline}>YOUR CREDIT CARDS, SMARTER.</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050507',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrapper: {
    width: 180,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brandText: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 8,
    textAlign: 'center',
    marginVertical: 4,
  },
  tagline: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 4,
    textAlign: 'center',
    marginTop: 4,
  },
});
