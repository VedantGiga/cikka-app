import React, { createContext, useContext, useState, useRef, useCallback, useMemo } from 'react';
import { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Easing, SharedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

/**
 * PERF: UI-thread driver for the floating nav's show/hide animation.
 * Scroll-driven visibility changes start the animation directly from the scroll handler, so the
 * nav reacts on the very next frame instead of waiting for a React re-render + effect while a heavy
 * screen keeps the JS thread busy. `blocked` mirrors external hide reasons (e.g. Add Card sheet).
 */
export interface NavAnimDriver {
  progress: SharedValue<number>;
  target: number;
  blocked: boolean;
  /**
   * PERF: which tab layer is on screen (0 home, 1 pay, 2 mall, 3 rewards, 4 profile).
   * The bottom-nav tap writes it on the UI thread so the page swaps in the same frame as the
   * pill; the tabs layout keeps it in sync with React state for every other kind of switch.
   */
  visibleTab: SharedValue<number>;
  /** Bitmask of tab layers that are mounted (bit i = layer i); taps only swap to mounted layers. */
  mountedMask: SharedValue<number>;
}
export const NAV_VISIBILITY_TIMING = { duration: 220, easing: Easing.bezier(0.4, 0, 0.2, 1) };
// Reveal: soft, well-damped spring so the dock glides up from below and eases to rest (no hard stop).
export const NAV_REVEAL_SPRING = { damping: 24, stiffness: 120, mass: 1, overshootClamping: true };
export const driveNavTo = (driver: NavAnimDriver, target: number) => {
  if (driver.target === target) return;
  driver.target = target;
  driver.progress.value = target === 1 ? withSpring(1, NAV_REVEAL_SPRING) : withTiming(0, NAV_VISIBILITY_TIMING);
};
export const replayNavReveal = (driver: NavAnimDriver | null) => {
  if (!driver || driver.blocked) return;
  driver.target = 1;
  driver.progress.value = 0;
  driver.progress.value = withSpring(1, NAV_REVEAL_SPRING);
};
const NavAnimDriverContext = createContext<NavAnimDriver | null>(null);
export const useNavAnimDriver = () => useContext(NavAnimDriverContext);

interface NavVisibilityActionsType {
  setNavVisible: (visible: boolean) => void;
  setForceHideNav: (hide: boolean) => void;
  resetNavScroll: () => void;
  onScrollHandler: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onScrollEndHandler: () => void;
}

interface NavVisibilityContextType extends NavVisibilityActionsType {
  isNavVisible: boolean;
}

const NavVisibilityStateContext = createContext<boolean>(true);
const NavVisibilityActionsContext = createContext<NavVisibilityActionsType>({
  setNavVisible: () => {},
  setForceHideNav: () => {},
  resetNavScroll: () => {},
  onScrollHandler: () => {},
  onScrollEndHandler: () => {},
});

export const NavVisibilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isNavVisible, setIsNavVisible] = useState(true);
  const [isForceHidden, setIsForceHidden] = useState(false);
  const isNavVisibleRef = useRef(true);
  const isForceHiddenRef = useRef(false);
  const lastScrollY = useRef(0);
  const accumulatedDownScroll = useRef(0);
  const accumulatedUpScroll = useRef(0);
  const lastVisibilityToggleTime = useRef(0);

  const navProgress = useSharedValue(1);
  const visibleTab = useSharedValue(0);
  const mountedMask = useSharedValue(0);
  const driverRef = useRef<NavAnimDriver | null>(null);
  if (!driverRef.current) {
    driverRef.current = { progress: navProgress, target: 1, blocked: false, visibleTab, mountedMask };
  }
  const syncDriver = useCallback(() => {
    const d = driverRef.current!;
    const show = !d.blocked && !isForceHiddenRef.current && isNavVisibleRef.current;
    driveNavTo(d, show ? 1 : 0);
  }, []);

  const setNavVisibleDeduplicated = useCallback((visible: boolean) => {
    if (isNavVisibleRef.current !== visible) {
      isNavVisibleRef.current = visible;
      lastVisibilityToggleTime.current = Date.now();
      syncDriver(); // start the 120fps slide immediately on the UI thread
      // Defer React pointerEvents state update so active scrolling never drops a frame
      React.startTransition(() => {
        setIsNavVisible(visible);
      });
    }
  }, [syncDriver]);

  const setForceHideNav = useCallback((hide: boolean) => {
    isForceHiddenRef.current = hide;
    syncDriver();
    setIsForceHidden(hide);
  }, [syncDriver]);

  const resetNavScroll = useCallback(() => {
    lastScrollY.current = 0;
    accumulatedDownScroll.current = 0;
    accumulatedUpScroll.current = 0;
    if (!isForceHiddenRef.current) {
      setNavVisibleDeduplicated(true);
    }
  }, [setNavVisibleDeduplicated]);

  const onScrollHandler = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isForceHiddenRef.current) return;
    const currentY = event.nativeEvent?.contentOffset?.y ?? 0;
    const prevY = lastScrollY.current;
    const diff = currentY - prevY;
    lastScrollY.current = currentY;

    // 1. SAFE TOP ZONE (currentY <= 70):
    // Near or at the top (including pull-down / negative rubber-band overscroll):
    // Lock navbar VISIBLE immediately. Downward diffs can NEVER hide the navbar in this zone.
    if (currentY <= 70) {
      accumulatedDownScroll.current = 0;
      accumulatedUpScroll.current = 0;
      setNavVisibleDeduplicated(true);
      return;
    }

    // 2. Ignore overscroll rebound settling artifacts from the top (e.g. spring returning from negative Y)
    if (prevY <= 60 && diff > 0) {
      return;
    }

    // 3. Transition Cooldown: Allow in-flight transition (260ms) to run smoothly without
    // micro-reversal jitter from finger liftoff or momentary touch tremors
    const timeSinceToggle = Date.now() - lastVisibilityToggleTime.current;
    const isCooldownActive = timeSinceToggle < 260;

    // 4. User is scrolling UP (diff < 0):
    if (diff < 0) {
      accumulatedDownScroll.current = 0;
      accumulatedUpScroll.current += Math.abs(diff);

      // Fast swipe or sustained upward scroll: immediately show navbar smoothly
      if (accumulatedUpScroll.current > 24 || diff < -25) {
        if (!isNavVisibleRef.current && (!isCooldownActive || accumulatedUpScroll.current > 50)) {
          setNavVisibleDeduplicated(true);
        }
      }
    }
    // 5. User is scrolling DOWN (diff > 0):
    else if (diff > 0) {
      accumulatedUpScroll.current = 0;
      accumulatedDownScroll.current += diff;

      // Only hide after an intentional, sustained downward scroll well past the top safe zone
      // (Requires at least 48px of cumulative downward motion and currentY > 70)
      if (accumulatedDownScroll.current > 48 && currentY > 70) {
        if (isNavVisibleRef.current && (!isCooldownActive || accumulatedDownScroll.current > 80)) {
          setNavVisibleDeduplicated(false);
        }
      }
    }
  }, [setNavVisibleDeduplicated]);

  const onScrollEndHandler = useCallback(() => {
    if (isForceHiddenRef.current) return;
    accumulatedDownScroll.current = 0;
    accumulatedUpScroll.current = 0;

    // Whenever scroll velocity drops to 0 near top, lock navbar visible
    if (lastScrollY.current <= 70) {
      setNavVisibleDeduplicated(true);
    }
  }, [setNavVisibleDeduplicated]);

  const effectiveNavVisible = isForceHidden ? false : isNavVisible;

  // Stable actions reference: NEVER changes when isNavVisible or isForceHidden updates
  const actionsValue = useMemo<NavVisibilityActionsType>(() => ({
    setNavVisible: setNavVisibleDeduplicated,
    setForceHideNav,
    resetNavScroll,
    onScrollHandler,
    onScrollEndHandler,
  }), [setNavVisibleDeduplicated, setForceHideNav, resetNavScroll, onScrollHandler, onScrollEndHandler]);

  return (
    <NavAnimDriverContext.Provider value={driverRef.current}>
      <NavVisibilityActionsContext.Provider value={actionsValue}>
        <NavVisibilityStateContext.Provider value={effectiveNavVisible}>
          {children}
        </NavVisibilityStateContext.Provider>
      </NavVisibilityActionsContext.Provider>
    </NavAnimDriverContext.Provider>
  );
};

/**
 * Use when a component only needs scroll event listeners without subscribing to visibility changes.
 * Does NOT trigger re-renders when bottom nav shows or hides!
 */
export const useNavScrollHandlers = () => useContext(NavVisibilityActionsContext);

/**
 * Full hook providing both visibility state and actions.
 */
export const useNavVisibility = (): NavVisibilityContextType => {
  const isNavVisible = useContext(NavVisibilityStateContext);
  const actions = useContext(NavVisibilityActionsContext);
  return {
    isNavVisible,
    ...actions,
  };
};
