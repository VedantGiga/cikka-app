import React, { useEffect } from 'react';
import { StyleSheet, Text, View, Image, Animated, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export interface SplashScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function SplashScreen({ onNavigate }: SplashScreenProps) {
  const logoScale = React.useRef(new Animated.Value(0.85)).current;
  const textOpacity = React.useRef(new Animated.Value(0)).current;
  const textTranslateY = React.useRef(new Animated.Value(8)).current;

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

    // Auto-navigate to onboarding after 2.5s
    const timer = setTimeout(() => {
      onNavigate?.('onboarding');
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#000000', '#130B24', '#000000']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0.2 }}
        end={{ x: 0.5, y: 0.9 }}
      />
      
      <Animated.View style={[styles.content, { transform: [{ scale: logoScale }] }]}>
        <View style={styles.logoWrapper}>
          <Image
            source={require('../../Cikka Logo (Non-png).png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        
        <Animated.View style={{ opacity: textOpacity, transform: [{ translateY: textTranslateY }] }}>
          <Text style={styles.brandText}>CIKKA</Text>
          <Text style={styles.tagline}>INTELLIGENT FINANCE</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrapper: {
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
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
