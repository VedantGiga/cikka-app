import { useWindowDimensions, Platform } from 'react-native';

export function useResponsiveLayout() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const isPhone = windowWidth < 520;
  const isTablet = windowWidth >= 520 && windowWidth < 900;
  const isDesktop = windowWidth >= 900;

  return {
    windowWidth,
    windowHeight,
    appWidth: windowWidth,
    appHeight: windowHeight,
    isPhone,
    isTablet,
    isDesktop,
    isWeb: Platform.OS === 'web',
  };
}
