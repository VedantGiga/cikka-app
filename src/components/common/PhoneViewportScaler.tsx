import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView as RNKeyboardAvoidingView,
  KeyboardAvoidingViewProps,
  KeyboardEvent,
  LayoutAnimation,
  LayoutChangeEvent,
  Modal as RNModal,
  ModalProps,
  Platform,
  ScaledSize,
  StyleSheet,
  View,
  useWindowDimensions as useRNWindowDimensions,
} from 'react-native';
import {
  EdgeInsets,
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

/**
 * Reference phone viewport: iPhone 16 Pro Max (logical points).
 * Every smaller phone scales down uniformly to preserve the exact same visual ratio,
 * spacing, typography, card proportions, and single-row pills as iPhone 16 Pro Max.
 */
export const REF_PHONE_WIDTH = 440;
export const REF_PHONE_HEIGHT = 956;
const MIN_SCALE = 0.65;
const PHONE_MAX_WIDTH = 560;

export interface PhoneViewportState {
  scale: number;
  isScaled: boolean;
  realWidth: number;
  realHeight: number;
  virtualWidth: number;
  virtualHeight: number;
  fontScale: number;
  pixelRatio: number;
  scaledInsets: EdgeInsets;
}

const DEFAULT_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

const PhoneViewportContext = createContext<PhoneViewportState | null>(null);

function computeViewport(
  realWidth: number,
  realHeight: number,
  pixelRatio: number,
  fontScale: number,
  rawInsets: EdgeInsets
): PhoneViewportState {
  const safeW = realWidth > 0 ? realWidth : REF_PHONE_WIDTH;
  const safeH = realHeight > 0 ? realHeight : REF_PHONE_HEIGHT;
  const minDim = Math.min(safeW, safeH);
  const isPhonePortrait = safeW < PHONE_MAX_WIDTH && minDim < PHONE_MAX_WIDTH;

  const scale =
    isPhonePortrait && safeW < REF_PHONE_WIDTH
      ? Math.max(MIN_SCALE, safeW / REF_PHONE_WIDTH)
      : 1;
  const isScaled = scale < 0.999;

  const virtualWidth = isScaled ? safeW / scale : safeW;
  const virtualHeight = isScaled ? safeH / scale : safeH;

  const scaledInsets: EdgeInsets = isScaled
    ? {
        top: rawInsets.top / scale,
        right: rawInsets.right / scale,
        bottom: rawInsets.bottom / scale,
        left: rawInsets.left / scale,
      }
    : rawInsets;

  return {
    scale,
    isScaled,
    realWidth: safeW,
    realHeight: safeH,
    virtualWidth,
    virtualHeight,
    fontScale,
    pixelRatio,
    scaledInsets,
  };
}

/**
 * Returns the virtual viewport dimensions inside PhoneViewportScaler (always 440px wide
 * on phones < 440px, matching iPhone 16 Pro Max 1:1). On tablets/desktop/440px+, returns
 * exact native window dimensions.
 */
export function useScaledWindowDimensions(): ScaledSize {
  const raw = useRNWindowDimensions();
  const ctx = useContext(PhoneViewportContext);
  if (ctx) {
    return {
      width: ctx.virtualWidth,
      height: ctx.virtualHeight,
      scale: ctx.pixelRatio,
      fontScale: ctx.fontScale,
    };
  }
  const minDim = Math.min(raw.width || REF_PHONE_WIDTH, raw.height || REF_PHONE_HEIGHT);
  const isPhone = raw.width > 0 && raw.width < REF_PHONE_WIDTH && minDim < PHONE_MAX_WIDTH;
  if (!isPhone) return raw;
  const s = Math.max(MIN_SCALE, raw.width / REF_PHONE_WIDTH);
  return {
    width: raw.width / s,
    height: raw.height / s,
    scale: raw.scale,
    fontScale: raw.fontScale,
  };
}

/**
 * Ref holding the current UI scale (1 on normal phones, <1 on narrow phones). Keyboard events report the keyboard
 * height in real pixels, but inside the scaled canvas layout values are virtual units, so divide by this.
 */
export function useViewportScaleRef() {
  const ctx = useContext(PhoneViewportContext);
  const ref = React.useRef(1);
  ref.current = ctx?.scale || 1;
  return ref;
}

export function usePhoneViewport(): PhoneViewportState {
  const ctx = useContext(PhoneViewportContext);
  const raw = useRNWindowDimensions();
  const insets = useSafeAreaInsets();
  if (ctx) return ctx;
  return computeViewport(raw.width, raw.height, raw.scale, raw.fontScale, insets);
}

/**
 * Root viewport scaler mounted inside SafeAreaProvider.
 * On phones narrower than iPhone 16 Pro Max (440pt), uniformly scales the entire UI
 * from a 440pt-wide canvas to fill 100% edge-to-edge with zero clipping or wrapping drift.
 */
export const PhoneViewportScaler: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const raw = useRNWindowDimensions();
  const rawInsets = useSafeAreaInsets();
  const safeFrame = useSafeAreaFrame();
  const [layoutSize, setLayoutSize] = useState<{ width: number; height: number } | null>(null);

  const handleOuterLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    setLayoutSize((prev) => {
      if (prev && Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5) {
        return prev;
      }
      return { width, height };
    });
  }, []);

  // On Android devices with a 3-button / 2-button system navigation bar,
  // Dimensions.get('window').height excludes the navigation bar even in edge-to-edge mode,
  // whereas SafeAreaProvider / flex:1 root fills the full screen behind the translucent/transparent bar.
  // Using SafeAreaFrame + onLayout ensures the scaled canvas always covers 100% of the screen
  // with no black gap above the system navigation bar.
  const effectiveWidth =
    layoutSize && layoutSize.width > 0
      ? layoutSize.width
      : safeFrame.width > 0
        ? safeFrame.width
        : raw.width;
  const effectiveHeight =
    layoutSize && layoutSize.height > 0
      ? layoutSize.height
      : safeFrame.height > 0
        ? safeFrame.height
        : raw.height;

  const state = useMemo(
    () =>
      computeViewport(
        effectiveWidth,
        effectiveHeight,
        raw.scale,
        raw.fontScale,
        rawInsets || DEFAULT_INSETS
      ),
    [effectiveWidth, effectiveHeight, raw.scale, raw.fontScale, rawInsets]
  );

  const scaledFrame = useMemo(
    () => ({ x: 0, y: 0, width: state.virtualWidth, height: state.virtualHeight }),
    [state.virtualWidth, state.virtualHeight]
  );

  if (!state.isScaled) {
    return (
      <PhoneViewportContext.Provider value={state}>
        {children}
      </PhoneViewportContext.Provider>
    );
  }

  const tx = (state.realWidth - state.virtualWidth) / 2;
  const ty = (state.realHeight - state.virtualHeight) / 2;

  return (
    <PhoneViewportContext.Provider value={state}>
      <View
        style={styles.outerShell}
        onLayout={handleOuterLayout}
      >
        <View
          style={{
            width: state.virtualWidth,
            height: state.virtualHeight,
            transform: [
              { translateX: tx },
              { translateY: ty },
              { scale: state.scale },
            ],
          }}
        >
          <SafeAreaFrameContext.Provider value={scaledFrame}>
            <SafeAreaInsetsContext.Provider value={state.scaledInsets}>
              {children}
            </SafeAreaInsetsContext.Provider>
          </SafeAreaFrameContext.Provider>
        </View>
      </View>
    </PhoneViewportContext.Provider>
  );
};

/**
 * Scales children rendered inside React Native <Modal> portals (which mount outside
 * the root view hierarchy on iOS, Android, and Web).
 * Zero overhead when scale === 1 (iPhone 16 Pro Max, tablets, desktop).
 */
export const PhoneModalScaler: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ctx = useContext(PhoneViewportContext);
  const raw = useRNWindowDimensions();
  const rawInsets = useSafeAreaInsets();
  const safeFrame = useSafeAreaFrame();
  const [layoutSize, setLayoutSize] = useState<{ width: number; height: number } | null>(null);

  const handleModalLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width <= 0 || height <= 0) return;
    setLayoutSize((prev) => {
      if (prev && Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5) {
        return prev;
      }
      return { width, height };
    });
  }, []);

  const state = useMemo(() => {
    const w =
      layoutSize && layoutSize.width > 0
        ? layoutSize.width
        : ctx
          ? ctx.realWidth
          : safeFrame.width > 0
            ? safeFrame.width
            : raw.width;
    const h =
      layoutSize && layoutSize.height > 0
        ? layoutSize.height
        : ctx
          ? ctx.realHeight
          : safeFrame.height > 0
            ? safeFrame.height
            : raw.height;
    return computeViewport(
      w,
      h,
      ctx?.pixelRatio ?? raw.scale,
      ctx?.fontScale ?? raw.fontScale,
      rawInsets || DEFAULT_INSETS
    );
  }, [ctx, layoutSize, safeFrame.width, safeFrame.height, raw.width, raw.height, raw.scale, raw.fontScale, rawInsets]);

  const scaledFrame = useMemo(
    () => ({ x: 0, y: 0, width: state.virtualWidth, height: state.virtualHeight }),
    [state.virtualWidth, state.virtualHeight]
  );

  if (!state.isScaled) {
    return <>{children}</>;
  }

  const tx = (state.realWidth - state.virtualWidth) / 2;
  const ty = (state.realHeight - state.virtualHeight) / 2;

  return (
    <PhoneViewportContext.Provider value={state}>
      <View
        style={styles.modalOuter}
        onLayout={handleModalLayout}
        pointerEvents="box-none"
      >
        <View
          pointerEvents="box-none"
          style={[
            styles.modalScaled,
            {
              width: state.virtualWidth,
              height: state.virtualHeight,
              transform: [
                { translateX: tx },
                { translateY: ty },
                { scale: state.scale },
              ],
            },
          ]}
        >
          <SafeAreaFrameContext.Provider value={scaledFrame}>
            <SafeAreaInsetsContext.Provider value={state.scaledInsets}>
              {children}
            </SafeAreaInsetsContext.Provider>
          </SafeAreaFrameContext.Provider>
        </View>
      </View>
    </PhoneViewportContext.Provider>
  );
};

/**
 * Drop-in replacement for React Native's <Modal> that uniformly scales modal portals
 * to match the iPhone 16 Pro Max (440pt) reference width on every smaller phone.
 * Renders directly with zero wrapper overhead on 440pt+, tablets, and desktop.
 */
export const ScaledModal: React.FC<ModalProps> = ({ children, ...props }) => {
  // Android: always draw behind the status AND navigation bar (navigationBarTranslucent requires
  // statusBarTranslucent). Otherwise a sheet stops above the 3-button bar and leaves a black/void strip.
  const androidBars =
    Platform.OS === 'android'
      ? { statusBarTranslucent: props.statusBarTranslucent ?? true, navigationBarTranslucent: props.navigationBarTranslucent ?? true }
      : null;
  return (
    <RNModal {...props} {...androidBars}>
      <PhoneModalScaler>{children}</PhoneModalScaler>
    </RNModal>
  );
};

/**
 * Drop-in replacement for React Native's <KeyboardAvoidingView> inside PhoneViewportScaler.
 *
 * React Native's KeyboardAvoidingView computes `frame.y + frame.height - keyboard.screenY`,
 * which mixes the scaled canvas's virtual height (e.g. ~952pt) with iOS's real screenY
 * (e.g. ~540pt) — adding ~70-100pt of excess bottom padding (visible as a black gap above the
 * keyboard that clips content). When scaled on iOS with behavior="padding", this converts the
 * real keyboard overlap into virtual coordinates (`overlapReal / scale`) so content sits flush
 * above the keyboard.
 */
export const ScaledKeyboardAvoidingView: React.FC<KeyboardAvoidingViewProps> = ({
  behavior,
  enabled = true,
  keyboardVerticalOffset = 0,
  style,
  children,
  ...rest
}) => {
  const { scale, isScaled, realHeight } = usePhoneViewport();
  const [bottomPad, setBottomPad] = useState(0);

  const useScaledIosPadding =
    Platform.OS === 'ios' && isScaled && behavior === 'padding' && enabled;

  useEffect(() => {
    if (!useScaledIosPadding) {
      setBottomPad(0);
      return;
    }

    const animateNext = (e?: KeyboardEvent, fallbackDuration = 250) => {
      const duration =
        typeof e?.duration === 'number' && e.duration > 10 ? e.duration : fallbackDuration;
      const easingType =
        (e?.easing && (LayoutAnimation.Types as Record<string, any>)[e.easing]) ||
        LayoutAnimation.Types.keyboard;
      LayoutAnimation.configureNext({
        duration,
        update: { duration, type: easingType },
      });
    };

    const handleFrameChange = (e: KeyboardEvent) => {
      const end = e?.endCoordinates;
      if (!end) return;
      const overlapReal =
        end.screenY >= realHeight - 1 || end.height <= 0
          ? 0
          : Math.max(0, Math.min(end.height, realHeight - end.screenY));
      const nextPad = overlapReal > 0 ? Math.max(0, overlapReal / scale) : 0;
      animateNext(e, 250);
      setBottomPad(nextPad);
    };

    const handleHide = (e?: KeyboardEvent) => {
      animateNext(e, 220);
      setBottomPad(0);
    };

    const subChange = Keyboard.addListener('keyboardWillChangeFrame', handleFrameChange);
    const subHide = Keyboard.addListener('keyboardWillHide', handleHide);
    const subDidHide = Keyboard.addListener('keyboardDidHide', () => setBottomPad(0));

    return () => {
      subChange.remove();
      subHide.remove();
      subDidHide.remove();
    };
  }, [useScaledIosPadding, realHeight, scale]);

  if (!useScaledIosPadding) {
    return (
      <RNKeyboardAvoidingView
        behavior={behavior}
        enabled={enabled}
        keyboardVerticalOffset={keyboardVerticalOffset}
        style={style}
        {...rest}
      >
        {children}
      </RNKeyboardAvoidingView>
    );
  }

  return (
    <View style={[style, { paddingBottom: bottomPad }]} {...rest}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  outerShell: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#09090B',
    ...(Platform.OS === 'web' ? ({ flexShrink: 0 } as any) : null),
  },
  modalOuter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    // visible: sheet "skirts" (bottom:-N filler under a sheet) may paint into the nav-bar area
    // on devices where the dialog content frame is shorter than the physical window.
    overflow: 'visible',
  },
  modalScaled: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: 'transparent',
  },
});

export default PhoneViewportScaler;
