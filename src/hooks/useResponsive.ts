import { Platform, PixelRatio } from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type ScreenBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface ResponsiveValues {
  /** Screen width in logical points (updates dynamically on orientation / window resize) */
  width: number;
  /** Screen height in logical points */
  height: number;
  /** Safe area insets (top, bottom, left, right) */
  insets: ReturnType<typeof useSafeAreaInsets>;
  /** Effective top safe padding across notch / non-notch devices */
  safeTop: number;
  /** Effective bottom safe padding across gesture bar / button bar / non-notch devices */
  safeBottom: number;
  /** Screen breakpoint category */
  breakpoint: ScreenBreakpoint;
  /** Extra-small compact phones (iPhone SE, small Androids: < 375px) */
  isXs: boolean;
  /** Standard & Plus/Max phones (iPhone 14/15/16 Pro & Max: 375px – 479px) */
  isSm: boolean;
  /** Compact height phones (iPhone SE 667px, compact Androids 640px: height < 720) */
  isCompactHeight: boolean;
  /** Short height phones (height < 780) */
  isShortPhone: boolean;
  /** Tall modern phones (Pro Max / Ultra: height >= 880) */
  isTallPhone: boolean;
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
  /** Bounded width scale factor relative to 390px baseline */
  widthRatio: number;
  /** Bounded height scale factor relative to 844px baseline */
  heightRatio: number;
  /** Linear scale helper relative to standard 390px baseline */
  scale: (size: number) => number;
  /** Vertical scale helper relative to standard 844px baseline */
  vScale: (size: number) => number;
  /** Moderate scale helper with clamping */
  moderateScale: (size: number, factor?: number) => number;
  /** Font scale helper respecting accessibility and device bounds */
  fontSize: (size: number) => number;
  /** Safe card width given total horizontal padding */
  cardWidth: (horizontalPadding?: number, maxWidth?: number) => number;
}

const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

export function useResponsive(): ResponsiveValues {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const safeTop = Math.max(insets.top, Platform.OS === 'android' ? 24 : Platform.OS === 'web' ? 12 : 20);
  const safeBottom = Math.max(insets.bottom, 12);

  const isXs = width < 375;
  const isSm = width >= 375 && width < 480;
  const isCompactHeight = height < 720;
  const isShortPhone = height < 780;
  const isTallPhone = height >= 880;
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

  // Bounded scale ratios relative to 390x844 baseline so every phone keeps identical proportions
  const widthRatio = Math.min(Math.max(width / BASE_WIDTH, 0.82), 1.2);
  const heightRatio = Math.min(Math.max(height / BASE_HEIGHT, 0.78), 1.15);

  // Dynamic credit card width on Home screen (clamped cleanly for 320px–440px+ phones)
  const availableHorizontalSpace = width - (insets.left + insets.right + (isXs ? 32 : 44));
  const homeCardWidth = isTablet
    ? 360
    : Math.min(400, Math.max(264, availableHorizontalSpace));

  // Responsive scaling utilities
  const scale = (size: number): number => {
    return Math.round(size * widthRatio);
  };

  const vScale = (size: number): number => {
    return Math.round(size * heightRatio);
  };

  const moderateScale = (size: number, factor = 0.5): number => {
    return Math.round(size + (size * widthRatio - size) * factor);
  };

  const fontSize = (size: number): number => {
    const fontScale = PixelRatio.getFontScale();
    // Clamp font scale to prevent UI clipping when OS has extreme font sizing
    const clampedFontScale = Math.min(Math.max(fontScale, 0.9), 1.25);
    const responsiveSize = isXs ? size * Math.max(0.88, width / BASE_WIDTH) : isTablet ? size + 1 : size;
    return Math.round(responsiveSize * clampedFontScale);
  };

  const cardWidth = (horizontalPadding = 32, maxWidth = 440): number => {
    const usable = width - insets.left - insets.right - horizontalPadding;
    return Math.min(maxWidth, Math.max(240, usable));
  };

  return {
    width,
    height,
    insets,
    safeTop,
    safeBottom,
    breakpoint,
    isXs,
    isSm,
    isCompactHeight,
    isShortPhone,
    isTallPhone,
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
    widthRatio,
    heightRatio,
    scale,
    vScale,
    moderateScale,
    fontSize,
    cardWidth,
  };
}

export default useResponsive;
