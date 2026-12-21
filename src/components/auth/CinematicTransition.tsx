import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Vibration,
  Platform,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { CikkaLogo } from './CikkaLogo';
import { CikkaIcon } from '../CikkaComponents';

const BASE_ORBIT_R = 125;

export interface CinematicTransitionProps {
  userName?: string;
  onComplete: () => void;
}

export const CinematicTransition: React.FC<CinematicTransitionProps> = ({
  userName = 'Member',
  onComplete,
}) => {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const screenWidth = Math.min(winWidth || 390, 440);
  const screenHeight = Math.min(winHeight || 844, 900);
  const isTablet = Math.min(winWidth, winHeight) >= 560;
  const tabletScale = isTablet
    ? Math.min(1.85, Math.max(1.48, Math.min(winWidth, winHeight) / 480))
    : 1;
  const orbitR = Math.round(BASE_ORBIT_R * tabletScale);
  const clusterSize = Math.round(320 * tabletScale);
  const tileSize = Math.round(92 * tabletScale);
  const halfTile = tileSize / 2;

  const [phase, setPhase] = useState<'cinematic' | 'welcome' | 'docking'>('cinematic');
  const [logoVariant, setLogoVariant] = useState<'white' | 'purple'>('white');

  // Animation values
  const stageOpacity = useState(() => new Animated.Value(0))[0];
  const logoScale = useState(() => new Animated.Value(0.8))[0];
  const orbitRingOpacity = useState(() => new Animated.Value(0))[0];
  const haloScale = useState(() => new Animated.Value(0.5))[0];
  const haloOpacity = useState(() => new Animated.Value(0))[0];
  const wordmarkOpacity = useState(() => new Animated.Value(0))[0];

  // Satellite tile positions & opacities
  const satScale = useState(() => new Animated.Value(0.2))[0];
  const satOpacity = useState(() => new Animated.Value(0))[0];
  const orbitAngle = useState(() => new Animated.Value(0))[0]; // 0 to 2*PI
  const spiralRadius = useState(() => new Animated.Value(orbitR))[0];

  // Welcome screen animations
  const welcomeOpacity = useState(() => new Animated.Value(0))[0];
  const welcomeTranslateY = useState(() => new Animated.Value(20))[0];
  const nameTranslateX = useState(() => new Animated.Value(0))[0];
  const nameTranslateY = useState(() => new Animated.Value(0))[0];
  const nameScale = useState(() => new Animated.Value(1))[0];
  const surroundingTextOpacity = useState(() => new Animated.Value(1))[0];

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
        useNativeDriver: true,
      }).start();
    }, 5000);

    // 6. Inward merge into logo at 7700ms (7700ms -> 8500ms)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(spiralRadius, {
          toValue: 0,
          duration: 800,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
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
      const targetDeltaX = -(isTablet ? winWidth * 0.5 : screenWidth * 0.5) + 40;
      const targetDeltaY = -(isTablet ? winHeight * 0.5 : screenHeight * 0.5) + 110;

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
        <View style={[styles.heroCluster, isTablet && { width: clusterSize, height: clusterSize }]}>
          {/* Halo burst */}
          <Animated.View
            style={[
              styles.halo,
              isTablet && {
                width: Math.round(180 * tabletScale),
                height: Math.round(180 * tabletScale),
                borderRadius: Math.round(90 * tabletScale),
              },
              {
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />

          {/* Central 144px Cikka Insignia (scaled on tablets/iPads) */}
          <Animated.View style={{ transform: [{ scale: logoScale }] }}>
            <CikkaLogo size={Math.round(144 * tabletScale)} variant={logoVariant} />
          </Animated.View>

          {/* SATELLITE TILES (Driven with animated rotation and scale) */}
          <Animated.View
            style={[
              styles.satelliteTile,
              isTablet
                ? {
                    width: tileSize,
                    height: tileSize,
                    borderRadius: Math.round(24 * tabletScale),
                    padding: Math.round(8 * tabletScale),
                    top: clusterSize / 2 - orbitR - halfTile,
                    left: clusterSize / 2 - halfTile,
                  }
                : styles.tilePay,
              {
                opacity: satOpacity,
                transform: [{ scale: satScale }],
              },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                isTablet && {
                  width: Math.round(32 * tabletScale),
                  height: Math.round(32 * tabletScale),
                  borderRadius: Math.round(12 * tabletScale),
                  marginBottom: Math.round(4 * tabletScale),
                },
              ]}
            >
              <CikkaIcon name="CreditCard" size={Math.round(20 * tabletScale)} color="#FFFFFF" />
            </View>
            <Text style={[styles.tileTitle, isTablet && { fontSize: Math.round(10.5 * tabletScale) }]}>
              Cikka Pay
            </Text>
            <Text style={[styles.tileSubtitle, isTablet && { fontSize: Math.round(8 * tabletScale) }]}>
              INSTANT
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.satelliteTile,
              isTablet
                ? {
                    width: tileSize,
                    height: tileSize,
                    borderRadius: Math.round(24 * tabletScale),
                    padding: Math.round(8 * tabletScale),
                    top: clusterSize / 2 + orbitR * 0.5 - halfTile,
                    left: clusterSize / 2 + orbitR * 0.86 - halfTile,
                  }
                : styles.tileRewards,
              {
                opacity: satOpacity,
                transform: [{ scale: satScale }],
              },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                isTablet && {
                  width: Math.round(32 * tabletScale),
                  height: Math.round(32 * tabletScale),
                  borderRadius: Math.round(12 * tabletScale),
                  marginBottom: Math.round(4 * tabletScale),
                },
              ]}
            >
              <CikkaIcon name="Sparkles" size={Math.round(20 * tabletScale)} color="#FFFFFF" />
            </View>
            <Text style={[styles.tileTitle, isTablet && { fontSize: Math.round(10.5 * tabletScale) }]}>
              Reward Store
            </Text>
            <Text style={[styles.tileSubtitle, isTablet && { fontSize: Math.round(8 * tabletScale) }]}>
              PERKS
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.satelliteTile,
              isTablet
                ? {
                    width: tileSize,
                    height: tileSize,
                    borderRadius: Math.round(24 * tabletScale),
                    padding: Math.round(8 * tabletScale),
                    top: clusterSize / 2 + orbitR * 0.5 - halfTile,
                    left: clusterSize / 2 - orbitR * 0.86 - halfTile,
                  }
                : styles.tileMall,
              {
                opacity: satOpacity,
                transform: [{ scale: satScale }],
              },
            ]}
          >
            <View
              style={[
                styles.iconCircle,
                isTablet && {
                  width: Math.round(32 * tabletScale),
                  height: Math.round(32 * tabletScale),
                  borderRadius: Math.round(12 * tabletScale),
                  marginBottom: Math.round(4 * tabletScale),
                },
              ]}
            >
              <CikkaIcon name="ShoppingBag" size={Math.round(20 * tabletScale)} color="#FFFFFF" />
            </View>
            <Text style={[styles.tileTitle, isTablet && { fontSize: Math.round(10.5 * tabletScale) }]}>
              Cikka Mall
            </Text>
            <Text style={[styles.tileSubtitle, isTablet && { fontSize: Math.round(8 * tabletScale) }]}>
              CATEGORIES
            </Text>
          </Animated.View>

          {/* CIKKA Gradient Wordmark */}
          <Animated.View
            style={[
              styles.wordmarkWrap,
              isTablet && { bottom: Math.round(20 * tabletScale) },
              { opacity: wordmarkOpacity },
            ]}
          >
            <Text style={[styles.wordmarkText, isTablet && { fontSize: Math.round(21 * tabletScale) }]}>
              CIKKA
            </Text>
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
            <Text style={[styles.userName, isTablet && { fontSize: Math.round(30 * tabletScale) }]}>
              {userName},
            </Text>
          </Animated.View>

          {/* Supporting welcome texts (fade out on docking) */}
          <Animated.View style={{ opacity: surroundingTextOpacity, alignItems: 'center' }}>
            <Text style={[styles.welcomeTitle, isTablet && { fontSize: Math.round(19 * tabletScale) }]}>
              Welcome onboard on Cikka,
            </Text>
            <Text style={[styles.welcomeSubtitle, isTablet && { fontSize: Math.round(13 * tabletScale) }]}>
              Most rewarding credit card platform
            </Text>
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
    top: 320 / 2 - BASE_ORBIT_R - 46,
    left: 320 / 2 - 46,
  },
  tileRewards: {
    top: 320 / 2 + BASE_ORBIT_R * 0.5 - 46,
    left: 320 / 2 + BASE_ORBIT_R * 0.86 - 46,
  },
  tileMall: {
    top: 320 / 2 + BASE_ORBIT_R * 0.5 - 46,
    left: 320 / 2 - BASE_ORBIT_R * 0.86 - 46,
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
