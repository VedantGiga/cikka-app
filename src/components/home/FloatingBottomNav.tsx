import React, { useCallback, useEffect, useRef, useState } from 'react';
import { driveNavTo, useNavAnimDriver } from '../../context/NavVisibilityContext';
import {
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Vibration,
  View,
} from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  Easing as ReanimatedEasing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useCart } from '../../context/CartContext';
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
  const isCompactHeight = height < 760;
  const isFoldableWidth = width >= 500 && !isTabletDevice;
  const dockHeight = isTabletDevice ? (height < 840 ? 70 : 82) : (isCompactHeight ? 60 : 68);
  const dockGap = isTabletDevice ? 14 : 10;
  const totalNavWidth = isTabletDevice
    ? Math.min(width - 72, 580)
    : isFoldableWidth
      ? Math.min(width - 48, 440)
      : Math.min(width - 28, 440);
  const navBottomOffset = isCompactHeight
    ? Math.max(bottomInset + 8, Platform.OS === 'android' ? 18 : 14)
    : Math.max(bottomInset + 10, Platform.OS === 'android' ? 36 : 26);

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

const renderTabIcon = (index: number, color: string, size = 24) => {
  switch (index) {
    case 0:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20V10.5z" />
          <Path d="M9 21V13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8" />
          <Path d="M19 8V4.5h-2.5v2.4" />
        </Svg>
      );
    case 1:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="2" y="5" width="20" height="14" rx="3" />
          <Line x1="2" y1="10" x2="22" y2="10" />
          <Circle cx="6.5" cy="14.5" r="1.5" fill={color} />
          <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" strokeDasharray="1 1" />
          <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" />
        </Svg>
      );
    case 2:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M6 8h12l1.5 12H4.5L6 8z" />
          <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
          <Circle cx="12" cy="14" r="1.5" fill={color} />
        </Svg>
      );
    case 3:
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="3" y="8" width="18" height="4" rx="1" />
          <Path d="M12 8v13" />
          <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
          <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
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
    return { capsuleLeft: navOffsetLeft, capsuleWidth: 0, itemWidth: 76, count: 0, items };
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
  return { capsuleLeft, capsuleWidth, itemWidth, count, items };
};

interface GeniePillItemProps {
  item: GenieItem;
  index: number;
  itemWidth: number;
  hoveredGenieIdxSV: SharedValue<number>;
  cartCount: number;
  wishlistCount: number;
  onPress: () => void;
}

const GeniePillItem = React.memo<GeniePillItemProps>(({
  item,
  index,
  itemWidth,
  hoveredGenieIdxSV,
  cartCount,
  wishlistCount,
  onPress,
}) => {
  const hoverBgStyle = useAnimatedStyle(() => {
    const isHovered = hoveredGenieIdxSV.value === index;
    return {
      opacity: withTiming(isHovered ? 1 : 0, { duration: 95 }),
      transform: [{ scale: withTiming(isHovered ? 1 : 0.9, { duration: 110 }) }],
    };
  });

  const itemLiftStyle = useAnimatedStyle(() => {
    const isHovered = hoveredGenieIdxSV.value === index;
    return {
      transform: [
        { scale: withTiming(isHovered ? 1.06 : 1, { duration: 105 }) },
        { translateY: withTiming(isHovered ? -1.5 : 0, { duration: 105 }) },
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
          {item.id === 'cart' && cartCount > 0 && (
            <View style={styles.genieBadge}>
              <Text style={styles.genieBadgeText}>{cartCount}</Text>
            </View>
          )}
          {(item.id === 'favourites' || item.id === 'favorites') && wishlistCount > 0 && (
            <View style={[styles.genieBadge, { backgroundColor: '#ef4444' }]}>
              <Text style={styles.genieBadgeText}>{wishlistCount}</Text>
            </View>
          )}
        </View>
        <Text style={styles.genieItemText} numberOfLines={1}>
          {item.label}
        </Text>
      </Reanimated.View>
    </TouchableOpacity>
  );
});

interface NavTabButtonProps {
  index: number;
  pillIndexSV: SharedValue<number>;
  tabScale: SharedValue<number>;
  panHandlers: any;
  iconSize?: number;
  /** Where the pill currently is / is sliding to (-1 = mid-scrub). Lets JS skip restarting a slide the UI thread already began. */
  uiTargetSV: SharedValue<number>;
  /** >0 while the long-press capsule is open (taps there are handled by JS only). */
  genieProgressSV: SharedValue<number>;
  /** Page layer on screen; a quick tap swaps it on the UI thread (see NavAnimDriver). */
  visibleTabSV: SharedValue<number>;
  mountedMaskSV: SharedValue<number>;
}

// Must match the JS tab hold timer (230ms) and tap movement threshold (10px).
const NAV_HOLD_MS = 230;
const NAV_TAP_SLOP = 10;
export const NAV_PILL_TIMING = { duration: 220, easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1) };

const NavTabButton = React.memo<NavTabButtonProps>(({
  index,
  pillIndexSV,
  tabScale,
  panHandlers,
  iconSize = 24,
  uiTargetSV,
  genieProgressSV,
  visibleTabSV,
  mountedMaskSV,
}) => {
  // PERF: instant feedback on the UI thread. A Manual gesture that never activates, so it can't
  // steal the touch from the existing PanResponder (hold menu, scrub, taps all unchanged) — it
  // only starts the press-scale and pill slide immediately, even while JS is busy rendering a page.
  const touchStartX = useSharedValue(0);
  const touchStartY = useSharedValue(0);
  const touchStartT = useSharedValue(0);
  const touchMoved = useSharedValue(false);
  const instantTap = React.useMemo(
    () =>
      Gesture.Manual()
        .onTouchesDown((e) => {
          const t = e.allTouches[0];
          if (!t) return;
          touchStartX.value = t.absoluteX;
          touchStartY.value = t.absoluteY;
          touchStartT.value = Date.now();
          touchMoved.value = false;
          tabScale.value = withTiming(0.95, { duration: 75 });
        })
        .onTouchesMove((e) => {
          const t = e.allTouches[0];
          if (!t) return;
          if (
            Math.abs(t.absoluteX - touchStartX.value) > NAV_TAP_SLOP ||
            Math.abs(t.absoluteY - touchStartY.value) > NAV_TAP_SLOP
          ) {
            touchMoved.value = true;
          }
        })
        .onTouchesUp((_e, manager) => {
          tabScale.value = withTiming(1, { duration: 110 });
          const quickTap = !touchMoved.value && Date.now() - touchStartT.value < NAV_HOLD_MS;
          if (quickTap && genieProgressSV.value < 0.001) {
            uiTargetSV.value = index;
            pillIndexSV.value = withTiming(index, NAV_PILL_TIMING);
            // Swap the page in this same frame (only if that tab's layer is already mounted).
            if ((mountedMaskSV.value >> index) & 1) {
              visibleTabSV.value = index;
            }
          }
          manager.fail();
        })
        .onTouchesCancelled((_e, manager) => {
          manager.fail();
        }),
    [index, pillIndexSV, tabScale, uiTargetSV, genieProgressSV, visibleTabSV, mountedMaskSV, touchStartX, touchStartY, touchStartT, touchMoved]
  );

  const wrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tabScale.value }],
  }));

  const activeIconStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      pillIndexSV.value,
      [index - 0.45, index - 0.2, index + 0.2, index + 0.45],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  const inactiveIconStyle = useAnimatedStyle(() => {
    const activeOpacity = interpolate(
      pillIndexSV.value,
      [index - 0.45, index - 0.2, index + 0.2, index + 0.45],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    const opacity = interpolate(
      activeOpacity,
      [0, 0.85, 1],
      [1, 1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  return (
    <GestureDetector gesture={instantTap}>
    <Reanimated.View
      style={[styles.tabBtnWrap, wrapStyle]}
      {...panHandlers}
    >
      <View style={styles.tabBtn}>
        <Reanimated.View style={[styles.iconOverlay, inactiveIconStyle]} pointerEvents="none">
          {renderTabIcon(index, '#a19fb0', iconSize)}
        </Reanimated.View>
        <Reanimated.View style={[styles.iconOverlay, activeIconStyle]} pointerEvents="none">
          {renderTabIcon(index, '#343142', iconSize)}
        </Reanimated.View>
      </View>
    </Reanimated.View>
    </GestureDetector>
  );
});

export const FloatingBottomNav = React.memo<FloatingBottomNavProps>(({
  activeTab,
  onTabPress,
  onActionSelect,
  visible = true,
}) => {
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const quickMenuOpenRef = useRef(false);
  const [genieOpen, setGenieOpen] = useState(false);
  const [genieTab, setGenieTab] = useState<number | null>(null);
  const genieOpenRef = useRef(false);
  const genieTabRef = useRef<number | null>(null);
  const genieAnimTokenRef = useRef(0);
  const genieRafRef = useRef<number | null>(null);

  const hoveredGenieIdxRef = useRef<number>(-1);
  const hoveredGenieIdxSV = useSharedValue(-1);
  const hasScrubbedCapsuleRef = useRef(false);

  // Timers and gesture tracking
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Tab hold timer and tracking (hold-only submenu capsule popup)
  const tabHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabHoldTriggeredRef = useRef(false);
  const touchStartLocXRef = useRef<number>(34);

  // Tab press scale animations on UI thread (0: Home, 1: Pay, 2: Mall, 3: Rewards)
  const tabScale0 = useSharedValue(1);
  const tabScale1 = useSharedValue(1);
  const tabScale2 = useSharedValue(1);
  const tabScale3 = useSharedValue(1);
  const tabScalesRef = useRef([tabScale0, tabScale1, tabScale2, tabScale3]);

  // UI-thread Reanimated values for crisp, flicker-free '+' Quick Action & Genie Capsule menus
  const plusScaleSV = useSharedValue(1);
  const quickMenuProgressSV = useSharedValue(0);
  const genieProgressSV = useSharedValue(0);
  // PERF: when rendered inside NavVisibilityProvider, share its UI-thread driver so scroll-driven
  // hide/show starts instantly from the scroll handler (no re-render needed). Same timing/easing.
  const navDriver = useNavAnimDriver();
  const fallbackVisibleTabSV = useSharedValue(-1);
  const fallbackMountedMaskSV = useSharedValue(0);
  const visibleTabSV = navDriver ? navDriver.visibleTab : fallbackVisibleTabSV;
  const mountedMaskSV = navDriver ? navDriver.mountedMask : fallbackMountedMaskSV;
  const localNavVisibleSV = useSharedValue(visible ? 1 : 0);
  const navVisibleProgressSV = navDriver ? navDriver.progress : localNavVisibleSV;

  useEffect(() => {
    if (navDriver) {
      driveNavTo(navDriver, visible ? 1 : 0); // no-op if the scroll handler already started it
      return;
    }
    localNavVisibleSV.value = withTiming(visible ? 1 : 0, {
      duration: 210,
      easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
    });
  }, [visible, navDriver, localNavVisibleSV]);

  const navContainerAnimatedStyle = useAnimatedStyle(() => ({
    opacity: navVisibleProgressSV.value,
    transform: [
      {
        translateY: interpolate(
          navVisibleProgressSV.value,
          [0, 1],
          [110, 0],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  const plusWrapAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusScaleSV.value }],
  }));

  const plusIconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(quickMenuProgressSV.value, [0, 1], [0, 45])}deg`,
      },
    ],
  }));

  const quickMenuAnimatedStyle = useAnimatedStyle(() => {
    const p = quickMenuProgressSV.value;
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 0.92, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(p, [0, 1], [14, 0]) },
        { translateX: interpolate(p, [0, 1], [10, 0]) },
        { scale: interpolate(p, [0, 1], [0.86, 1]) },
      ],
    };
  });

  const genieCapsuleAnimatedStyle = useAnimatedStyle(() => {
    const p = genieProgressSV.value;
    return {
      opacity: interpolate(p, [0, 0.35, 1], [0, 0.92, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(p, [0, 1], [14, 0]) },
        { scale: interpolate(p, [0, 1], [0.86, 1]) },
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

  // Circle diameter: dockHeight (68px phone, 82px tablet). Gap: dockGap.
  const dockWidth = totalNavWidth - dockHeight - dockGap;
  const initialTrackWidth = Math.max(dockWidth - 12, 100);
  const measuredTrackWidthRef = useRef<number>(initialTrackWidth);

  const tabWidth = initialTrackWidth / 4;
  const tabWidthRef = useRef(tabWidth);
  tabWidthRef.current = tabWidth;

  const targetTabRef = useRef<number>(activeTab);
  const tabWidthSV = useSharedValue(tabWidth);
  const pillIndexSV = useSharedValue(activeTab);

  useEffect(() => {
    const fallbackTrackW = Math.max(dockWidth - 12, 100);
    measuredTrackWidthRef.current = fallbackTrackW;
    const nextTabW = fallbackTrackW / 4;
    tabWidthRef.current = nextTabW;
    tabWidthSV.value = nextTabW;
  }, [dockWidth, tabWidthSV]);

  const activePillStyle = useAnimatedStyle(() => ({
    width: tabWidthSV.value,
    transform: [{ translateX: pillIndexSV.value * tabWidthSV.value }],
  }));

  useEffect(() => {
    tabWidthSV.value = tabWidth;
  }, [tabWidth, tabWidthSV]);

  // Smooth UI-thread pill slide in normalized tab units; immune to layout width updates
  // Pill destination (see NavTabButtonProps.uiTargetSV).
  const uiTargetSV = useSharedValue(activeTab);
  const moveToTab = useCallback((targetIdx: number, force = false) => {
    if (!force && targetTabRef.current === targetIdx) return;
    targetTabRef.current = targetIdx;
    if (!force && uiTargetSV.value === targetIdx) {
      return; // pill is already at / sliding to this tab (started instantly on the UI thread)
    }
    uiTargetSV.value = targetIdx;
    pillIndexSV.value = withTiming(targetIdx, {
      duration: 220,
      easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
    });
  }, [pillIndexSV]);

  const moveToTabRef = useRef(moveToTab);
  moveToTabRef.current = moveToTab;

  useEffect(() => {
    moveToTab(activeTab); // no-op if the tap already started this slide (avoids mid-slide restart)
  }, [activeTab, moveToTab]);

  useEffect(() => {
    return () => {
      if (tabHoldTimerRef.current) clearTimeout(tabHoldTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (genieRafRef.current !== null) cancelAnimationFrame(genieRafRef.current);
    };
  }, []);

  // --- Genie Capsule Open / Close (UI-Thread Reanimated, Zero Unmount Race) ---
  const closeGenieCapsule = useCallback(() => {
    genieAnimTokenRef.current += 1;
    if (genieRafRef.current !== null) {
      cancelAnimationFrame(genieRafRef.current);
      genieRafRef.current = null;
    }
    hoveredGenieIdxRef.current = -1;
    hoveredGenieIdxSV.value = -1;
    genieOpenRef.current = false;
    setGenieOpen(false);
    genieProgressSV.value = withTiming(0, {
      duration: 150,
      easing: ReanimatedEasing.bezier(0.25, 1, 0.5, 1),
    });
  }, [genieProgressSV, hoveredGenieIdxSV]);

  // --- Quick Action Menu Toggle ---
  const closeQuickMenuInstantly = useCallback(() => {
    quickMenuOpenRef.current = false;
    setQuickMenuOpen(false);
    quickMenuProgressSV.value = withTiming(0, {
      duration: 130,
      easing: ReanimatedEasing.bezier(0.25, 1, 0.5, 1),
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
      quickMenuProgressSV.value = withSpring(1, {
        damping: 20,
        stiffness: 340,
        mass: 0.85,
      });
    } else {
      quickMenuProgressSV.value = withTiming(0, {
        duration: 145,
        easing: ReanimatedEasing.bezier(0.25, 1, 0.5, 1),
      });
    }
  }, [closeGenieCapsule, quickMenuProgressSV]);

  const openGenieCapsule = useCallback((tabIndex: number) => {
    const items = GENIE_CONFIG[tabIndex] || [];
    if (items.length === 0) return;
    if (quickMenuOpenRef.current) toggleQuickMenu(false);
    if (genieOpenRef.current && genieTabRef.current === tabIndex) return;

    const token = ++genieAnimTokenRef.current;
    if (genieRafRef.current !== null) {
      cancelAnimationFrame(genieRafRef.current);
      genieRafRef.current = null;
    }

    const switchingTabs = genieTabRef.current !== tabIndex;
    genieTabRef.current = tabIndex;
    genieOpenRef.current = true;
    hoveredGenieIdxRef.current = -1;
    hoveredGenieIdxSV.value = -1;

    if (switchingTabs) {
      // Snap hidden before committing new tab's layout width/left so it never jumps sideways mid-fade
      genieProgressSV.value = 0;
      setGenieTab(tabIndex);
      setGenieOpen(true);
      genieRafRef.current = requestAnimationFrame(() => {
        genieRafRef.current = null;
        if (genieAnimTokenRef.current === token && genieOpenRef.current) {
          genieProgressSV.value = withSpring(1, {
            damping: 20,
            stiffness: 330,
            mass: 0.85,
          });
        }
      });
    } else {
      setGenieOpen(true);
      genieProgressSV.value = withSpring(1, {
        damping: 20,
        stiffness: 330,
        mass: 0.85,
      });
    }
  }, [genieProgressSV, hoveredGenieIdxSV, toggleQuickMenu]);

  // --- Global Dismiss (tapped outside) ---
  const dismissAll = useCallback(() => {
    if (tabHoldTimerRef.current) {
      clearTimeout(tabHoldTimerRef.current);
      tabHoldTimerRef.current = null;
    }
    tabHoldTriggeredRef.current = false;
    hasScrubbedCapsuleRef.current = false;
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (quickMenuOpenRef.current) toggleQuickMenu(false);
    if (genieOpenRef.current) closeGenieCapsule();
  }, [closeGenieCapsule, toggleQuickMenu]);

  // Geometry ref kept in sync for accurate hit-testing during pan gestures
  const layoutGeometryRef = useRef({
    height,
    navBottomOffset,
    navOffsetLeft,
    dockWidth,
    tabWidth,
  });
  layoutGeometryRef.current = {
    height,
    navBottomOffset,
    navOffsetLeft,
    dockWidth,
    tabWidth,
  };

  // --- Hit Testing for Drag-and-Release Submenu Scrubbing ---
  // Uses gesture delta (dx, dy) relative to the pressed dock button so hit testing is immune to
  // Android status-bar / system-nav-bar window height offsets.
  const hitTestGenieItem = (dx: number, dy: number, tabIdx: number | null): number => {
    if (tabIdx === null) return -1;
    const { navOffsetLeft: nLeft, dockWidth: dWidth, tabWidth: tWidth } = layoutGeometryRef.current;
    const { capsuleLeft, capsuleWidth, count } = computeGenieCapsuleLayout(
      tabIdx,
      nLeft,
      dWidth,
      tWidth
    );
    if (count === 0) return -1;

    // Upward slide check: The capsule sits directly above the bottom nav dock.
    // dy is negative when sliding up towards the popup buttons (-12px to -240px).
    if (dy > -12 || dy < -240) {
      return -1;
    }

    const curTabW = tWidth > 0 ? tWidth : 68;
    const touchStartX = touchStartLocXRef.current > 0 ? touchStartLocXRef.current : curTabW / 2;
    const xRelViewport = nLeft + 6 + tabIdx * curTabW + touchStartX + dx;

    // Horizontal check with forgiving side margins (+36px)
    const marginX = 36;
    if (xRelViewport < capsuleLeft - marginX || xRelViewport > capsuleLeft + capsuleWidth + marginX) {
      return -1;
    }

    // Segment partition across subitems: clamp cleanly so edge touches select outer items
    const segmentWidth = capsuleWidth / count;
    const relativeX = Math.max(0, Math.min(capsuleWidth - 0.001, xRelViewport - capsuleLeft));
    const index = Math.floor(relativeX / segmentWidth);
    return Math.max(0, Math.min(count - 1, index));
  };

  // Keep a stable ref for all callbacks to avoid stale closures in responders
  const callbacksRef = useRef({
    onTabPress,
    onActionSelect,
    openGenieCapsule,
    closeGenieCapsule,
    closeQuickMenuInstantly,
    toggleQuickMenu,
  });
  callbacksRef.current = {
    onTabPress,
    onActionSelect,
    openGenieCapsule,
    closeGenieCapsule,
    closeQuickMenuInstantly,
    toggleQuickMenu,
  };

  // --- PanResponders for All 4 Navigation Tabs ---
  // Ultra-responsive & hold-safe:
  // 1. Tap triggers immediate UI-thread pill slide & page switch on release (0ms delay)
  // 2. Holding (230ms) or upward swipe opens the sublink popup capsule WITHOUT redirecting first
  // 3. Fluid drag onto a popup item launches it on release, or releasing on the held button leaves the popup open to tap
  const createTabPanResponder = (tabIdx: number) => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: (_evt, gestureState) => {
        return Math.hypot(gestureState.dx, gestureState.dy) > 3;
      },
      onMoveShouldSetPanResponderCapture: (_evt, gestureState) => {
        return Math.hypot(gestureState.dx, gestureState.dy) > 3;
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        if (tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
        }
        const curTabW = tabWidthRef.current > 0 ? tabWidthRef.current : 68;
        const rawLocX = evt.nativeEvent?.locationX;
        touchStartLocXRef.current =
          typeof rawLocX === 'number' && Number.isFinite(rawLocX)
            ? Math.max(0, Math.min(curTabW, rawLocX))
            : curTabW / 2;

        tabHoldTriggeredRef.current = false;
        hasScrubbedCapsuleRef.current = false;
        hoveredGenieIdxRef.current = -1;
        hoveredGenieIdxSV.value = -1;

        const scaleSV = tabScalesRef.current[tabIdx];
        if (scaleSV) {
          scaleSV.value = withTiming(0.95, { duration: 75 });
        }

        if (quickMenuOpenRef.current) {
          callbacksRef.current.closeQuickMenuInstantly();
        }
        if (genieOpenRef.current && genieTabRef.current !== tabIdx) {
          callbacksRef.current.closeGenieCapsule();
        }

        const items = GENIE_CONFIG[tabIdx] || [];
        if (items.length > 0) {
          tabHoldTimerRef.current = setTimeout(() => {
            tabHoldTimerRef.current = null;
            tabHoldTriggeredRef.current = true;
            if (Platform.OS !== 'web') {
              try { Vibration.vibrate(14); } catch (_) { }
            }
            callbacksRef.current.openGenieCapsule(tabIdx);
          }, 230);
        }
      },
      onPanResponderMove: (_evt, gestureState) => {
        const items = GENIE_CONFIG[tabIdx] || [];
        const isHorizontalScrub =
          !tabHoldTriggeredRef.current &&
          !genieOpenRef.current &&
          Math.abs(gestureState.dx) > 10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.2;

        if (isHorizontalScrub) {
          if (tabHoldTimerRef.current) {
            clearTimeout(tabHoldTimerRef.current);
            tabHoldTimerRef.current = null;
          }
          const curTabW = tabWidthRef.current > 0 ? tabWidthRef.current : 68;
          const clampedIdx = Math.max(0, Math.min(3, tabIdx + gestureState.dx / curTabW));
          pillIndexSV.value = clampedIdx;
          uiTargetSV.value = -1; // scrubbing: destination unknown until release
          return;
        }

        if (items.length === 0) return;

        // Intentional upward drag reveals popup and initiates scrubbing on UI thread
        if (gestureState.dy < -12) {
          if (tabHoldTimerRef.current) {
            clearTimeout(tabHoldTimerRef.current);
            tabHoldTimerRef.current = null;
          }
          tabHoldTriggeredRef.current = true;
          if (gestureState.dy < -18) {
            hasScrubbedCapsuleRef.current = true;
          }
          if (!genieOpenRef.current || genieTabRef.current !== tabIdx) {
            if (Platform.OS !== 'web') {
              try { Vibration.vibrate(12); } catch (_) { }
            }
            callbacksRef.current.openGenieCapsule(tabIdx);
          }
        }

        if (tabHoldTriggeredRef.current || (genieOpenRef.current && genieTabRef.current === tabIdx)) {
          const hitIdx = hitTestGenieItem(gestureState.dx, gestureState.dy, tabIdx);
          if (hitIdx !== -1) {
            hasScrubbedCapsuleRef.current = true;
          }
          if (hitIdx !== hoveredGenieIdxRef.current) {
            hoveredGenieIdxRef.current = hitIdx;
            hoveredGenieIdxSV.value = hitIdx;
            if (hitIdx !== -1 && Platform.OS !== 'web') {
              try { Vibration.vibrate(8); } catch (_) { }
            }
          }
        }
      },
      onPanResponderRelease: (_evt, gestureState) => {
        if (tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
        }

        const scaleSV = tabScalesRef.current[tabIdx];
        if (scaleSV) {
          scaleSV.value = withTiming(1, { duration: 110 });
        }

        const items = GENIE_CONFIG[tabIdx] || [];
        const wasHoldTriggered = tabHoldTriggeredRef.current;
        const didScrubCapsule = hasScrubbedCapsuleRef.current;
        const canSelectFromCapsule =
          wasHoldTriggered || (genieOpenRef.current && genieTabRef.current === tabIdx) || gestureState.dy < -12;

        let selectedIdx = hoveredGenieIdxRef.current;
        if (selectedIdx === -1 && items.length > 0 && canSelectFromCapsule) {
          selectedIdx = hitTestGenieItem(gestureState.dx, gestureState.dy, tabIdx);
        }

        hoveredGenieIdxRef.current = -1;
        hoveredGenieIdxSV.value = -1;
        tabHoldTriggeredRef.current = false;
        hasScrubbedCapsuleRef.current = false;

        // CASE 1: Released directly on a submenu item
        if (canSelectFromCapsule && selectedIdx >= 0 && selectedIdx < items.length) {
          const item = items[selectedIdx];
          if (Platform.OS !== 'web') {
            try { Vibration.vibrate(20); } catch (_) { }
          }
          if (quickMenuOpenRef.current) callbacksRef.current.closeQuickMenuInstantly();
          callbacksRef.current.closeGenieCapsule();
          moveToTabRef.current(tabIdx);
          callbacksRef.current.onTabPress(tabIdx);
          callbacksRef.current.onActionSelect(item.id);
          return;
        }

        // CASE 2: Hold triggered and finger stayed on the dock button -> keep popup open to tap cleanly;
        // if user scrubbed into popup/out or swiped away without picking -> dismiss cleanly.
        if (wasHoldTriggered) {
          if (didScrubCapsule || Math.abs(gestureState.dx) > Math.max(tabWidthRef.current * 0.7, 44) || gestureState.dy < -20) {
            callbacksRef.current.closeGenieCapsule();
          }
          return;
        }

        // CASE 3: Horizontal scrub across tabs or quick tap -> slide pill smoothly on UI thread
        if (genieOpenRef.current) callbacksRef.current.closeGenieCapsule();
        if (quickMenuOpenRef.current) callbacksRef.current.closeQuickMenuInstantly();

        const isHorizontalDrag =
          Math.abs(gestureState.dx) > 10 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.1;

        if (isHorizontalDrag) {
          const curTabW = tabWidthRef.current > 0 ? tabWidthRef.current : 68;
          const clampedIdx = Math.max(0, Math.min(3, tabIdx + gestureState.dx / curTabW));
          const targetIdx = Math.max(0, Math.min(3, Math.round(clampedIdx)));
          moveToTabRef.current(targetIdx, true);
          callbacksRef.current.onTabPress(targetIdx);
          return;
        }

        const isTap =
          Math.abs(gestureState.dx) < Math.max(tabWidthRef.current * 0.9, 60) &&
          Math.abs(gestureState.dy) < 48;
        if (isTap) {
          moveToTabRef.current(tabIdx);
          callbacksRef.current.onTabPress(tabIdx);
        } else {
          moveToTabRef.current(targetTabRef.current, true);
        }
      },
      onPanResponderTerminate: () => {
        if (tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
        }
        if (genieOpenRef.current) {
          callbacksRef.current.closeGenieCapsule();
        }
        tabHoldTriggeredRef.current = false;
        hasScrubbedCapsuleRef.current = false;
        hoveredGenieIdxRef.current = -1;
        hoveredGenieIdxSV.value = -1;
        const scaleSV = tabScalesRef.current[tabIdx];
        if (scaleSV) {
          scaleSV.value = withTiming(1, { duration: 110 });
        }
        moveToTabRef.current(targetTabRef.current, true);
      },
    });
  };

  const tabPanResponders = useState(() => [
    createTabPanResponder(0),
    createTabPanResponder(1),
    createTabPanResponder(2),
    createTabPanResponder(3),
  ])[0];

  // --- Plus Button Press-In / Press-Out (Holding Transition & Quick Action Menu) ---
  const handlePlusPressIn = () => {
    try { Vibration.vibrate(10); } catch (_) { }
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    plusScaleSV.value = withTiming(0.93, { duration: 60 });

    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      try { Vibration.vibrate(12); } catch (_) { }
      toggleQuickMenu(true);
    }, 230);
  };

  const handlePlusPressOut = () => {
    plusScaleSV.value = withSpring(1, { damping: 18, stiffness: 360, mass: 0.7 });

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      toggleQuickMenu();
    }
  };

  // Calculate active genie capsule horizontal position & crisp item width
  const activeGenieLayout =
    genieTab !== null
      ? computeGenieCapsuleLayout(genieTab, navOffsetLeft, dockWidth, tabWidth)
      : null;

  return (
    <>
      {/* ─── INVISIBLE DISMISS BACKDROP (No blur overlay on holding or quick menu) ─── */}
      {(quickMenuOpen || genieOpen) && (
        <TouchableWithoutFeedback onPress={dismissAll}>
          <View style={[StyleSheet.absoluteFillObject, { zIndex: 140 }]} pointerEvents="auto" />
        </TouchableWithoutFeedback>
      )}

      {/* ─── GENIE LONG-PRESS CAPSULE MENU (Kept mounted after open to avoid flicker/races) ─── */}
      {genieTab !== null && activeGenieLayout && activeGenieLayout.count > 0 && (
        <Reanimated.View
          needsOffscreenAlphaCompositing={Platform.OS === 'android'}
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
                cartCount={cartCount}
                wishlistCount={wishlistCount}
                onPress={() => {
                  try { Vibration.vibrate(10); } catch (_) { }
                  const targetTab = genieTab ?? 2;
                  moveToTabRef.current(targetTab);
                  callbacksRef.current.onTabPress(targetTab);
                  callbacksRef.current.onActionSelect(item.id);
                  closeGenieCapsule();
                }}
              />
              {idx < arr.length - 1 && <View style={styles.genieDivider} />}
            </React.Fragment>
          ))}
        </Reanimated.View>
      )}

      {/* ─── QUICK ACTION MENU CAPSULE ('+' Quick Actions) ─── */}
      <Reanimated.View
        needsOffscreenAlphaCompositing={Platform.OS === 'android'}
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
            try { Vibration.vibrate(10); } catch (_) { }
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
            try { Vibration.vibrate(10); } catch (_) { }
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
            <View
              style={styles.tabsTrack}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - measuredTrackWidthRef.current) > 1.5) {
                  measuredTrackWidthRef.current = w;
                  const nextTabW = w / 4;
                  tabWidthRef.current = nextTabW;
                  tabWidthSV.value = nextTabW;
                }
              }}
            >
              <Reanimated.View
                style={[
                  styles.activePill,
                  (isTabletDevice || dockHeight !== 68) && { borderRadius: dockHeight / 2 - 5 },
                  activePillStyle,
                ]}
                pointerEvents="none"
              />

              <NavTabButton
                index={0}
                pillIndexSV={pillIndexSV}
                tabScale={tabScale0}
                panHandlers={tabPanResponders[0].panHandlers}
                uiTargetSV={uiTargetSV}
                genieProgressSV={genieProgressSV}
                visibleTabSV={visibleTabSV}
                mountedMaskSV={mountedMaskSV}
                iconSize={navIconSize}
              />
              <NavTabButton
                index={1}
                pillIndexSV={pillIndexSV}
                tabScale={tabScale1}
                panHandlers={tabPanResponders[1].panHandlers}
                uiTargetSV={uiTargetSV}
                genieProgressSV={genieProgressSV}
                visibleTabSV={visibleTabSV}
                mountedMaskSV={mountedMaskSV}
                iconSize={navIconSize}
              />
              <NavTabButton
                index={2}
                pillIndexSV={pillIndexSV}
                tabScale={tabScale2}
                panHandlers={tabPanResponders[2].panHandlers}
                uiTargetSV={uiTargetSV}
                genieProgressSV={genieProgressSV}
                visibleTabSV={visibleTabSV}
                mountedMaskSV={mountedMaskSV}
                iconSize={navIconSize}
              />
              <NavTabButton
                index={3}
                pillIndexSV={pillIndexSV}
                tabScale={tabScale3}
                panHandlers={tabPanResponders[3].panHandlers}
                uiTargetSV={uiTargetSV}
                genieProgressSV={genieProgressSV}
                visibleTabSV={visibleTabSV}
                mountedMaskSV={mountedMaskSV}
                iconSize={navIconSize}
              />
            </View>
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
    ...Platform.select({
      web: {
        cursor: 'pointer',
        userSelect: 'none',
      } as any,
    }),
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
