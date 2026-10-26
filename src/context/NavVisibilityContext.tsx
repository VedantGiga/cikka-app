import React, { createContext, useContext, useState, useRef, useCallback, useMemo } from 'react';
import { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';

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
  const steadyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSteadyTimer = useCallback(() => {
    if (steadyTimer.current) {
      clearTimeout(steadyTimer.current);
      steadyTimer.current = null;
    }
  }, []);

  const setNavVisibleDeduplicated = useCallback((visible: boolean) => {
    if (isNavVisibleRef.current !== visible) {
      isNavVisibleRef.current = visible;
      setIsNavVisible(visible);
    }
  }, []);

  const setForceHideNav = useCallback((hide: boolean) => {
    isForceHiddenRef.current = hide;
    setIsForceHidden(hide);
  }, []);

  const resetNavScroll = useCallback(() => {
    clearSteadyTimer();
    lastScrollY.current = 0;
    if (!isForceHiddenRef.current) {
      setNavVisibleDeduplicated(true);
    }
  }, [clearSteadyTimer, setNavVisibleDeduplicated]);

  const onScrollHandler = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isForceHiddenRef.current) return;
    const currentY = event.nativeEvent?.contentOffset?.y ?? 0;
    const diff = currentY - lastScrollY.current;

    // Ignore abnormal single-frame jump that happens on screen mount/tab switch
    if (Math.abs(diff) > 200 && currentY < 150) {
      lastScrollY.current = currentY;
      return;
    }

    // Cancel pending restore timer during active user scrolling
    if (steadyTimer.current) {
      clearSteadyTimer();
    }

    if (currentY <= 15) {
      // Reached near top — always show nav bar
      setNavVisibleDeduplicated(true);
    } else if (diff > 8 && currentY > 30) {
      // User is scrolling down — hide nav bar smoothly
      setNavVisibleDeduplicated(false);
    } else if (diff < -8) {
      // User is scrolling back up — show nav bar immediately
      setNavVisibleDeduplicated(true);
    }

    lastScrollY.current = currentY;
  }, [clearSteadyTimer, setNavVisibleDeduplicated]);

  const onScrollEndHandler = useCallback(() => {
    if (isForceHiddenRef.current) return;
    clearSteadyTimer();
    // Schedule single restore timer when scrolling has completely settled
    steadyTimer.current = setTimeout(() => {
      if (!isForceHiddenRef.current) {
        setNavVisibleDeduplicated(true);
      }
    }, 250);
  }, [clearSteadyTimer, setNavVisibleDeduplicated]);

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
    <NavVisibilityActionsContext.Provider value={actionsValue}>
      <NavVisibilityStateContext.Provider value={effectiveNavVisible}>
        {children}
      </NavVisibilityStateContext.Provider>
    </NavVisibilityActionsContext.Provider>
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
