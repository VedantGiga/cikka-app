import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import { NativeSyntheticEvent, NativeScrollEvent } from 'react-native';

interface NavVisibilityContextType {
  isNavVisible: boolean;
  setNavVisible: (visible: boolean) => void;
  setForceHideNav: (hide: boolean) => void;
  resetNavScroll: () => void;
  onScrollHandler: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onScrollEndHandler: () => void;
}

const NavVisibilityContext = createContext<NavVisibilityContextType>({
  isNavVisible: true,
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
    } else if (diff > 4 && currentY > 25) {
      // User is scrolling down — hide nav bar smoothly
      setNavVisibleDeduplicated(false);

      // When user holds still (stops moving finger during scroll), bring nav bar back
      steadyTimer.current = setTimeout(() => {
        if (!isForceHidden) {
          setNavVisibleDeduplicated(true);
        }
      }, 600);
    } else if (diff < -6) {
      // User is scrolling back up — show nav bar immediately
      setNavVisibleDeduplicated(true);
    } else {
      // Motion is very subtle or hovering — arm timer to restore visibility
      steadyTimer.current = setTimeout(() => {
        if (!isForceHidden) {
          setNavVisibleDeduplicated(true);
        }
      }, 450);
    }

    lastScrollY.current = currentY;
  }, [clearSteadyTimer, isForceHidden, setNavVisibleDeduplicated]);

  const onScrollEndHandler = useCallback(() => {
    if (isForceHidden) return;
    clearSteadyTimer();
    // When scroll finishes (finger released / momentum ends and steady), bring nav bar back smoothly
    steadyTimer.current = setTimeout(() => {
      if (!isForceHidden) {
        setNavVisibleDeduplicated(true);
      }
    }, 150);
  }, [clearSteadyTimer, isForceHidden, setNavVisibleDeduplicated]);

  const effectiveNavVisible = isForceHidden ? false : isNavVisible;

  return (
    <NavVisibilityContext.Provider
      value={{
        isNavVisible: effectiveNavVisible,
        setNavVisible: setIsNavVisible,
        setForceHideNav: setIsForceHidden,
        resetNavScroll,
        onScrollHandler,
        onScrollEndHandler,
      }}
    >
      {children}
    </NavVisibilityContext.Provider>
  );
};

export const useNavVisibility = () => useContext(NavVisibilityContext);
