import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Extrapolation,
  interpolate,
  Easing as ReanimatedEasing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import { useCart } from '../../context/CartContext';
import { driveNavTo, useNavAnimDriver } from '../../context/NavVisibilityContext';
import { useWishlist } from '../../context/WishlistContext';
import { useResponsive } from '../../hooks/useResponsive';

export interface FloatingBottomNavProps {
  activeTab: number; // 0: Home, 1: Pay, 2: Mall, 3: Rewards
  onTabPress: (index: number) => void;
  onActionSelect: (actionName: string) => void;
  visible?: boolean;
}

export function getFloatingNavMetrics(width: number, height: number, bottomInset: number) {
  const minDim = Math.min(width, height);
  const isTabletDevice = minDim >= 560;
  const isCompactWidth = !isTabletDevice && width < 360;
  const isCompactHeight = height < 760;
  const isFoldableWidth = width >= 500 && !isTabletDevice;
  const dockHeight = isTabletDevice
    ? (height < 840 ? 70 : 82)
    : (isCompactWidth ? 56 : isCompactHeight ? 60 : 68);
  const dockGap = isTabletDevice ? 14 : (isCompactWidth ? 8 : 10);
  const sideMargin = isTabletDevice ? 72 : (isFoldableWidth ? 48 : isCompactWidth ? 20 : 28);
  const totalNavWidth = isTabletDevice
    ? Math.min(width - sideMargin, 580)
    : Math.min(width - sideMargin, 440);
  const navBottomOffset = isCompactHeight
    ? Math.max(bottomInset + 8, Platform.OS === 'android' ? 14 : 12)
    : Math.max(bottomInset + 10, Platform.OS === 'android' ? 32 : 24);

  return {
    isTabletDevice,
    isCompactHeight,
    dockHeight,
    dockGap,
    totalNavWidth,
    navBottomOffset,
    reservedBottomSpace: navBottomOffset + dockHeight,
  };
}

interface GenieItem {
  id: string;
  label: string;
  icon: string;
}

const GENIE_CONFIG: Record<number, GenieItem[]> = {
  0: [],
  1: [
    { id: 'due', label: 'Dues', icon: 'due' },
    { id: 'cards', label: 'Cards', icon: 'cards' },
  ],
  2: [
    { id: 'track-order', label: 'Track Order', icon: 'track-order' },
    { id: 'cart', label: 'Cart', icon: 'cart' },
    { id: 'favourites', label: 'Favourites', icon: 'favourites' },
  ],
  3: [
    { id: 'real-products', label: 'Products', icon: 'real-products' },
    { id: 'coupons', label: 'Coupons', icon: 'coupons' },
  ],
};

// Near-critically damped luxury spring (~0.86 damping ratio): crisp, buttery glide with zero wall bounce
const NAV_HOLD_MS = 230;
export const NAV_PILL_TIMING = { duration: 190, easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1) };
const NAV_PILL_SPRING = { damping: 32, stiffness: 520, mass: 0.6, overshootClamping: true };
const NAV_TAB_RELEASE_SPRING = { damping: 20, stiffness: 420, mass: 0.6 };
const NAV_DRAG_SCALE_SPRING = { damping: 22, stiffness: 360, mass: 0.65 };
const NAV_POPUP_OPEN_SPRING = { damping: 23, stiffness: 360, mass: 0.74 };

const triggerLightHaptic = () => {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

const triggerSelectionHaptic = () => {
  if (Platform.OS === 'web') return;
  Haptics.selectionAsync().catch(() => {});
};

const renderGenieIcon = (iconName: string) => {
  switch (iconName) {
    case 'due':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 3h12" />
          <Path d="M6 8h12" />
          <Path d="M6 13l8.5 8" />
          <Path d="M6 13h3" />
          <Path d="M9 13c6.667 0 6.667-10 0-10" />
        </Svg>
      );
    case 'cards':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="2" y="5" width="20" height="14" rx="2" />
          <Path d="M2 10h20" />
          <Path d="M7 15h2" />
          <Path d="M13 15h4" />
        </Svg>
      );
    case 'card-art':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx="13.5" cy="6.5" r="0.75" fill="rgba(255,255,255,0.85)" />
          <Circle cx="17.5" cy="10.5" r="0.75" fill="rgba(255,255,255,0.85)" />
          <Circle cx="8.5" cy="7.5" r="0.75" fill="rgba(255,255,255,0.85)" />
          <Circle cx="6.5" cy="12.5" r="0.75" fill="rgba(255,255,255,0.85)" />
          <Path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
        </Svg>
      );
    case 'track-order':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M1 3h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" />
          <Circle cx="9" cy="21" r="1" />
          <Circle cx="20" cy="21" r="1" />
          <Path d="M12 10v4M14 12h-4" />
        </Svg>
      );
    case 'cart':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <Line x1="3" y1="6" x2="21" y2="6" />
          <Path d="M16 10a4 4 0 0 1-8 0" />
        </Svg>
      );
    case 'favourites':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </Svg>
      );
    case 'real-products':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <Polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <Line x1="12" y1="22.08" x2="12" y2="12" />
        </Svg>
      );
    case 'coupons':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
          <Line x1="7" y1="7" x2="7.01" y2="7" />
        </Svg>
      );
    default:
      return null;
  }
};

const FRAME_COLOR = '#312E3F';

const renderTabIcon = (index: number, color: string, size = 24, filled = false) => {
  switch (index) {
    case 0:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M19 8V4.5h-2.5v2.4" fill={filled ? color : 'none'} />
          <Path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20V10.5z" fill={filled ? color : 'none'} />
          {filled ? (
            <Path d="M9.5 22V13.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V22" fill="#ffffff" stroke="none" />
          ) : (
            <Path d="M9 21V13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8" />
          )}
        </Svg>
      );
    case 1:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="2" y="5" width="20" height="14" rx="3" fill={filled ? color : 'none'} />
          <Line x1="2" y1="10" x2="22" y2="10" stroke={filled ? '#ffffff' : color} />
          <Circle cx="6.5" cy="14.5" r="1.5" fill={filled ? '#ffffff' : color} stroke="none" />
          <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" stroke={filled ? '#ffffff' : color} strokeDasharray="1 1" />
          <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" stroke={filled ? '#ffffff' : color} />
        </Svg>
      );
    case 2:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
          <Path d="M6 8h12l1.5 12H4.5L6 8z" fill={filled ? color : 'none'} />
          <Circle cx="12" cy="14" r="1.5" fill={filled ? '#ffffff' : color} stroke="none" />
        </Svg>
      );
    case 3:
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
          <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" fill={filled ? color : 'none'} />
          <Rect x="3" y="8" width="18" height="4" rx="1" fill={filled ? color : 'none'} />
          {filled ? (
            <>
              <Line x1="3" y1="12" x2="21" y2="12" stroke="#ffffff" strokeWidth={1.5} />
              <Path d="M12 7.5v14.5" stroke="#ffffff" strokeWidth={1.8} />
            </>
          ) : (
            <Path d="M12 8v13" />
          )}
        </Svg>
      );
  }
};

const computeGenieCapsuleLayout = (
  tabIdx: number,
  navOffsetLeft: number,
  dockWidth: number,
  tabWidth: number
) => {
  const items = GENIE_CONFIG[tabIdx] || [];
  const count = items.length;
  if (count === 0) {
    return { capsuleLeft: navOffsetLeft, capsuleTrackLeft: 0, capsuleWidth: 0, itemWidth: 76, count: 0, items };
  }
  const dividerWidthTotal = Math.max(0, count - 1);
  const chromePadding = 22 + dividerWidthTotal;
  const itemWidth = Math.min(80, Math.floor((dockWidth - chromePadding) / count));
  const capsuleWidth = count * itemWidth + chromePadding;
  const tabCenter = navOffsetLeft + 6 + (tabIdx + 0.5) * tabWidth;
  const halfWidth = capsuleWidth / 2;
  const minLeft = navOffsetLeft;
  const maxLeft = Math.max(minLeft, navOffsetLeft + dockWidth - capsuleWidth);
  const capsuleLeft = Math.max(minLeft, Math.min(maxLeft, tabCenter - halfWidth));
  // Offset relative to tabsTrack's left edge (navOffsetLeft + 6) for local-space UI-thread hit testing
  const capsuleTrackLeft = capsuleLeft - (navOffsetLeft + 6);
  return { capsuleLeft, capsuleTrackLeft, capsuleWidth, itemWidth, count, items };
};

/**
 * Isolated badge subscribers so wishlist / cart updates NEVER re-render FloatingBottomNav!
 */
const GenieCartBadge = React.memo(() => {
  const { cartCount } = useCart();
  if (cartCount <= 0) return null;
  return (
    <View style={styles.genieBadge}>
      <Text style={styles.genieBadgeText}>{cartCount}</Text>
    </View>
  );
});

const GenieWishlistBadge = React.memo(() => {
  const { wishlistCount } = useWishlist();
  if (wishlistCount <= 0) return null;
  return (
    <View style={[styles.genieBadge, { backgroundColor: '#ef4444' }]}>
      <Text style={styles.genieBadgeText}>{wishlistCount}</Text>
    </View>
  );
});

interface GeniePillItemProps {
  item: GenieItem;
  index: number;
  itemWidth: number;
  hoveredGenieIdxSV: SharedValue<number>;
  onPress: () => void;
}

const GeniePillItem = React.memo<GeniePillItemProps>(({
  item,
  index,
  itemWidth,
  hoveredGenieIdxSV,
  onPress,
}) => {
  const hoverBgStyle = useAnimatedStyle(() => {
    const isHovered = hoveredGenieIdxSV.value === index;
    return {
      opacity: withTiming(isHovered ? 1 : 0, {
        duration: 85,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      }),
      transform: [
        {
          scale: withTiming(isHovered ? 1 : 0.92, {
            duration: 95,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          }),
        },
      ],
    };
  });

  const itemLiftStyle = useAnimatedStyle(() => {
    const isHovered = hoveredGenieIdxSV.value === index;
    return {
      transform: [
        {
          scale: withTiming(isHovered ? 1.07 : 1, {
            duration: 95,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          }),
        },
        {
          translateY: withTiming(isHovered ? -2 : 0, {
            duration: 95,
            easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
          }),
        },
      ],
    };
  });

  return (
    <TouchableOpacity
      style={[styles.genieItem, { width: itemWidth }]}
      activeOpacity={0.75}
      onPress={onPress}
    >
      <Reanimated.View style={[styles.genieHoverBg, hoverBgStyle]} pointerEvents="none" />
      <Reanimated.View style={[styles.genieItemInner, itemLiftStyle]} pointerEvents="none">
        <View style={styles.genieIconWrap}>
          {renderGenieIcon(item.icon)}
          {item.id === 'cart' && <GenieCartBadge />}
          {(item.id === 'favourites' || item.id === 'favorites') && <GenieWishlistBadge />}
        </View>
        <Text style={styles.genieItemText} numberOfLines={1}>
          {item.label}
        </Text>
      </Reanimated.View>
    </TouchableOpacity>
  );
});

interface NavTabIconCellProps {
  index: number;
  pillIndexSV: SharedValue<number>;
  tabScale: SharedValue<number>;
  iconSize: number;
}

/**
 * Pure visual tab icon cell — zero PanResponders or duplicate GestureDetectors.
 * Crossfades cleanly on the UI thread as the white pill slides beneath it.
 */
const NavTabIconCell = React.memo<NavTabIconCellProps>(({
  index,
  pillIndexSV,
  tabScale,
  iconSize,
}) => {
  const wrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tabScale.value }],
  }));

  const activeIconStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      pillIndexSV.value,
      [index - 0.48, index - 0.18, index + 0.18, index + 0.48],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const inactiveIconStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      pillIndexSV.value,
      [index - 0.48, index - 0.18, index + 0.18, index + 0.48],
      [1, 0, 0, 1],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  return (
    <Reanimated.View style={[styles.tabBtnWrap, wrapStyle]} pointerEvents="none">
      <View style={styles.tabBtn}>
        <Reanimated.View style={[styles.iconOverlay, inactiveIconStyle]}>
          {renderTabIcon(index, '#a19fb0', iconSize, false)}
        </Reanimated.View>
        <Reanimated.View style={[styles.iconOverlay, activeIconStyle]}>
          {renderTabIcon(index, FRAME_COLOR, iconSize, true)}
        </Reanimated.View>
      </View>
    </Reanimated.View>
  );
});

export const FloatingBottomNav = React.memo<FloatingBottomNavProps>(({
  activeTab,
  onTabPress,
  onActionSelect,
  visible = true,
}) => {
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const quickMenuOpenRef = useRef(false);
  const [genieOpen, setGenieOpen] = useState(false);
  const [genieTab, setGenieTab] = useState<number | null>(null);
  const genieOpenRef = useRef(false);
  const genieTabRef = useRef<number | null>(null);
  const genieAnimTokenRef = useRef(0);
  const genieRafRef = useRef<number | null>(null);

  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchActiveRef = useRef(false);

  // Tab press scale animations on UI thread (0: Home, 1: Pay, 2: Mall, 3: Rewards)
  const tabScale0 = useSharedValue(1);
  const tabScale1 = useSharedValue(1);
  const tabScale2 = useSharedValue(1);
  const tabScale3 = useSharedValue(1);

  // UI-thread Reanimated values for silky 120fps dock, pill, '+' button, and Genie menus
  const plusScaleSV = useSharedValue(1);
  const quickMenuProgressSV = useSharedValue(0);
  const genieProgressSV = useSharedValue(0);
  const hoveredGenieIdxSV = useSharedValue(-1);
  const pillDragSV = useSharedValue(0);

  // Unified track gesture shared state (100% UI thread — zero PanResponder / bridge fight)
  const gestureStartTabSV = useSharedValue(0);
  const gestureStartXSV = useSharedValue(0);
  const gestureStartYSV = useSharedValue(0);
  const gestureModeSV = useSharedValue(0); // 0 = tap/pending, 1 = horizontal scrub, 2 = genie menu
  const touchEndedCleanlySV = useSharedValue(false);
  const lastScrubHapticIdxSV = useSharedValue(-1);
  const lastGenieHapticIdxSV = useSharedValue(-1);
  const activeTabSV = useSharedValue(activeTab);

  // Genie capsule geometry mirrored on UI thread for 120fps local-space hit testing
  const genieTrackLeftSV = useSharedValue(0);
  const genieWidthSV = useSharedValue(0);
  const genieCountSV = useSharedValue(0);

  const navDriver = useNavAnimDriver();
  const fallbackVisibleTabSV = useSharedValue(-1);
  const fallbackMountedMaskSV = useSharedValue(0);
  const visibleTabSV = navDriver ? navDriver.visibleTab : fallbackVisibleTabSV;
  const mountedMaskSV = navDriver ? navDriver.mountedMask : fallbackMountedMaskSV;
  const localNavVisibleSV = useSharedValue(visible ? 1 : 0);
  const navVisibleProgressSV = navDriver ? navDriver.progress : localNavVisibleSV;

  useEffect(() => {
    if (navDriver) {
      driveNavTo(navDriver, visible ? 1 : 0);
      return;
    }
    localNavVisibleSV.value = withTiming(visible ? 1 : 0, {
      duration: 250,
      easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
    });
  }, [visible, navDriver, localNavVisibleSV]);

  const navContainerAnimatedStyle = useAnimatedStyle(() => {
    const p = navVisibleProgressSV.value;
    return {
      opacity: interpolate(p, [0, 0.18], [0, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(p, [0, 1], [96, 0], Extrapolation.CLAMP) },
        { scale: interpolate(p, [0, 1], [0.94, 1], Extrapolation.CLAMP) },
      ],
    };
  });

  const plusWrapAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusScaleSV.value }],
  }));

  const plusIconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(quickMenuProgressSV.value, [0, 1], [0, 45])}deg` },
    ],
  }));

  const quickMenuAnimatedStyle = useAnimatedStyle(() => {
    const p = quickMenuProgressSV.value;
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 0.92, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(p, [0, 1], [12, 0]) },
        { translateX: interpolate(p, [0, 1], [8, 0]) },
        { scale: interpolate(p, [0, 1], [0.88, 1]) },
      ],
    };
  });

  const genieCapsuleAnimatedStyle = useAnimatedStyle(() => {
    const p = genieProgressSV.value;
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 0.92, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(p, [0, 1], [12, 0]) },
        { scale: interpolate(p, [0, 1], [0.88, 1]) },
      ],
    };
  });

  const { width, height, insets } = useResponsive();
  const {
    isTabletDevice,
    dockHeight,
    dockGap,
    totalNavWidth,
    navBottomOffset,
  } = getFloatingNavMetrics(width, height, insets.bottom);
  const navIconSize = isTabletDevice ? (dockHeight < 76 ? 25 : 29) : (dockHeight < 64 ? 22 : 24);
  const plusIconSize = isTabletDevice ? (dockHeight < 76 ? 23 : 26) : (dockHeight < 64 ? 20 : 22);
  const navOffsetLeft = (width - totalNavWidth) / 2;
  const navOffsetRight = navOffsetLeft;

  const dockWidth = totalNavWidth - dockHeight - dockGap;
  const initialTrackWidth = Math.max(dockWidth - 12, 100);
  const [measuredTrackWidth, setMeasuredTrackWidth] = useState(initialTrackWidth);
  const effectiveTrackWidth =
    Math.abs(measuredTrackWidth - initialTrackWidth) > 24 ? initialTrackWidth : measuredTrackWidth;
  const tabWidth = effectiveTrackWidth / 4;

  const targetTabRef = useRef<number>(activeTab);
  const tabWidthSV = useSharedValue(tabWidth);
  const pillIndexSV = useSharedValue(activeTab);
  const uiTargetSV = useSharedValue(activeTab);

  useLayoutEffect(() => {
    tabWidthSV.value = tabWidth;
  }, [tabWidth, tabWidthSV]);

  useEffect(() => {
    setMeasuredTrackWidth(initialTrackWidth);
  }, [initialTrackWidth]);

  // Pure GPU transform-only style (NO width inside this worklet -> zero Android layout pass during slides!)
  const activePillTransformStyle = useAnimatedStyle(() => {
    const drag = pillDragSV.value;
    return {
      transform: [
        { translateX: pillIndexSV.value * tabWidthSV.value },
        { scaleX: 1 + drag * 0.045 },
        { scaleY: 1 - drag * 0.04 },
      ],
    };
  });

  // Sync programmatic / external tab switches (deep link, back button, Home shortcut cards)
  useEffect(() => {
    activeTabSV.value = activeTab;
    targetTabRef.current = activeTab;
    if (uiTargetSV.value === activeTab) return; // already sliding / arrived on UI thread
    uiTargetSV.value = activeTab;
    pillIndexSV.value = withTiming(activeTab, NAV_PILL_TIMING);
  }, [activeTab, activeTabSV, pillIndexSV, uiTargetSV]);

  useEffect(() => {
    return () => {
      if (tabHoldTimerRef.current) clearTimeout(tabHoldTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (genieRafRef.current !== null) cancelAnimationFrame(genieRafRef.current);
    };
  }, []);

  const geometryRef = useRef({ navOffsetLeft, dockWidth, tabWidth });
  useLayoutEffect(() => {
    geometryRef.current = { navOffsetLeft, dockWidth, tabWidth };
  }, [navOffsetLeft, dockWidth, tabWidth]);

  // --- Genie Capsule Open / Close ---
  const closeGenieCapsule = useCallback(() => {
    genieAnimTokenRef.current += 1;
    if (genieRafRef.current !== null) {
      cancelAnimationFrame(genieRafRef.current);
      genieRafRef.current = null;
    }
    hoveredGenieIdxSV.value = -1;
    genieCountSV.value = 0;
    genieOpenRef.current = false;
    setGenieOpen(false);
    genieProgressSV.value = withTiming(0, {
      duration: 120,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [genieProgressSV, hoveredGenieIdxSV, genieCountSV]);

  // --- Quick Action Menu Toggle ---
  const closeQuickMenuInstantly = useCallback(() => {
    quickMenuOpenRef.current = false;
    setQuickMenuOpen(false);
    quickMenuProgressSV.value = withTiming(0, {
      duration: 130,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [quickMenuProgressSV]);

  const toggleQuickMenu = useCallback((forcedState?: boolean) => {
    const nextState = forcedState !== undefined ? forcedState : !quickMenuOpenRef.current;

    if (nextState && genieOpenRef.current) {
      closeGenieCapsule();
    }

    quickMenuOpenRef.current = nextState;
    setQuickMenuOpen(nextState);

    if (nextState) {
      quickMenuProgressSV.value = withSpring(1, NAV_POPUP_OPEN_SPRING);
    } else {
      quickMenuProgressSV.value = withTiming(0, {
        duration: 140,
        easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
      });
    }
  }, [closeGenieCapsule, quickMenuProgressSV]);

  const openGenieCapsule = useCallback((tabIndex: number) => {
    const items = GENIE_CONFIG[tabIndex] || [];
    if (items.length === 0) return;
    if (quickMenuOpenRef.current) toggleQuickMenu(false);

    const { navOffsetLeft: nLeft, dockWidth: dWidth, tabWidth: tWidth } = geometryRef.current;
    const layout = computeGenieCapsuleLayout(tabIndex, nLeft, dWidth, tWidth);
    genieTrackLeftSV.value = layout.capsuleTrackLeft;
    genieWidthSV.value = layout.capsuleWidth;
    genieCountSV.value = layout.count;

    if (genieOpenRef.current && genieTabRef.current === tabIndex) return;

    const token = ++genieAnimTokenRef.current;
    if (genieRafRef.current !== null) {
      cancelAnimationFrame(genieRafRef.current);
      genieRafRef.current = null;
    }

    const switchingTabs = genieTabRef.current !== tabIndex;
    genieTabRef.current = tabIndex;
    genieOpenRef.current = true;
    hoveredGenieIdxSV.value = -1;

    if (switchingTabs) {
      genieProgressSV.value = 0;
      setGenieTab(tabIndex);
      setGenieOpen(true);
      genieRafRef.current = requestAnimationFrame(() => {
        genieRafRef.current = null;
        if (genieAnimTokenRef.current === token && genieOpenRef.current) {
          genieProgressSV.value = withSpring(1, NAV_POPUP_OPEN_SPRING);
        }
      });
    } else {
      setGenieOpen(true);
      genieProgressSV.value = withSpring(1, NAV_POPUP_OPEN_SPRING);
    }
  }, [genieProgressSV, hoveredGenieIdxSV, toggleQuickMenu, genieTrackLeftSV, genieWidthSV, genieCountSV]);

  const cancelTabHoldTimer = useCallback(() => {
    if (tabHoldTimerRef.current) {
      clearTimeout(tabHoldTimerRef.current);
      tabHoldTimerRef.current = null;
    }
  }, []);

  const dismissAll = useCallback(() => {
    touchActiveRef.current = false;
    cancelTabHoldTimer();
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (quickMenuOpenRef.current) toggleQuickMenu(false);
    if (genieOpenRef.current) closeGenieCapsule();
  }, [cancelTabHoldTimer, closeGenieCapsule, toggleQuickMenu]);

  // --- JS bridges invoked cleanly from UI-thread worklets ---
  const onTrackTouchBeginJS = useCallback((startTab: number) => {
    touchActiveRef.current = true;
    cancelTabHoldTimer();
    if (quickMenuOpenRef.current) closeQuickMenuInstantly();
    if (genieOpenRef.current && genieTabRef.current !== startTab) {
      closeGenieCapsule();
    }
    const items = GENIE_CONFIG[startTab] || [];
    if (items.length > 0) {
      tabHoldTimerRef.current = setTimeout(() => {
        tabHoldTimerRef.current = null;
        if (!touchActiveRef.current || gestureModeSV.value !== 0) return;
        gestureModeSV.value = 2;
        triggerLightHaptic();
        openGenieCapsule(startTab);
      }, NAV_HOLD_MS);
    }
  }, [cancelTabHoldTimer, closeQuickMenuInstantly, closeGenieCapsule, openGenieCapsule, gestureModeSV]);

  const onSwipeUpGenieJS = useCallback((startTab: number) => {
    cancelTabHoldTimer();
    triggerLightHaptic();
    openGenieCapsule(startTab);
  }, [cancelTabHoldTimer, openGenieCapsule]);

  const onCommitTabJS = useCallback((targetIdx: number) => {
    // A newer tap already moved the pill elsewhere: this commit is stale (queued while tapping fast).
    // Applying it would yank the pill/page back to the old tab before the latest one lands.
    if (uiTargetSV.value !== targetIdx) return;
    touchActiveRef.current = false;
    cancelTabHoldTimer();
    if (genieOpenRef.current) closeGenieCapsule();
    if (quickMenuOpenRef.current) closeQuickMenuInstantly();
    targetTabRef.current = targetIdx;
    onTabPress(targetIdx);
  }, [cancelTabHoldTimer, closeGenieCapsule, closeQuickMenuInstantly, onTabPress, uiTargetSV]);

  const onCommitGenieItemJS = useCallback((tabIdx: number, itemIdx: number) => {
    touchActiveRef.current = false;
    cancelTabHoldTimer();
    if (quickMenuOpenRef.current) closeQuickMenuInstantly();
    closeGenieCapsule();
    const items = GENIE_CONFIG[tabIdx] || [];
    const item = items[itemIdx];
    if (item) {
      triggerLightHaptic();
      targetTabRef.current = tabIdx;
      onTabPress(tabIdx);
      onActionSelect(item.id);
    }
  }, [cancelTabHoldTimer, closeQuickMenuInstantly, closeGenieCapsule, onTabPress, onActionSelect]);

  const onDismissGenieJS = useCallback(() => {
    touchActiveRef.current = false;
    cancelTabHoldTimer();
    closeGenieCapsule();
  }, [cancelTabHoldTimer, closeGenieCapsule]);

  // --- Single Unified 120fps UI-Thread Gesture for Tap, Scrub & Hold-to-Genie ---
  const trackGesture = useMemo(() => {
    const pressScale = (idx: number, down: boolean) => {
      'worklet';
      const apply = (sv: SharedValue<number>) => {
        sv.value = down
          ? withTiming(0.92, { duration: 60, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) })
          : withSpring(1, NAV_TAB_RELEASE_SPRING);
      };
      if (idx === 0) apply(tabScale0);
      else if (idx === 1) apply(tabScale1);
      else if (idx === 2) apply(tabScale2);
      else if (idx === 3) apply(tabScale3);
    };

    const releaseAllTabScales = () => {
      'worklet';
      tabScale0.value = withSpring(1, NAV_TAB_RELEASE_SPRING);
      tabScale1.value = withSpring(1, NAV_TAB_RELEASE_SPRING);
      tabScale2.value = withSpring(1, NAV_TAB_RELEASE_SPRING);
      tabScale3.value = withSpring(1, NAV_TAB_RELEASE_SPRING);
    };

    const hitTestGenieWorklet = (localX: number, dy: number): number => {
      'worklet';
      const count = genieCountSV.value;
      if (count <= 0) return -1;
      if (dy > -12 || dy < -240) return -1;
      const left = genieTrackLeftSV.value;
      const w = genieWidthSV.value;
      if (w <= 0) return -1;
      const marginX = 36;
      if (localX < left - marginX || localX > left + w + marginX) return -1;
      const segW = w / count;
      const relX = Math.max(0, Math.min(w - 0.001, localX - left));
      return Math.max(0, Math.min(count - 1, Math.floor(relX / segW)));
    };

    return Gesture.Pan()
      .minDistance(4)
      .shouldCancelWhenOutside(false)
      .onBegin((e) => {
        const tW = Math.max(1, tabWidthSV.value);
        const startTab = Math.max(0, Math.min(3, Math.floor(e.x / tW)));
        gestureStartTabSV.value = startTab;
        gestureStartXSV.value = e.x;
        gestureStartYSV.value = e.y;
        gestureModeSV.value = 0;
        touchEndedCleanlySV.value = false;
        lastScrubHapticIdxSV.value = startTab;
        lastGenieHapticIdxSV.value = -1;
        hoveredGenieIdxSV.value = -1;

        pressScale(startTab, true);
        runOnJS(onTrackTouchBeginJS)(startTab);
      })
      .onTouchesUp(() => {
        touchEndedCleanlySV.value = true;
      })
      .onTouchesCancelled(() => {
        touchEndedCleanlySV.value = false;
      })
      .onUpdate((e) => {
        // Local-space deltas (immune to PhoneViewportScaler scale & Android insets)
        const dx = e.x - gestureStartXSV.value;
        const dy = e.y - gestureStartYSV.value;
        const startTab = gestureStartTabSV.value;
        const mode = gestureModeSV.value;

        if (mode === 0) {
          // Decide between horizontal tab scrub and upward genie drag
          if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.15 && genieProgressSV.value < 0.05) {
            gestureModeSV.value = 1;
            pillDragSV.value = withSpring(1, NAV_DRAG_SCALE_SPRING);
            releaseAllTabScales();
            runOnJS(cancelTabHoldTimer)();
          } else if (dy < -14 && startTab > 0) {
            gestureModeSV.value = 2;
            runOnJS(onSwipeUpGenieJS)(startTab);
          }
        }

        if (gestureModeSV.value === 1) {
          const tW = Math.max(1, tabWidthSV.value);
          const clampedIdx = Math.max(0, Math.min(3, startTab + dx / tW));
          pillIndexSV.value = clampedIdx;
          uiTargetSV.value = -1;

          const nearest = Math.round(clampedIdx);
          if (nearest !== lastScrubHapticIdxSV.value) {
            lastScrubHapticIdxSV.value = nearest;
            runOnJS(triggerSelectionHaptic)();
          }
        } else if (gestureModeSV.value === 2) {
          const hitIdx = hitTestGenieWorklet(e.x, dy);
          hoveredGenieIdxSV.value = hitIdx;
          if (hitIdx !== lastGenieHapticIdxSV.value) {
            lastGenieHapticIdxSV.value = hitIdx;
            if (hitIdx !== -1) {
              runOnJS(triggerSelectionHaptic)();
            }
          }
        }
      })
      .onFinalize((e, success) => {
        const mode = gestureModeSV.value;
        const startTab = gestureStartTabSV.value;
        const endedCleanly = touchEndedCleanlySV.value || success;
        const dx = e.x - gestureStartXSV.value;
        const dy = e.y - gestureStartYSV.value;

        releaseAllTabScales();
        pillDragSV.value = withSpring(0, NAV_DRAG_SCALE_SPRING);
        gestureModeSV.value = 0;

        // CASE 1: Genie submenu was active for this gesture (via hold or upward swipe)
        if (mode === 2) {
          const hitIdx = hoveredGenieIdxSV.value !== -1
            ? hoveredGenieIdxSV.value
            : hitTestGenieWorklet(e.x, dy);
          hoveredGenieIdxSV.value = -1;

          if (endedCleanly && hitIdx >= 0) {
            genieProgressSV.value = withTiming(0, { duration: 110, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) });
            uiTargetSV.value = startTab;
            pillIndexSV.value = withTiming(startTab, NAV_PILL_TIMING);
            if ((mountedMaskSV.value >> startTab) & 1) {
              visibleTabSV.value = startTab;
            }
            runOnJS(onCommitGenieItemJS)(startTab, hitIdx);
          } else {
            // Released without picking a submenu item -> always dismiss cleanly
            genieProgressSV.value = withTiming(0, { duration: 120, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) });
            runOnJS(onDismissGenieJS)();
          }
          return;
        }

        // Cancelled by OS -> snap pill cleanly back to active tab
        if (!endedCleanly) {
          const fallback = activeTabSV.value;
          uiTargetSV.value = fallback;
          pillIndexSV.value = withSpring(fallback, NAV_PILL_SPRING);
          runOnJS(onDismissGenieJS)();
          return;
        }

        // CASE 2: Horizontal scrub across tabs -> project slightly with velocity & glide into target tab
        if (mode === 1) {
          const tW = Math.max(1, tabWidthSV.value);
          const velTabs = Math.max(-7, Math.min(7, (e.velocityX || 0) / tW));
          const projected = pillIndexSV.value + Math.max(-0.42, Math.min(0.42, velTabs * 0.055));
          const targetIdx = Math.max(0, Math.min(3, Math.round(projected)));
          const isMounted = Boolean((mountedMaskSV.value >> targetIdx) & 1);
          uiTargetSV.value = targetIdx;
          if (isMounted) {
            visibleTabSV.value = targetIdx;
          }
          if (Math.abs(pillIndexSV.value - targetIdx) < 0.01) {
            pillIndexSV.value = targetIdx;
            runOnJS(onCommitTabJS)(targetIdx);
          } else {
            pillIndexSV.value = withSpring(
              targetIdx,
              {
                ...NAV_PILL_SPRING,
                velocity: velTabs,
              },
              (finished) => {
                if (finished) {
                  runOnJS(onCommitTabJS)(targetIdx);
                }
              }
            );
          }
          return;
        }

        // CASE 3: Quick tap (0ms UI-thread pill slide + instant layer reveal, React syncs after glide!)
        const tW = Math.max(1, tabWidthSV.value);
        const isValidTap = Math.abs(dx) < Math.max(tW * 0.9, 60) && Math.abs(dy) < 48;
        if (isValidTap) {
          const isMounted = Boolean((mountedMaskSV.value >> startTab) & 1);
          uiTargetSV.value = startTab;
          if (isMounted) {
            visibleTabSV.value = startTab;
          }
          if (Math.abs(pillIndexSV.value - startTab) < 0.005) {
            pillIndexSV.value = startTab;
            runOnJS(onCommitTabJS)(startTab);
          } else {
            pillIndexSV.value = withTiming(startTab, NAV_PILL_TIMING, (finished) => {
              if (finished) {
                runOnJS(onCommitTabJS)(startTab);
              }
            });
          }
        } else {
          const fallback = activeTabSV.value;
          uiTargetSV.value = fallback;
          pillIndexSV.value = withTiming(fallback, NAV_PILL_TIMING);
          runOnJS(cancelTabHoldTimer)();
        }
      });
  }, [
    tabScale0,
    tabScale1,
    tabScale2,
    tabScale3,
    tabWidthSV,
    pillIndexSV,
    pillDragSV,
    uiTargetSV,
    visibleTabSV,
    mountedMaskSV,
    activeTabSV,
    genieProgressSV,
    hoveredGenieIdxSV,
    genieTrackLeftSV,
    genieWidthSV,
    genieCountSV,
    gestureStartTabSV,
    gestureStartXSV,
    gestureStartYSV,
    gestureModeSV,
    touchEndedCleanlySV,
    lastScrubHapticIdxSV,
    lastGenieHapticIdxSV,
    onTrackTouchBeginJS,
    cancelTabHoldTimer,
    onSwipeUpGenieJS,
    onCommitTabJS,
    onCommitGenieItemJS,
    onDismissGenieJS,
  ]);

  // --- Plus Button Press-In / Press-Out ---
  const handlePlusPressIn = useCallback(() => {
    triggerLightHaptic();
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    plusScaleSV.value = withTiming(0.92, {
      duration: 60,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });

    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      triggerLightHaptic();
      toggleQuickMenu(true);
    }, NAV_HOLD_MS);
  }, [plusScaleSV, toggleQuickMenu]);

  const handlePlusPressOut = useCallback(() => {
    plusScaleSV.value = withSpring(1, NAV_TAB_RELEASE_SPRING);

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      toggleQuickMenu();
    }
  }, [plusScaleSV, toggleQuickMenu]);

  const activeGenieLayout =
    genieTab !== null
      ? computeGenieCapsuleLayout(genieTab, navOffsetLeft, dockWidth, tabWidth)
      : null;

  return (
    <>
      {/* ─── INVISIBLE DISMISS BACKDROP ─── */}
      {(quickMenuOpen || genieOpen) && (
        <TouchableWithoutFeedback onPress={dismissAll}>
          <View style={[StyleSheet.absoluteFillObject, { zIndex: 140 }]} pointerEvents="auto" />
        </TouchableWithoutFeedback>
      )}

      {/* ─── GENIE LONG-PRESS CAPSULE MENU (120fps GPU-textured, closes cleanly on release) ─── */}
      {genieTab !== null && activeGenieLayout && activeGenieLayout.count > 0 && (
        <Reanimated.View
          collapsable={false}
          renderToHardwareTextureAndroid
          style={[
            styles.genieCapsule,
            {
              left: activeGenieLayout.capsuleLeft,
              width: activeGenieLayout.capsuleWidth,
              bottom: navBottomOffset + dockHeight + 10,
            },
            genieCapsuleAnimatedStyle,
          ]}
          pointerEvents={genieOpen ? 'auto' : 'none'}
        >
          {activeGenieLayout.items.map((item, idx, arr) => (
            <React.Fragment key={item.id}>
              <GeniePillItem
                item={item}
                index={idx}
                itemWidth={activeGenieLayout.itemWidth}
                hoveredGenieIdxSV={hoveredGenieIdxSV}
                onPress={() => {
                  const targetTab = genieTab ?? 2;
                  uiTargetSV.value = targetTab;
                  pillIndexSV.value = withTiming(targetTab, NAV_PILL_TIMING);
                  if ((mountedMaskSV.value >> targetTab) & 1) {
                    visibleTabSV.value = targetTab;
                  }
                  onCommitGenieItemJS(targetTab, idx);
                }}
              />
              {idx < arr.length - 1 && <View style={styles.genieDivider} />}
            </React.Fragment>
          ))}
        </Reanimated.View>
      )}

      {/* ─── QUICK ACTION MENU CAPSULE ('+' Quick Actions) ─── */}
      <Reanimated.View
        collapsable={false}
        renderToHardwareTextureAndroid
        style={[
          styles.quickMenu,
          {
            right: navOffsetRight,
            bottom: navBottomOffset + dockHeight + 10,
          },
          quickMenuAnimatedStyle,
        ]}
        pointerEvents={quickMenuOpen ? 'auto' : 'none'}
      >
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          delayPressIn={0}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
          onPress={() => {
            triggerLightHaptic();
            closeQuickMenuInstantly();
            onActionSelect('Support');
          }}
        >
          <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3" />
          </Svg>
          <Text style={styles.menuItemText}>Support</Text>
        </TouchableOpacity>

        <View style={styles.menuDivider} />

        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.7}
          delayPressIn={0}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}
          onPress={() => {
            triggerLightHaptic();
            closeQuickMenuInstantly();
            onActionSelect('Help Center');
          }}
        >
          <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx="12" cy="12" r="10" />
            <Path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <Line x1="12" y1="17" x2="12.01" y2="17" />
          </Svg>
          <Text style={styles.menuItemText}>Help Center</Text>
        </TouchableOpacity>
      </Reanimated.View>

      {/* ─── FLOATING NAVIGATION BAR CONTAINER ─── */}
      <Reanimated.View
        style={[
          styles.navContainer,
          { bottom: navBottomOffset },
          navContainerAnimatedStyle,
        ]}
        pointerEvents={visible ? 'box-none' : 'none'}
      >
        <View style={[styles.navInnerRow, { width: totalNavWidth, gap: dockGap }]}>
          <View
            style={[
              styles.dockPill,
              (isTabletDevice || dockHeight !== 68) && { height: dockHeight, borderRadius: dockHeight / 2 },
            ]}
          >
            <GestureDetector gesture={trackGesture}>
              <View
                style={styles.tabsTrack}
                onLayout={(e) => {
                  const w = e.nativeEvent.layout.width;
                  if (w > 0 && Math.abs(w - effectiveTrackWidth) > 1.5) {
                    setMeasuredTrackWidth(w);
                    tabWidthSV.value = w / 4;
                  }
                }}
              >
                <Reanimated.View
                  collapsable={false}
                  renderToHardwareTextureAndroid
                  style={[
                    styles.activePill,
                    { width: tabWidth },
                    (isTabletDevice || dockHeight !== 68) && { borderRadius: dockHeight / 2 - 5 },
                    activePillTransformStyle,
                  ]}
                  pointerEvents="none"
                />

                <NavTabIconCell index={0} pillIndexSV={pillIndexSV} tabScale={tabScale0} iconSize={navIconSize} />
                <NavTabIconCell index={1} pillIndexSV={pillIndexSV} tabScale={tabScale1} iconSize={navIconSize} />
                <NavTabIconCell index={2} pillIndexSV={pillIndexSV} tabScale={tabScale2} iconSize={navIconSize} />
                <NavTabIconCell index={3} pillIndexSV={pillIndexSV} tabScale={tabScale3} iconSize={navIconSize} />
              </View>
            </GestureDetector>
          </View>

          <Reanimated.View style={plusWrapAnimatedStyle}>
            <TouchableOpacity
              style={[
                styles.circleActionBtn,
                (isTabletDevice || dockHeight !== 68) && {
                  width: dockHeight,
                  height: dockHeight,
                  borderRadius: dockHeight / 2,
                },
              ]}
              onPressIn={handlePlusPressIn}
              onPressOut={handlePlusPressOut}
              activeOpacity={1}
              accessibilityLabel="Quick Actions"
            >
              <Reanimated.View style={plusIconAnimatedStyle}>
                <Svg width={plusIconSize} height={plusIconSize} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="12" y1="5" x2="12" y2="19" />
                  <Line x1="5" y1="12" x2="19" y2="12" />
                </Svg>
              </Reanimated.View>
            </TouchableOpacity>
          </Reanimated.View>
        </View>
      </Reanimated.View>
    </>
  );
});

const styles = StyleSheet.create({
  navContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 150,
    ...Platform.select({
      web: {
        willChange: 'transform, opacity',
        userSelect: 'none',
      } as any,
    }),
  },
  navInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  /* Floating Luxury Nav Bar — Crisp 68px Obsidian Capsule Pill */
  dockPill: {
    flex: 1,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#312E3F',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    position: 'relative',
    shadowColor: '#0E0B18',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 6,
  },
  tabsTrack: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    position: 'relative',
    alignItems: 'center',
    ...Platform.select({
      web: {
        cursor: 'pointer',
        userSelect: 'none',
        touchAction: 'none',
      } as any,
    }),
  },
  /* Active Indicator Pill — Solid White Highlight */
  activePill: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 0,
    borderRadius: 29,
    backgroundColor: '#ffffff',
    zIndex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 2,
  },
  tabBtnWrap: {
    flex: 1,
    height: '100%',
    zIndex: 2,
  },
  tabBtn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    position: 'relative',
  },
  iconOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* Circular '+' Action Button — Crisp 68px Circle */
  circleActionBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#312E3F',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0E0B18',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 6,
  },
  /* Quick Action Menu Capsule */
  quickMenu: {
    position: 'absolute',
    width: 204,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#312E3F',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 10,
    zIndex: 170,
    shadowColor: '#0E0B18',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
    ...Platform.select({
      web: {
        willChange: 'transform, opacity',
        userSelect: 'none',
      } as any,
    }),
  },
  menuItem: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 48,
    borderRadius: 22,
  },
  menuItemText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: -0.1,
    includeFontPadding: false,
  },
  menuDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  /* Genie Long-Press Capsule Menu */
  genieCapsule: {
    position: 'absolute',
    height: 62,
    borderRadius: 31,
    backgroundColor: '#312E3F',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    zIndex: 165,
    shadowColor: '#0E0B18',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
    ...Platform.select({
      web: {
        willChange: 'transform, opacity',
        userSelect: 'none',
      } as any,
    }),
  },
  genieItem: {
    height: 48,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  genieHoverBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  genieItemInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  genieIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  genieItemText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: 'rgba(255, 255, 255, 0.9)',
    letterSpacing: -0.15,
    includeFontPadding: false,
  },
  genieDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  genieBadge: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#181524',
  },
  genieBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
});
