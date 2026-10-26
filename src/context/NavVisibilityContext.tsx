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

  const resetNavScroll = useCallback(() => {
    clearSteadyTimer();
    lastScrollY.current = 0;
    if (!isForceHidden) {
      setNavVisibleDeduplicated(true);
    }
  }, [clearSteadyTimer, isForceHidden, setNavVisibleDeduplicated]);

  const onScrollHandler = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isForceHidden) return;
    const currentY = event.nativeEvent?.contentOffset?.y ?? 0;
    const diff = currentY - lastScrollY.current;

    // Ignore abnormal single-frame jump that happens on screen mount/tab switch
    if (Math.abs(diff) > 200 && currentY < 150) {
      lastScrollY.current = currentY;
      return;
    }

    // Clear any pending steady timer on active scroll motion
    clearSteadyTimer();

    if (currentY <= 15) {
      // Reached near top — always show nav bar
      setNavVisibleDeduplicated(true);
    } else if (diff > 8 && currentY > 30) {
      // User is scrolling down — hide nav bar smoothly
      setNavVisibleDeduplicated(false);

      // When user holds still (stops moving finger during scroll), bring nav bar back
      steadyTimer.current = setTimeout(() => {
        if (!isForceHidden) {
          setNavVisibleDeduplicated(true);
        }
      }, 700);
    } else if (diff < -8) {
      // User is scrolling back up — show nav bar immediately
      setNavVisibleDeduplicated(true);
    } else {
      // Motion is very subtle or hovering — arm timer to restore visibility
      steadyTimer.current = setTimeout(() => {
        if (!isForceHidden) {
          setNavVisibleDeduplicated(true);
        }
      }, 500);
    }

    lastScrollY.current = currentY;
  }, [clearSteadyTimer, isForceHidden, setNavVisibleDeduplicated]);

  const onScrollEndHandler = useCallback(() => {
    if (isForceHidden) return;
    clearSteadyTimer();
    steadyTimer.current = setTimeout(() => {
      if (!isForceHidden) {
        setNavVisibleDeduplicated(true);
      }
    }, 150);
  }, [clearSteadyTimer, isForceHidden, setNavVisibleDeduplicated]);

  const effectiveNavVisible = isForceHidden ? false : isNavVisible;

  // Stable actions reference: NEVER changes when isNavVisible updates
  const actionsValue = useMemo<NavVisibilityActionsType>(() => ({
    setNavVisible: setIsNavVisible,
    setForceHideNav: setIsForceHidden,
    resetNavScroll,
    onScrollHandler,
    onScrollEndHandler,
  }), [resetNavScroll, onScrollHandler, onScrollEndHandler]);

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
