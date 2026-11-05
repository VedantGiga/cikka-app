import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Animated,
  TouchableWithoutFeedback,
  Easing,
  Vibration,
  Platform,
  PanResponder,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Path, Rect, Line, Circle, Polyline } from 'react-native-svg';
import { useResponsive } from '../../hooks/useResponsive';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

export interface FloatingBottomNavProps {
  activeTab: number; // 0: Home, 1: Pay, 2: Mall, 3: Rewards
  onTabPress: (index: number) => void;
  onActionSelect: (actionName: string) => void;
  visible?: boolean;
}

interface GenieItem {
  id: string;
  label: string;
  icon: string;
}

const GENIE_CONFIG: Record<number, GenieItem[]> = {
  0: [
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'insights', label: 'Insights', icon: 'insights' },
  ],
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
    case 'overview':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Rect x="3" y="3" width="7" height="7" rx="1.5" />
          <Rect x="14" y="3" width="7" height="7" rx="1.5" />
          <Rect x="14" y="14" width="7" height="7" rx="1.5" />
          <Rect x="3" y="14" width="7" height="7" rx="1.5" />
        </Svg>
      );
    case 'insights':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
        </Svg>
      );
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

export const FloatingBottomNav = React.memo<FloatingBottomNavProps>(({
  activeTab,
  onTabPress,
  onActionSelect,
  visible = true,
}) => {
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [genieOpen, setGenieOpen] = useState(false);
  const [genieTab, setGenieTab] = useState<number | null>(null);
  const [isBlurVisible, setIsBlurVisible] = useState(false);
  const [hoveredGenieIdx, setHoveredGenieIdx] = useState<number>(-1);
  const hoveredGenieIdxRef = useRef<number>(-1);
  const activeHoldingTabRef = useRef<number | null>(null);
  const isDraggingToItemRef = useRef<boolean>(false);

  // Timers and gesture tracking
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPressRef = useRef(false);
  const pressStartTimeRef = useRef(0);

  // Tab hold timer and tracking (hold-only submenu capsule popup)
  const tabHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabHoldTriggeredRef = useRef(false);

  // Tab press scale animations (0: Home, 1: Pay, 2: Mall, 3: Rewards)
  const tabScales = useRef([
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;

  // Plus button scale animation
  const plusScale = useRef(new Animated.Value(1)).current;

  // Animation values for Quick Action Menu
  const quickMenuScale = useRef(new Animated.Value(0.08)).current;
  const quickMenuOpacity = useRef(new Animated.Value(0)).current;
  const plusRotation = useRef(new Animated.Value(0)).current;

  // Animation values for Genie Radial Long-Press Capsule
  const genieScale = useRef(new Animated.Value(0.12)).current;
  const genieOpacity = useRef(new Animated.Value(0)).current;
  const genieTranslateY = useRef(new Animated.Value(18)).current;

  // Full-screen backdrop & blur opacity
  const blurOpacity = useRef(new Animated.Value(0)).current;

  // Staged show/hide animation matching All V.1.0.0. html white.html
  const navTranslateY = useRef(new Animated.Value(visible ? 0 : 100)).current;
  const navOpacity = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(navTranslateY, {
        toValue: visible ? 0 : 120,
        duration: visible ? 420 : 360,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      Animated.timing(navOpacity, {
        toValue: visible ? 1 : 0,
        duration: visible ? 380 : 300,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible]);

  const { width, height, insets } = useResponsive();

  // Responsive dock geometry:
  // On phones: width - 28px margin
  // On tablets & desktops: capped at 440px max width so it remains an ergonomic centered dock
  const totalNavWidth = Math.min(width - 28, 440);
  const navOffsetLeft = (width - totalNavWidth) / 2;
  const navOffsetRight = navOffsetLeft;
  const navBottomOffset = Math.max(insets.bottom + 10, 26);

  // Circle diameter: 68px. Gap between dock and circle: 10px.
  // Dock width = totalNavWidth - 68 - 10 = totalNavWidth - 78
  const dockWidth = totalNavWidth - 78;
  const initialTrackWidth = Math.max(dockWidth - 12, 100);
  const [measuredTrackWidth, setMeasuredTrackWidth] = useState<number>(initialTrackWidth);

  useEffect(() => {
    setMeasuredTrackWidth(Math.max(dockWidth - 12, 100));
  }, [dockWidth]);

  const tabWidth = measuredTrackWidth / 4;
  const [displayTab, setDisplayTab] = useState<number>(activeTab);
  const pillTranslateX = useRef(new Animated.Value(activeTab * tabWidth)).current;
  const iconSwitchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Smooth sliding animation: Natural speed with a clear, fluid sliding effect and instant response
  const moveToTab = useCallback((targetIdx: number) => {
    if (iconSwitchTimerRef.current) {
      clearTimeout(iconSwitchTimerRef.current);
      iconSwitchTimerRef.current = null;
    }

    // Switch icon contrast at halfway point so the white pill is arriving under the destination icon
    iconSwitchTimerRef.current = setTimeout(() => {
      setDisplayTab(targetIdx);
    }, 90);

    Animated.spring(pillTranslateX, {
      toValue: targetIdx * tabWidth,
      tension: 190,
      friction: 20,
      useNativeDriver: true,
    }).start(() => {
      if (iconSwitchTimerRef.current) {
        clearTimeout(iconSwitchTimerRef.current);
        iconSwitchTimerRef.current = null;
      }
      setDisplayTab(targetIdx);
    });
  }, [tabWidth, pillTranslateX]);

  const moveToTabRef = useRef(moveToTab);
  moveToTabRef.current = moveToTab;

  useEffect(() => {
    moveToTab(activeTab);
  }, [activeTab, moveToTab]);

  // --- Smooth Whole-Screen Blur Control (Gentle & Light) ---
  const showBlur = () => {
    setIsBlurVisible(true);
    Animated.timing(blurOpacity, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const hideBlur = (callback?: () => void) => {
    Animated.timing(blurOpacity, {
      toValue: 0,
      duration: 180,
      easing: Easing.in(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setIsBlurVisible(false);
      if (callback) callback();
    });
  };

  // --- Quick Action Menu Toggle (No Blur Effect on Plus Icon) ---
  const closeQuickMenuInstantly = () => {
    setQuickMenuOpen(false);
    quickMenuScale.setValue(0.08);
    quickMenuOpacity.setValue(0);
    plusRotation.setValue(0);
  };

  const toggleQuickMenu = (forcedState?: boolean) => {
    const nextState = forcedState !== undefined ? forcedState : !quickMenuOpen;
    
    // Close genie capsule if open
    if (genieOpen) closeGenieCapsule();

    setQuickMenuOpen(nextState);

    Animated.parallel([
      Animated.spring(quickMenuScale, {
        toValue: nextState ? 1 : 0.08,
        friction: 18,
        tension: 280,
        useNativeDriver: true,
      }),
      Animated.timing(quickMenuOpacity, {
        toValue: nextState ? 1 : 0,
        duration: nextState ? 160 : 120,
        useNativeDriver: true,
      }),
      Animated.spring(plusRotation, {
        toValue: nextState ? 1 : 0,
        friction: 18,
        tension: 280,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // --- Genie Capsule Menu Open / Close (Clean Animation, No Blur) ---
  const openGenieCapsule = (tabIndex: number) => {
    const items = GENIE_CONFIG[tabIndex] || [];
    if (items.length === 0) return;
    if (quickMenuOpen) toggleQuickMenu(false);

    setGenieTab(tabIndex);
    setGenieOpen(true);

    Animated.parallel([
      Animated.spring(genieScale, {
        toValue: 1,
        friction: 18,
        tension: 260,
        useNativeDriver: true,
      }),
      Animated.timing(genieOpacity, {
        toValue: 1,
        duration: 160,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: true,
      }),
      Animated.spring(genieTranslateY, {
        toValue: 0,
        friction: 18,
        tension: 260,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeGenieCapsule = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(genieScale, {
        toValue: 0.12,
        duration: 200,
        easing: Easing.bezier(0.25, 1, 0.5, 1),
        useNativeDriver: true,
      }),
      Animated.timing(genieOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(genieTranslateY, {
        toValue: 18,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setGenieOpen(false);
      setGenieTab(null);
      if (callback) callback();
    });
  };

  // --- Global Dismiss (tapped outside) ---
  const dismissAll = () => {
    if (tabHoldTimerRef.current) {
      clearTimeout(tabHoldTimerRef.current);
      tabHoldTimerRef.current = null;
    }
    tabHoldTriggeredRef.current = false;
    didLongPressRef.current = false;
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (quickMenuOpen) toggleQuickMenu(false);
    if (genieOpen) closeGenieCapsule();
  };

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

  // --- Layout Helper for Genie Capsule ---
  const getGenieCapsuleLayout = (tabIdx: number) => {
    const items = GENIE_CONFIG[tabIdx] || [];
    const count = items.length;
    const capsuleWidth = count * 68 + 20;
    const tabCenter = navOffsetLeft + 6 + (tabIdx + 0.5) * tabWidth;
    const halfWidth = capsuleWidth / 2;
    const minLeft = navOffsetLeft;
    const maxLeft = navOffsetLeft + dockWidth - capsuleWidth;
    const capsuleLeft = Math.max(minLeft, Math.min(maxLeft, tabCenter - halfWidth));
    return { capsuleLeft, capsuleWidth, count, items };
  };

  // --- Hit Testing for Drag-and-Release Submenu Scrubbing ---
  const hitTestGenieItem = (pageX: number, pageY: number, tabIdx: number | null): number => {
    if (tabIdx === null) return -1;
    const items = GENIE_CONFIG[tabIdx] || [];
    const count = items.length;
    if (count === 0) return -1;

    const { height: screenH, navBottomOffset: bOffset } = layoutGeometryRef.current;
    const { capsuleLeft, capsuleWidth } = getGenieCapsuleLayout(tabIdx);

    // Vertical hit-test corridor
    // Capsule height is ~68px, located at bottom: navBottomOffset + 74
    const capsuleBottomY = screenH - (bOffset + 74);
    const capsuleTopY = capsuleBottomY - 68;
    // Generous vertical margins: allow thumb to drag smoothly above or around the capsule
    const padTop = 140;
    const padBottom = 45;

    if (pageY < capsuleTopY - padTop || pageY > capsuleBottomY + padBottom) {
      return -1;
    }

    // Horizontal check with forgiving side margins (+44px)
    const marginX = 44;
    if (pageX < capsuleLeft - marginX || pageX > capsuleLeft + capsuleWidth + marginX) {
      return -1;
    }

    // Segment partition across subitems: clamp cleanly so edge touches select outer items
    const segmentWidth = capsuleWidth / count;
    const relativeX = Math.max(0, Math.min(capsuleWidth - 0.001, pageX - capsuleLeft));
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
    quickMenuOpen,
    genieOpen,
  });
  callbacksRef.current = {
    onTabPress,
    onActionSelect,
    openGenieCapsule,
    closeGenieCapsule,
    closeQuickMenuInstantly,
    toggleQuickMenu,
    quickMenuOpen,
    genieOpen,
  };

  // --- PanResponders for All 4 Navigation Tabs ---
  // Ultra-responsive & instant:
  // 1. Triggers tab transition & starts sliding pill IMMEDIATELY on touch-down (0ms delay)
  // 2. Snappy haptic & press response
  // 3. Intentional hold (240ms) or upward flick reveals sublink capsule
  // 4. Fluid upward swipe / drag directly onto sublinks with instant launch on release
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
      onPanResponderGrant: () => {
        if (tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
        }
        tabHoldTriggeredRef.current = false;
        activeHoldingTabRef.current = tabIdx;
        hoveredGenieIdxRef.current = -1;
        setHoveredGenieIdx(-1);
        pressStartTimeRef.current = Date.now();

        // 1. INSTANT TOGGLE SLIDE & DISPLAY SWITCH (Zero-latency optimistic update)
        moveToTabRef.current(tabIdx);

        // 2. INSTANT PAGE SWITCH (Trigger navigation immediately on touch-down)
        callbacksRef.current.onTabPress(tabIdx);

        // 3. Crisp tactile haptic feedback
        try { Vibration.vibrate(10); } catch (_) {}

        // 4. Subtle, smooth button press feedback
        if (tabScales[tabIdx]) {
          Animated.spring(tabScales[tabIdx], {
            toValue: 0.95,
            friction: 16,
            tension: 240,
            useNativeDriver: true,
          }).start();
        }

        // 5. If quick menu is open, close it instantly
        if (callbacksRef.current.quickMenuOpen) {
          callbacksRef.current.closeQuickMenuInstantly();
        }

        // 6. Hold timer to reveal sublinks capsule on intentional press-and-hold (240ms)
        const items = GENIE_CONFIG[tabIdx] || [];
        if (items.length > 0) {
          tabHoldTimerRef.current = setTimeout(() => {
            tabHoldTimerRef.current = null;
            tabHoldTriggeredRef.current = true;
            try { Vibration.vibrate(14); } catch (_) {}
            callbacksRef.current.openGenieCapsule(tabIdx);
          }, 240);
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        const items = GENIE_CONFIG[tabIdx] || [];
        if (items.length === 0) return;

        // If dragging upward (>8px) before 240ms timer fires, immediately trigger capsule
        if (gestureState.dy < -8 && tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
          tabHoldTriggeredRef.current = true;
          try { Vibration.vibrate(12); } catch (_) {}
          callbacksRef.current.openGenieCapsule(tabIdx);
        }

        if (tabHoldTriggeredRef.current || callbacksRef.current.genieOpen) {
          const hitIdx = hitTestGenieItem(evt.nativeEvent.pageX, evt.nativeEvent.pageY, tabIdx);
          if (hitIdx !== hoveredGenieIdxRef.current) {
            hoveredGenieIdxRef.current = hitIdx;
            setHoveredGenieIdx(hitIdx);
            if (hitIdx !== -1) {
              try { Vibration.vibrate(8); } catch (_) {}
            }
          }
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
        }

        if (tabScales[tabIdx]) {
          Animated.spring(tabScales[tabIdx], {
            toValue: 1,
            friction: 16,
            tension: 240,
            useNativeDriver: true,
          }).start();
        }

        const items = GENIE_CONFIG[tabIdx] || [];

        // Check if released on a sublink:
        let selectedIdx = hoveredGenieIdxRef.current;
        if (selectedIdx === -1 && items.length > 0 && (tabHoldTriggeredRef.current || gestureState.dy < -12 || callbacksRef.current.genieOpen)) {
          selectedIdx = hitTestGenieItem(evt.nativeEvent.pageX, evt.nativeEvent.pageY, tabIdx);
        }

        // Clean up tracking state
        hoveredGenieIdxRef.current = -1;
        setHoveredGenieIdx(-1);
        activeHoldingTabRef.current = null;
        tabHoldTriggeredRef.current = false;

        // CASE 1: Released on a sublink!
        if (selectedIdx >= 0 && selectedIdx < items.length) {
          const item = items[selectedIdx];
          try { Vibration.vibrate(20); } catch (_) {}
          if (callbacksRef.current.quickMenuOpen) callbacksRef.current.closeQuickMenuInstantly();
          callbacksRef.current.closeGenieCapsule();
          callbacksRef.current.onTabPress(tabIdx);
          callbacksRef.current.onActionSelect(item.id);
          return;
        }

        // CASE 2: Released anywhere else (simple tap release or drag outside capsule)
        if (callbacksRef.current.genieOpen) callbacksRef.current.closeGenieCapsule();
        if (callbacksRef.current.quickMenuOpen) callbacksRef.current.closeQuickMenuInstantly();
      },
      onPanResponderTerminate: () => {
        if (tabHoldTimerRef.current) {
          clearTimeout(tabHoldTimerRef.current);
          tabHoldTimerRef.current = null;
        }
        tabHoldTriggeredRef.current = false;
        hoveredGenieIdxRef.current = -1;
        setHoveredGenieIdx(-1);
        activeHoldingTabRef.current = null;
        if (tabScales[tabIdx]) {
          Animated.spring(tabScales[tabIdx], {
            toValue: 1,
            friction: 16,
            tension: 240,
            useNativeDriver: true,
          }).start();
        }
      },
    });
  };

  const tabPanResponders = useRef([
    createTabPanResponder(0),
    createTabPanResponder(1),
    createTabPanResponder(2),
    createTabPanResponder(3),
  ]).current;

  // --- Plus Button Press-In / Press-Out (Holding Transition & Quick Action Menu) ---
  const handlePlusPressIn = () => {
    try { Vibration.vibrate(10); } catch (_) {}
    didLongPressRef.current = false;

    Animated.spring(plusScale, {
      toValue: 0.94,
      friction: 20,
      tension: 380,
      useNativeDriver: true,
    }).start();

    holdTimerRef.current = setTimeout(() => {
      holdTimerRef.current = null;
      didLongPressRef.current = true;
      try { Vibration.vibrate(12); } catch (_) {}
      toggleQuickMenu(true);
    }, 240);
  };

  const handlePlusPressOut = () => {
    Animated.spring(plusScale, {
      toValue: 1,
      friction: 20,
      tension: 380,
      useNativeDriver: true,
    }).start();

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      toggleQuickMenu();
    }
  };

  const plusRotate = plusRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '135deg'],
  });

  // Calculate genie capsule horizontal center position
  let genieCapsuleLeft = 14;
  if (genieTab !== null) {
    genieCapsuleLeft = getGenieCapsuleLayout(genieTab).capsuleLeft;
  }

  return (
    <>
      {/* ─── INVISIBLE DISMISS BACKDROP (No blur overlay on holding or quick menu) ─── */}
      {(quickMenuOpen || genieOpen) && (
        <TouchableWithoutFeedback onPress={dismissAll}>
          <View style={[StyleSheet.absoluteFillObject, { zIndex: 140 }]} pointerEvents="auto" />
        </TouchableWithoutFeedback>
      )}

      {/* ─── GENIE RADIAL LONG-PRESS CAPSULE MENU (.genie-capsule-pill from HTML) ─── */}
      {genieOpen && genieTab !== null && (
        <Animated.View
          style={[
            styles.genieCapsule,
            {
              left: genieCapsuleLeft,
              bottom: navBottomOffset + 74,
              opacity: genieOpacity,
              transform: [
                { scale: genieScale },
                { translateY: genieTranslateY },
              ],
            },
          ]}
          pointerEvents="auto"
        >
          {(GENIE_CONFIG[genieTab] || []).map((item, idx, arr) => {
            const isHovered = hoveredGenieIdx === idx;
            return (
              <React.Fragment key={item.id}>
                <TouchableOpacity
                  style={[
                    styles.genieItem,
                    isHovered && styles.genieItemHovered,
                  ]}
                  activeOpacity={0.72}
                  onPress={() => {
                    try { Vibration.vibrate(10); } catch (_) {}
                    const targetTab = genieTab ?? 2;
                    callbacksRef.current.onTabPress(targetTab);
                    callbacksRef.current.onActionSelect(item.id);
                    closeGenieCapsule();
                  }}
                >
                  <View style={[styles.genieIconWrap, isHovered && { transform: [{ scale: 1.1 }] }]}>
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
                  <Text
                    style={[
                      styles.genieItemText,
                      isHovered && styles.genieItemTextHovered,
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
                {idx < arr.length - 1 && <View style={styles.genieDivider} />}
              </React.Fragment>
            );
          })}
        </Animated.View>
      )}

      {/* ─── QUICK ACTION MENU CAPSULE (#quick-action-menu from HTML) ─── */}
      <Animated.View
        style={[
          styles.quickMenu,
          {
            right: navOffsetRight,
            bottom: navBottomOffset + 74,
            opacity: quickMenuOpacity,
            transform: [
              { scale: quickMenuScale },
              {
                translateY: quickMenuScale.interpolate({
                  inputRange: [0.08, 1],
                  outputRange: [22, 0],
                }),
              },
            ],
          },
        ]}
        pointerEvents={quickMenuOpen ? 'auto' : 'none'}
      >
        {/* Item 1: Support */}
        <TouchableOpacity
          style={styles.menuItem}
          activeOpacity={0.65}
          delayPressIn={0}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
          onPress={() => {
            try { Vibration.vibrate(10); } catch (_) {}
            closeQuickMenuInstantly();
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
          activeOpacity={0.65}
          delayPressIn={0}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}
          onPress={() => {
            try { Vibration.vibrate(10); } catch (_) {}
            closeQuickMenuInstantly();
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

      {/* ─── FLOATING NAVIGATION BAR CONTAINER ─── */}
      <Animated.View
        style={[
          styles.navContainer,
          {
            bottom: navBottomOffset,
            transform: [{ translateY: navTranslateY }],
            opacity: navOpacity,
          },
        ]}
        pointerEvents={visible ? 'box-none' : 'none'}
      >
        <View style={[styles.navInnerRow, { width: totalNavWidth }]}>
          {/* Dock Pill — Perfect #363346 Greyish Obsidian from HTML .floating-nav-pill */}
          <View style={styles.dockPill}>
            <View
              style={styles.tabsTrack}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - measuredTrackWidth) > 0.5) {
                  setMeasuredTrackWidth(w);
                }
              }}
            >
              {/* Smooth Sliding Active Indicator Pill — Solid White Highlight */}
              <Animated.View
                style={[
                  styles.activePill,
                  {
                    width: tabWidth,
                    transform: [{ translateX: pillTranslateX }],
                  },
                ]}
                pointerEvents="none"
              />

              {/* Tab 0: Home */}
              <Animated.View
                style={[styles.tabBtnWrap, { transform: [{ scale: tabScales[0] }] }]}
                {...tabPanResponders[0].panHandlers}
              >
                <View style={styles.tabBtn}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={displayTab === 0 ? '#343142' : '#a19fb0'} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20V10.5z" />
                    <Path d="M9 21V13a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v8" />
                    <Path d="M19 8V4.5h-2.5v2.4" />
                  </Svg>
                </View>
              </Animated.View>

              {/* Tab 1: Cikka Pay */}
              <Animated.View
                style={[styles.tabBtnWrap, { transform: [{ scale: tabScales[1] }] }]}
                {...tabPanResponders[1].panHandlers}
              >
                <View style={styles.tabBtn}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={displayTab === 1 ? '#343142' : '#a19fb0'} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="2" y="5" width="20" height="14" rx="3" />
                    <Line x1="2" y1="10" x2="22" y2="10" />
                    <Circle cx="6.5" cy="14.5" r="1.5" fill={displayTab === 1 ? '#343142' : '#a19fb0'} />
                    <Path d="M16 13a2.5 2.5 0 0 1 0 3.5" strokeDasharray="1 1" />
                    <Path d="M18.5 11.5a5.5 5.5 0 0 1 0 6.5" />
                  </Svg>
                </View>
              </Animated.View>

              {/* Tab 2: Cikka Mall */}
              <Animated.View
                style={[styles.tabBtnWrap, { transform: [{ scale: tabScales[2] }] }]}
                {...tabPanResponders[2].panHandlers}
              >
                <View style={styles.tabBtn}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={displayTab === 2 ? '#343142' : '#a19fb0'} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M6 8h12l1.5 12H4.5L6 8z" />
                    <Path d="M9 10V6a3 3 0 0 1 6 0v4" />
                    <Circle cx="12" cy="14" r="1.5" fill={displayTab === 2 ? '#343142' : '#a19fb0'} />
                  </Svg>
                </View>
              </Animated.View>

              {/* Tab 3: Reward Store */}
              <Animated.View
                style={[styles.tabBtnWrap, { transform: [{ scale: tabScales[3] }] }]}
                {...tabPanResponders[3].panHandlers}
              >
                <View style={styles.tabBtn}>
                  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={displayTab === 3 ? '#343142' : '#a19fb0'} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                    <Rect x="3" y="8" width="18" height="4" rx="1" />
                    <Path d="M12 8v13" />
                    <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                    <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
                  </Svg>
                </View>
              </Animated.View>
            </View>
          </View>

        {/* Circular '+' Quick Action Button — #343142 Pill Circle */}
        <Animated.View style={{ transform: [{ scale: plusScale }] }}>
          <TouchableOpacity
            style={styles.circleActionBtn}
            onPressIn={handlePlusPressIn}
            onPressOut={handlePlusPressOut}
            activeOpacity={1}
            accessibilityLabel="Quick Actions"
          >
            <Animated.View style={{ transform: [{ rotate: plusRotate }] }}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="12" y1="5" x2="12" y2="19" />
                <Line x1="5" y1="12" x2="19" y2="12" />
              </Svg>
            </Animated.View>
          </TouchableOpacity>
        </Animated.View>
        </View>
      </Animated.View>
    </>
  );
});

const styles = StyleSheet.create({
  /* Full-Screen Blur Backdrop (#genie-backdrop from HTML) */
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 140,
  },
  navContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 150,
  },
  navInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  /* Floating Luxury Nav Bar — Bigger & More Rounded 68px Capsule Pill */
  dockPill: {
    flex: 1,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#343142',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.32,
    shadowRadius: 36,
    elevation: 10,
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
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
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
  },
  /* Circular '+' Action Button — Bigger & More Rounded 68px Circle */
  circleActionBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#343142',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.32,
    shadowRadius: 36,
    elevation: 10,
  },
  /* Quick Action Menu Card (#quick-action-menu from HTML) — Exact 68px Navbar Height & #343142 Bg */
  quickMenu: {
    position: 'absolute',
    width: 196,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#343142',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
    zIndex: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.5,
    shadowRadius: 28,
    elevation: 30,
  },
  menuItem: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 56,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  menuItemText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  menuDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  /* Genie Radial Long-Press Capsule Menu (.genie-capsule-pill from HTML) — Exact 68px Navbar Height & #343142 Bg */
  genieCapsule: {
    position: 'absolute',
    height: 68,
    borderRadius: 34,
    backgroundColor: '#343142',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    gap: 2,
    zIndex: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.5,
    shadowRadius: 28,
    elevation: 16,
  },
  genieItem: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: 68,
    height: 56,
    borderRadius: 24,
    gap: 3,
    paddingVertical: 2,
  },
  genieIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  genieItemText: {
    fontSize: 10.5,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  genieDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  genieItemHovered: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 24,
    transform: [{ scale: 1.08 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  genieItemTextHovered: {
    color: '#ffffff',
    fontWeight: '700',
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
