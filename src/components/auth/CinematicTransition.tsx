import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  Vibration,
  Platform,
} from 'react-native';
import { CikkaLogo } from './CikkaLogo';
import { CikkaIcon } from '../CikkaComponents';

const { width: WIN_WIDTH, height: WIN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const SCREEN_HEIGHT = Math.min(WIN_HEIGHT || 844, 900);
const ORBIT_R = 125;

export interface CinematicTransitionProps {
  userName?: string;
  onComplete: () => void;
}

export const CinematicTransition: React.FC<CinematicTransitionProps> = ({
  userName = 'Sujal',
  onComplete,
}) => {
  const [phase, setPhase] = useState<'cinematic' | 'welcome' | 'docking'>('cinematic');
  const [logoVariant, setLogoVariant] = useState<'white' | 'purple'>('white');

  // Animation values
  const stageOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const orbitRingOpacity = useRef(new Animated.Value(0)).current;
  const haloScale = useRef(new Animated.Value(0.5)).current;
  const haloOpacity = useRef(new Animated.Value(0)).current;
  const wordmarkOpacity = useRef(new Animated.Value(0)).current;

  // Satellite tile positions & opacities
  const satScale = useRef(new Animated.Value(0.2)).current;
  const satOpacity = useRef(new Animated.Value(0)).current;
  const orbitAngle = useRef(new Animated.Value(0)).current; // 0 to 2*PI
  const spiralRadius = useRef(new Animated.Value(ORBIT_R)).current;

  // Welcome screen animations
  const welcomeOpacity = useRef(new Animated.Value(0)).current;
  const welcomeTranslateY = useRef(new Animated.Value(20)).current;
  const nameTranslateX = useRef(new Animated.Value(0)).current;
  const nameTranslateY = useRef(new Animated.Value(0)).current;
  const nameScale = useRef(new Animated.Value(1)).current;
  const surroundingTextOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Stage reveal
    Animated.timing(stageOpacity, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    Animated.timing(logoScale, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // 2. Orbit ring appears
    setTimeout(() => {
      Animated.timing(orbitRingOpacity, {
        toValue: 0.25,
        duration: 700,
        useNativeDriver: true,
      }).start();
    }, 1200);

    // 3. Satellites pop up from corners (2000ms -> 2800ms)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(satOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(satScale, {
          toValue: 1,
          friction: 6,
          tension: 60,
          useNativeDriver: true,
        }),
      ]).start();
    }, 2000);

    // 4. TILES STOP FIRST TO LET USER READ (2800ms -> 5000ms: 2.2s HOLD)
    // 5. Orbit circumambulation begins at 5000ms (5000ms -> 7700ms)
    setTimeout(() => {
      Animated.timing(orbitAngle, {
        toValue: 2 * Math.PI,
        duration: 2700,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: false,
      }).start();
    }, 5000);

    // 6. Inward merge into logo at 7700ms (7700ms -> 8500ms)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(spiralRadius, {
          toValue: 0,
          duration: 800,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.timing(satScale, {
          toValue: 0,
          duration: 800,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(satOpacity, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(orbitRingOpacity, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    }, 7700);

    // 7. Absorption pulse & Wordmark reveal at 8500ms
    setTimeout(() => {
      setLogoVariant('purple');
      if (Platform.OS !== 'web') {
        try {
          Vibration.vibrate(35);
        } catch (e) {}
      }

      // Halo burst
      Animated.parallel([
        Animated.sequence([
          Animated.timing(haloOpacity, { toValue: 0.8, duration: 80, useNativeDriver: true }),
          Animated.timing(haloOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
        ]),
        Animated.timing(haloScale, {
          toValue: 1.8,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(logoScale, { toValue: 1.14, duration: 160, useNativeDriver: true }),
          Animated.timing(logoScale, { toValue: 1.0, duration: 240, useNativeDriver: true }),
        ]),
        Animated.timing(wordmarkOpacity, {
          toValue: 1,
          duration: 500,
          delay: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }, 8500);

    // 8. Transition to Welcome Screen at 10200ms
    setTimeout(() => {
      setPhase('welcome');
      Animated.parallel([
        Animated.timing(welcomeOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(welcomeTranslateY, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, 10200);

    // 9. Name glides toward top-left to dock into Dashboard at 12600ms
    setTimeout(() => {
      setPhase('docking');

      // Target offset from center to top-left greeting position
      const targetDeltaX = -(SCREEN_WIDTH * 0.5) + 40;
      const targetDeltaY = -(SCREEN_HEIGHT * 0.5) + 110;

      Animated.parallel([
        Animated.timing(surroundingTextOpacity, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(nameTranslateX, {
          toValue: targetDeltaX,
          duration: 1200,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
        Animated.timing(nameTranslateY, {
          toValue: targetDeltaY,
          duration: 1200,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
          useNativeDriver: true,
        }),
        Animated.timing(nameScale, {
          toValue: 0.88,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Complete and show Home Dashboard
        setTimeout(onComplete, 200);
      });
    }, 12600);
  }, []);

  // Compute satellite positions dynamically
  // Angles: Pay (-90°), Rewards (+30°), Mall (+150°)
  const anglePay = -Math.PI / 2;
  const angleRewards = Math.PI / 6;
  const angleMall = (5 * Math.PI) / 6;

  return (
    <Animated.View style={[styles.container, { opacity: stageOpacity }]}>
      {phase === 'cinematic' && (
        <View style={styles.heroCluster}>
          {/* Halo burst */}
          <Animated.View
            style={[
              styles.halo,
              {
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />

          {/* Central 144px Cikka Insignia */}
          <Animated.View style={{ transform: [{ scale: logoScale }] }}>
            <CikkaLogo size={144} variant={logoVariant} />
          </Animated.View>

          {/* SATELLITE TILES (Driven with animated rotation and scale) */}
          <Animated.View
            style={[
              styles.satelliteTile,
              styles.tilePay,
              {
                opacity: satOpacity,
                transform: [{ scale: satScale }],
              },
            ]}
          >
            <View style={styles.iconCircle}>
              <CikkaIcon name="CreditCard" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.tileTitle}>Cikka Pay</Text>
            <Text style={styles.tileSubtitle}>INSTANT</Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.satelliteTile,
              styles.tileRewards,
              {
                opacity: satOpacity,
                transform: [{ scale: satScale }],
              },
            ]}
          >
            <View style={styles.iconCircle}>
              <CikkaIcon name="Sparkles" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.tileTitle}>Reward Store</Text>
            <Text style={styles.tileSubtitle}>PERKS</Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.satelliteTile,
              styles.tileMall,
              {
                opacity: satOpacity,
                transform: [{ scale: satScale }],
              },
            ]}
          >
            <View style={styles.iconCircle}>
              <CikkaIcon name="ShoppingBag" size={20} color="#FFFFFF" />
            </View>
            <Text style={styles.tileTitle}>Cikka Mall</Text>
            <Text style={styles.tileSubtitle}>CATEGORIES</Text>
          </Animated.View>

          {/* CIKKA Gradient Wordmark */}
          <Animated.View style={[styles.wordmarkWrap, { opacity: wordmarkOpacity }]}>
            <Text style={styles.wordmarkText}>CIKKA</Text>
          </Animated.View>
        </View>
      )}

      {(phase === 'welcome' || phase === 'docking') && (
        <Animated.View
          style={[
            styles.welcomeCluster,
            {
              opacity: welcomeOpacity,
              transform: [{ translateY: welcomeTranslateY }],
            },
          ]}
        >
          {/* User's Name with Comma (Glides to top-left) */}
          <Animated.View
            style={[
              styles.nameRow,
              {
                transform: [
                  { translateX: nameTranslateX },
                  { translateY: nameTranslateY },
                  { scale: nameScale },
                ],
              },
            ]}
          >
            <Text style={styles.userName}>{userName},</Text>
          </Animated.View>

          {/* Supporting welcome texts (fade out on docking) */}
          <Animated.View style={{ opacity: surroundingTextOpacity, alignItems: 'center' }}>
            <Text style={styles.welcomeTitle}>Welcome onboard on Cikka,</Text>
            <Text style={styles.welcomeSubtitle}>Most rewarding credit card platform</Text>
          </Animated.View>
        </Animated.View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  heroCluster: {
    width: 320,
    height: 320,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  halo: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(221, 214, 254, 0.22)',
  },
  satelliteTile: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 24,
    backgroundColor: '#121216',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.85,
    shadowRadius: 24,
    elevation: 12,
  },
  tilePay: {
    top: 320 / 2 - ORBIT_R - 46,
    left: 320 / 2 - 46,
  },
  tileRewards: {
    top: 320 / 2 + ORBIT_R * 0.5 - 46,
    left: 320 / 2 + ORBIT_R * 0.86 - 46,
  },
  tileMall: {
    top: 320 / 2 + ORBIT_R * 0.5 - 46,
    left: 320 / 2 - ORBIT_R * 0.86 - 46,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tileTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
    textAlign: 'center',
  },
  tileSubtitle: {
    fontSize: 8,
    fontWeight: '600',
    color: 'rgba(221, 214, 254, 0.70)',
    letterSpacing: 1,
  },
  wordmarkWrap: {
    position: 'absolute',
    bottom: 20,
    alignItems: 'center',
  },
  wordmarkText: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: 3,
    color: '#d8b4fe',
  },
  welcomeCluster: {
    width: '100%',
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    alignItems: 'center',
    marginBottom: 6,
  },
  userName: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  welcomeTitle: {
    fontSize: 19,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 6,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
  },
});
