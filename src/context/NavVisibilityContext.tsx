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

  const setNavVisibleDeduplicated = useCallback((visible: boolean) => {
    if (isNavVisibleRef.current !== visible) {
      isNavVisibleRef.current = visible;
      setIsNavVisible(visible);
    }
  }, []);

  const resetNavScroll = useCallback(() => {
    lastScrollY.current = 0;
    if (!isForceHidden) {
      setNavVisibleDeduplicated(true);
    }
  }, [isForceHidden, setNavVisibleDeduplicated]);

  const onScrollHandler = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isForceHidden) return;
    const currentY = event.nativeEvent?.contentOffset?.y ?? 0;
    const diff = currentY - lastScrollY.current;

    // Ignore abnormal single-frame jump that happens on screen mount/tab switch
    if (Math.abs(diff) > 200 && currentY < 150) {
      lastScrollY.current = currentY;
      return;
    }

    if (currentY <= 15) {
      // Reached near top — always show nav bar
      setNavVisibleDeduplicated(true);
    } else if (diff > 5 && currentY > 30) {
      // User is scrolling down with intent — hide nav bar smoothly
      setNavVisibleDeduplicated(false);
    } else if (diff < -8) {
      // User is scrolling back up — show nav bar immediately
      setNavVisibleDeduplicated(true);
    }

    lastScrollY.current = currentY;
  }, [isForceHidden, setNavVisibleDeduplicated]);

  const onScrollEndHandler = useCallback(() => {
    // When scroll finishes, keep current visibility state steady without abrupt timer popping
  }, []);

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
