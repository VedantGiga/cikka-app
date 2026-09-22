import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import Svg, { Path, Rect, Line, Circle } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface FloatingBottomNavProps {
  activeTab: number; // 0: Home, 1: Pay, 2: Mall, 3: Rewards
  onTabPress: (index: number) => void;
  onActionSelect: (actionName: string) => void;
}

export const FloatingBottomNav: React.FC<FloatingBottomNavProps> = ({
  activeTab,
  onTabPress,
  onActionSelect,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  // Animation refs
  const menuScale = useRef(new Animated.Value(0.08)).current;
  const menuOpacity = useRef(new Animated.Value(0)).current;
  const plusRotation = useRef(new Animated.Value(0)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  // Dock geometry:
  // Margin horizontal: 14 on left, 14 on right. Gap between dock and circle: 10. Circle diameter: 58.
  // Dock width = SCREEN_WIDTH - 28 - 58 - 10 = SCREEN_WIDTH - 96
  const dockWidth = SCREEN_WIDTH - 96;
  const tabWidth = (dockWidth - 12) / 4;
  const pillTranslateX = useRef(new Animated.Value(activeTab * tabWidth)).current;

  React.useEffect(() => {
    Animated.spring(pillTranslateX, {
      toValue: activeTab * tabWidth,
      friction: 8,
      tension: 70,
      useNativeDriver: true,
    }).start();
  }, [activeTab, tabWidth]);

  const handleTabClick = (index: number) => {
    if (menuOpen) toggleMenu(false);
    onTabPress(index);
  };

  const toggleMenu = (forced?: boolean) => {
    const nextState = forced !== undefined ? forced : !menuOpen;
    setMenuOpen(nextState);

    Animated.parallel([
      Animated.spring(menuScale, {
        toValue: nextState ? 1 : 0.08,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(menuOpacity, {
        toValue: nextState ? 1 : 0,
        duration: nextState ? 240 : 180,
        useNativeDriver: true,
      }),
      Animated.spring(plusRotation, {
        toValue: nextState ? 1 : 0,
        friction: 7,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacity, {
        toValue: nextState ? 1 : 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const plusRotate = plusRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '135deg'],
  });

  return (
    <>
      {/* Backdrop overlay for dismissing menu on outside click */}
      {menuOpen && (
        <TouchableWithoutFeedback onPress={() => toggleMenu(false)}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>
      )}

      {/* QUICK ACTION MENU CAPSULE (#quick-action-menu from reference HTML) */}
      <Animated.View
        style={[
          styles.quickMenu,
          {
            opacity: menuOpacity,
            transform: [
              { scale: menuScale },
              {
                translateY: menuScale.interpolate({
                  inputRange: [0.08, 1],
                  outputRange: [22, 0],
                }),
              },
            ],
          },
        ]}
        pointerEvents={menuOpen ? 'auto' : 'none'}
      >
        {/* Item 1: Support */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => {
            toggleMenu(false);
            onActionSelect('Support');
          }}
        >
          <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M18 10a6 6 0 0 0-12 0v8h3v-6H7v-2a5 5 0 0 1 10 0v2h-2v6h3v-8z" />
            <Path d="M9 18h6" />
          </Svg>
          <Text style={styles.menuItemText}>Support</Text>
        </TouchableOpacity>

        {/* Subtle vertical divider */}
        <View style={styles.menuDivider} />

        {/* Item 2: Help Center */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          onPress={() => {
            toggleMenu(false);
            onActionSelect('Help Center');
          }}
        >
          <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx="12" cy="12" r="10" />
            <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <Line x1="12" y1="17" x2="12.01" y2="17" />
          </Svg>
          <Text style={styles.menuItemText}>Help Center</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* FLOATING NAVIGATION BAR CONTAINER */}
      <View style={styles.navContainer} pointerEvents="box-none">
        {/* Dock Pill */}
        <View style={styles.dockPill}>
          {/* Smooth Sliding Active Indicator Pill */}
          <Animated.View
            style={[
              styles.activePill,
              {
                width: tabWidth,
                transform: [{ translateX: pillTranslateX }],
              },
            ]}
          />

          {/* Tab 0: Home */}
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => handleTabClick(0)}
            activeOpacity={0.75}
            accessibilityLabel="Home"
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={activeTab === 0 ? '#ffffff' : '#a19fb0'} strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20V10.5z" />
              <Path d="M9 21V13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8" />
              <Path d="M19 8V4.5h-2.5v2.4" />
            </Svg>
          </TouchableOpacity>

          {/* Tab 1: Cikka Pay */}
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => handleTabClick(1)}
            activeOpacity={0.75}
            accessibilityLabel="Cikka Pay"
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={activeTab === 1 ? '#ffffff' : '#a19fb0'} strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="2" y="5" width="20" height="14" rx="3" />
              <Line x1="2" y1="10" x2="22" y2="10" />
              <Circle cx="6.5" cy="14.5" r="1.5" fill={activeTab === 1 ? '#ffffff' : '#a19fb0'} />
              <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" strokeDasharray="1 1" />
              <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" />
            </Svg>
          </TouchableOpacity>

          {/* Tab 2: Cikka Mall */}
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => handleTabClick(2)}
            activeOpacity={0.75}
            accessibilityLabel="Cikka Mall"
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={activeTab === 2 ? '#ffffff' : '#a19fb0'} strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M6 8h12l1.5 12H4.5L6 8z" />
              <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
              <Circle cx="12" cy="14" r="1.5" fill={activeTab === 2 ? '#ffffff' : '#a19fb0'} />
            </Svg>
          </TouchableOpacity>

          {/* Tab 3: Reward Store */}
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => handleTabClick(3)}
            activeOpacity={0.75}
            accessibilityLabel="Reward Store"
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={activeTab === 3 ? '#ffffff' : '#a19fb0'} strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="3" y="8" width="18" height="4" rx="1" />
              <Path d="M12 8v13" />
              <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
              <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
            </Svg>
          </TouchableOpacity>
        </View>

        {/* Circular '+' Quick Action Button */}
        <TouchableOpacity
          style={styles.circleActionBtn}
          onPress={() => toggleMenu()}
          activeOpacity={0.8}
          accessibilityLabel="Quick Actions"
        >
          <Animated.View style={{ transform: [{ rotate: plusRotate }] }}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="12" y1="5" x2="12" y2="19" />
              <Line x1="5" y1="12" x2="19" y2="12" />
            </Svg>
          </Animated.View>
        </TouchableOpacity>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    zIndex: 140,
  },
  navContainer: {
    position: 'absolute',
    bottom: 24,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 150,
  },
  /* Floating Luxury Nav Bar — Greyish Black #363346 */
  dockPill: {
    flex: 1,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#363346',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 32,
    elevation: 8,
  },
  activePill: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 6,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    zIndex: 1,
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  circleActionBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#363346',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 32,
    elevation: 8,
  },
  /* Quick Action Menu Card (#quick-action-menu from reference HTML) */
  quickMenu: {
    position: 'absolute',
    bottom: 98,
    right: 14,
    width: 184,
    height: 60,
    borderRadius: 22,
    backgroundColor: 'rgba(18, 17, 25, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.13)',
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    zIndex: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.6,
    shadowRadius: 28,
    elevation: 16,
  },
  menuItem: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  menuItemText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.75)',
  },
  menuDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
});
