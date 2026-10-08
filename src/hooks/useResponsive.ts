import { useWindowDimensions, Platform, PixelRatio } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type ScreenBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface ResponsiveValues {
  /** Screen width in logical points (updates dynamically on orientation / window resize) */
  width: number;
  /** Screen height in logical points */
  height: number;
  /** Safe area insets (top, bottom, left, right) */
  insets: ReturnType<typeof useSafeAreaInsets>;
  /** Screen breakpoint category */
  breakpoint: ScreenBreakpoint;
  /** Extra-small compact phones (iPhone SE, small Androids: < 375px) */
  isXs: boolean;
  /** Standard & Plus/Max phones (iPhone 14/15/16 Pro & Max: 375px – 479px) */
  isSm: boolean;
  /** Phablets, foldables unfolded, landscape phones (480px – 767px) */
  isMd: boolean;
  /** Tablets & iPads portrait (768px – 1023px) */
  isLg: boolean;
  /** Large tablets landscape & desktop screens (>= 1024px) */
  isXl: boolean;
  /** Whether the current device/viewport is a tablet or desktop (width >= 768px) */
  isTablet: boolean;
  /** Whether the screen is currently in landscape orientation */
  isLandscape: boolean;
  /** Whether the screen is running on web desktop viewport */
  isDesktopWeb: boolean;
  /** Recommended column count for product/media grids (2 for phone, 3 for tablet portrait, 4 for tablet landscape / desktop) */
  gridColumns: number;
  /** Recommended max container width to prevent over-stretching on wide displays */
  contentMaxWidth: number | '100%';
  /** Recommended max width for modal dialogs and bottom sheets on tablets */
  modalMaxWidth: number;
  /** Responsive credit card width for HomeScreen */
  homeCardWidth: number;
  /** Linear scale helper relative to standard 390px baseline */
  scale: (size: number) => number;
  /** Moderate scale helper with clamping */
  moderateScale: (size: number, factor?: number) => number;
  /** Font scale helper respecting accessibility and device bounds */
  fontSize: (size: number) => number;
}

const BASE_WIDTH = 390;

export function useResponsive(): ResponsiveValues {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isXs = width < 375;
  const isSm = width >= 375 && width < 480;
  const isMd = width >= 480 && width < 768;
  const isLg = width >= 768 && width < 1024;
  const isXl = width >= 1024;

  const isTablet = width >= 768;
  const isLandscape = width > height;
  const isDesktopWeb = Platform.OS === 'web' && width >= 1024;

  let breakpoint: ScreenBreakpoint = 'sm';
  if (isXs) breakpoint = 'xs';
  else if (isSm) breakpoint = 'sm';
  else if (isMd) breakpoint = 'md';
  else if (isLg) breakpoint = 'lg';
  else if (isXl) breakpoint = 'xl';

  // Grid columns for adaptive layouts
  const gridColumns = isXl ? 4 : isLg ? 3 : 2;

  // Max width bounds for tablet & desktop shells
  const contentMaxWidth = isTablet ? 760 : '100%';
  const modalMaxWidth = isTablet ? 480 : Math.min(width, 480);

  // Dynamic credit card width on Home screen (clamped between 280 and 360)
  const availableHorizontalSpace = width - (insets.left + insets.right + 44);
  const homeCardWidth = isTablet
    ? 360
    : Math.min(360, Math.max(280, availableHorizontalSpace));

  // Responsive scaling utilities
  const scale = (size: number): number => {
    const ratio = width / BASE_WIDTH;
    // Bound ratio between 0.85 and 1.25 so elements don't explode or shrink excessively
    const boundedRatio = Math.min(Math.max(ratio, 0.85), 1.25);
    return Math.round(size * boundedRatio);
  };

  const moderateScale = (size: number, factor = 0.5): number => {
    const ratio = width / BASE_WIDTH;
    const boundedRatio = Math.min(Math.max(ratio, 0.85), 1.2);
    return Math.round(size + (size * boundedRatio - size) * factor);
  };

  const fontSize = (size: number): number => {
    const fontScale = PixelRatio.getFontScale();
    // Clamp font scale to prevent UI clipping when OS has extreme font sizing
    const clampedFontScale = Math.min(Math.max(fontScale, 0.9), 1.3);
    const responsiveSize = isXs ? size - 1 : isTablet ? size + 1 : size;
    return Math.round(responsiveSize * clampedFontScale);
  };

  return {
    width,
    height,
    insets,
    breakpoint,
    isXs,
    isSm,
    isMd,
    isLg,
    isXl,
    isTablet,
    isLandscape,
    isDesktopWeb,
    gridColumns,
    contentMaxWidth,
    modalMaxWidth,
    homeCardWidth,
    scale,
    moderateScale,
    fontSize,
  };
}

export default useResponsive;
