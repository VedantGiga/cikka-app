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
  const lastScrollY = useRef(0);
  const scrollStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetNavScroll = useCallback(() => {
    if (scrollStopTimer.current) {
      clearTimeout(scrollStopTimer.current);
    }
    lastScrollY.current = 0;
    if (!isForceHidden) {
      setIsNavVisible(true);
    }
  }, [isForceHidden]);

  const onScrollHandler = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isForceHidden) return;
    const currentY = event.nativeEvent?.contentOffset?.y ?? 0;
    const diff = currentY - lastScrollY.current;

    // Reset the "stopped scrolling" timer
    if (scrollStopTimer.current) {
      clearTimeout(scrollStopTimer.current);
    }

    // Ignore abnormal single-frame jump that happens on screen mount/tab switch
    if (Math.abs(diff) > 200 && currentY < 150) {
      lastScrollY.current = currentY;
      return;
    }

    if (currentY <= 10) {
      // Reached near top — always show nav bar
      setIsNavVisible(true);
    } else if (diff > 2 && currentY > 15) {
      // User is scrolling down — hide the nav bar smoothly
      setIsNavVisible(false);
    } else if (diff < -3) {
      // User is scrolling other ways (scrolling back up) — show the nav bar immediately
      setIsNavVisible(true);
    }

    lastScrollY.current = currentY;

    // When user holds or stops scrolling, automatically restore nav bar after a brief delay
    scrollStopTimer.current = setTimeout(() => {
      if (!isForceHidden) {
        setIsNavVisible(true);
      }
    }, 500);
  }, [isForceHidden]);

  const onScrollEndHandler = useCallback(() => {
    if (isForceHidden) return;
    if (scrollStopTimer.current) {
      clearTimeout(scrollStopTimer.current);
    }
    // When scroll drag or momentum finishes, restore nav bar
    scrollStopTimer.current = setTimeout(() => {
      if (!isForceHidden) {
        setIsNavVisible(true);
      }
    }, 400);
  }, [isForceHidden]);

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
