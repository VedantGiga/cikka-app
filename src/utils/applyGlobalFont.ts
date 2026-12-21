import React from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet, Platform, TouchableOpacity as RNTouchableOpacity, Pressable as RNPressable, TouchableHighlight as RNTouchableHighlight } from 'react-native';
import * as jsxDevRuntime from 'react/jsx-dev-runtime';
import * as jsxRuntime from 'react/jsx-runtime';

/**
 * Universal font family resolver for Inter.
 * Ensures system fonts (Roboto, San Francisco, monospace, Courier, Menlo, Arial, etc.)
 * are completely eliminated and mapped to their exact Inter font weight counterpart.
 */
export const resolveInterFont = (fontWeight?: string | number, currentFont?: string): string => {
  if (fontWeight !== undefined && fontWeight !== null && String(fontWeight).trim() !== '') {
    const weight = String(fontWeight).toLowerCase().trim();
    switch (weight) {
      case '100':
      case '200':
      case '300':
      case 'light':
      case 'ultralight':
      case 'thin':
        return 'Inter_300Light';
      case '500':
      case 'medium':
        return 'Inter_500Medium';
      case '600':
      case 'semibold':
      case 'semi-bold':
        return 'Inter_600SemiBold';
      case '700':
      case 'bold':
        return 'Inter_700Bold';
      case '800':
      case 'extrabold':
      case 'extra-bold':
      case 'heavy':
        return 'Inter_800ExtraBold';
      case '900':
      case 'black':
        return 'Inter_900Black';
      default:
        return 'Inter_400Regular';
    }
  }

  if (currentFont) {
    const fontLower = currentFont.toLowerCase();
    if (fontLower.includes('300') || fontLower.includes('light')) return 'Inter_300Light';
    if (fontLower.includes('500') || fontLower.includes('medium')) return 'Inter_500Medium';
    if (fontLower.includes('600') || fontLower.includes('semibold') || fontLower.includes('semi-bold')) return 'Inter_600SemiBold';
    if (fontLower.includes('800') || fontLower.includes('extrabold') || fontLower.includes('extra-bold')) return 'Inter_800ExtraBold';
    if (fontLower.includes('900') || fontLower.includes('black')) return 'Inter_900Black';
    if (fontLower.includes('700') || fontLower.includes('bold')) return 'Inter_700Bold';
    if (fontLower.includes('regular') || fontLower.includes('400')) return 'Inter_400Regular';
  }

  return 'Inter_400Regular';
};

/**
 * Resolves standard CSS numeric/keyword font-weight for Web rendering.
 */
export const resolveWebFontWeight = (fontWeight?: string | number, currentFont?: string): any => {
  if (fontWeight !== undefined && fontWeight !== null && String(fontWeight).trim() !== '') {
    const weight = String(fontWeight).toLowerCase().trim();
    switch (weight) {
      case '100':
      case '200':
      case '300':
      case 'light':
      case 'ultralight':
      case 'thin':
        return '300';
      case '500':
      case 'medium':
        return '500';
      case '600':
      case 'semibold':
      case 'semi-bold':
        return '600';
      case '700':
      case 'bold':
        return '700';
      case '800':
      case 'extrabold':
      case 'extra-bold':
      case 'heavy':
        return '800';
      case '900':
      case 'black':
        return '900';
      default:
        return '400';
    }
  }

  if (currentFont) {
    const fontLower = currentFont.toLowerCase();
    if (fontLower.includes('300') || fontLower.includes('light')) return '300';
    if (fontLower.includes('500') || fontLower.includes('medium')) return '500';
    if (fontLower.includes('600') || fontLower.includes('semibold') || fontLower.includes('semi-bold')) return '600';
    if (fontLower.includes('800') || fontLower.includes('extrabold') || fontLower.includes('extra-bold')) return '800';
    if (fontLower.includes('900') || fontLower.includes('black')) return '900';
    if (fontLower.includes('700') || fontLower.includes('bold')) return '700';
    if (fontLower.includes('regular') || fontLower.includes('400')) return '400';
  }

  return '400';
};

/**
 * Normalizes style objects to guarantee Inter font family and proper font weight across platforms.
 */
// PERF: patchStyle runs for EVERY <Text>/<TextInput> on EVERY render (via the JSX patch below).
// Most texts pass the same StyleSheet object each render, so we memoize the result per style
// object. Output is byte-for-byte identical to the uncached version; we just skip re-flattening.
const patchedStyleCache = new WeakMap<object, any>();
const EMPTY_NATIVE_STYLE = { fontFamily: 'Inter_400Regular' };
const arrayStyleCache = new WeakMap<object, any>();
const FALSY_KEY = {};
const ARRAY_END_KEYS = [{}, {}, {}, {}, {}];

export const patchStyle = (style: any): any => {
  if (!style && Platform.OS !== 'web') {
    return EMPTY_NATIVE_STYLE;
  }
  if (style && typeof style === 'object' && !Array.isArray(style)) {
    const cached = patchedStyleCache.get(style);
    if (cached !== undefined) return cached;
    const result = patchStyleUncached(style);
    patchedStyleCache.set(style, result);
    return result;
  }
  // Arrays like [styles.a, styles.b] or [styles.a, cond && styles.b]: the array itself is new each
  // render but its members are stable StyleSheet objects, so cache by member identity.
  if (Array.isArray(style) && style.length > 0 && style.length <= 4) {
    let node: any = arrayStyleCache;
    for (let i = 0; i < style.length; i++) {
      const el = style[i];
      const key = el ? el : FALSY_KEY;
      if (typeof key !== 'object') return patchStyleUncached(style); // numbers etc.: no caching
      if (Array.isArray(key)) return patchStyleUncached(style);
      let next = node.get(key);
      if (!next) {
        next = new WeakMap();
        node.set(key, next);
      }
      node = next;
    }
    const lenKey = ARRAY_END_KEYS[style.length];
    const cached = node.get(lenKey);
    if (cached !== undefined) return cached;
    const result = patchStyleUncached(style);
    node.set(lenKey, result);
    return result;
  }
  return patchStyleUncached(style);
};

const patchStyleUncached = (style: any): any => {
  if (!style) {
    return Platform.OS === 'web'
      ? { fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif' }
      : { fontFamily: 'Inter_400Regular' };
  }

  const flattened = StyleSheet.flatten(style);
  if (!flattened || typeof flattened !== 'object') {
    return Platform.OS === 'web'
      ? { fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif' }
      : { fontFamily: 'Inter_400Regular' };
  }

  if (Platform.OS === 'web') {
    const webWeight = resolveWebFontWeight(flattened.fontWeight, flattened.fontFamily);
    return {
      ...flattened,
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
      fontWeight: webWeight,
    };
  }

  const targetFont = resolveInterFont(flattened.fontWeight, flattened.fontFamily);
  const { fontWeight, ...cleanStyle } = flattened;

  return {
    ...cleanStyle,
    fontFamily: targetFont,
  };
};

// 1. Patch StyleSheet.create so all static and nested styles automatically get the exact Inter font
const originalStyleSheetCreate = StyleSheet.create;
(StyleSheet as any).create = function <T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(styles: T): T {
  if (!styles || typeof styles !== 'object') {
    return originalStyleSheetCreate(styles);
  }

  const modifiedStyles: any = {};
  for (const key in styles) {
    if (Object.prototype.hasOwnProperty.call(styles, key)) {
      const rule = (styles as any)[key];
      if (rule && typeof rule === 'object') {
        // Only bind fontFamily/fontWeight when the rule explicitly declares font properties.
        // Color-only or spacing modifier rules (e.g. [styles.boldText, styles.redColor]) must not
        // overwrite the base style's fontFamily/fontWeight with Inter_400Regular.
        const hasExplicitFontProp =
          rule.fontWeight !== undefined || rule.fontFamily !== undefined;

        if (hasExplicitFontProp) {
          if (Platform.OS === 'web') {
            const webWeight = resolveWebFontWeight(rule.fontWeight, rule.fontFamily);
            modifiedStyles[key] = {
              ...rule,
              fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
              fontWeight: webWeight,
            };
          } else {
            const font = resolveInterFont(rule.fontWeight, rule.fontFamily);
            const { fontWeight, ...restRule } = rule;
            modifiedStyles[key] = {
              ...restRule,
              fontFamily: font,
            };
          }
        } else {
          modifiedStyles[key] = rule;
        }
      } else {
        modifiedStyles[key] = rule;
      }
    }
  }

  return originalStyleSheetCreate(modifiedStyles);
};

// 2. Patch modern JSX runtimes (React 17/18/19 dev & prod)
const isTextComponent = (type: any): boolean => {
  if (!type) return false;
  return (
    type === RNText ||
    type === RNTextInput ||
    type?.displayName === 'Text' ||
    type?.name === 'Text' ||
    type?.displayName === 'TextInput' ||
    type?.name === 'TextInput' ||
    type?.render?.displayName === 'Text' ||
    type?.render?.displayName === 'TextInput'
  );
};

// Accessibility defaults (no visual change at default font size / layout):
//  - system font scaling is honoured but capped at 1.3x so large-text users get readable text without
//    layouts breaking (a screen can still override with its own maxFontSizeMultiplier).
//  - pressables with an onPress get a +8px hit slop (small icon buttons reach ~44pt) and role "button".
const MAX_FONT_SCALE = 1.3;
const DEFAULT_HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };
const isPressableComponent = (type: any): boolean =>
  type === RNTouchableOpacity || type === RNPressable || type === RNTouchableHighlight;

const patchJsx = (origFn: any) => {
  if (typeof origFn !== 'function') return origFn;
  return function (this: any, type: any, props: any, key: any, isStaticChildren: any, source: any, self: any) {
    if (props && Platform.OS !== 'web' && isPressableComponent(type) && typeof props.onPress === 'function') {
      const patchedProps = { ...props };
      if (patchedProps.hitSlop === undefined) patchedProps.hitSlop = DEFAULT_HIT_SLOP;
      if (patchedProps.accessibilityRole === undefined && patchedProps.role === undefined) patchedProps.accessibilityRole = 'button';
      return origFn.call(this, type, patchedProps, key, isStaticChildren, source, self);
    }
    if (props && isTextComponent(type)) {
      const patchedProps = {
        ...props,
        style: patchStyle(props.style),
        ...(props.maxFontSizeMultiplier === undefined ? { maxFontSizeMultiplier: MAX_FONT_SCALE } : null),
      };
      return origFn.call(this, type, patchedProps, key, isStaticChildren, source, self);
    }
    return origFn.call(this, type, props, key, isStaticChildren, source, self);
  };
};

try {
  if (jsxDevRuntime && typeof (jsxDevRuntime as any).jsxDEV === 'function') {
    const origJsxDEV = (jsxDevRuntime as any).jsxDEV;
    (jsxDevRuntime as any).jsxDEV = patchJsx(origJsxDEV);
  }
  if (jsxRuntime && typeof (jsxRuntime as any).jsx === 'function') {
    const origJsx = (jsxRuntime as any).jsx;
    (jsxRuntime as any).jsx = patchJsx(origJsx);
  }
  if (jsxRuntime && typeof (jsxRuntime as any).jsxs === 'function') {
    const origJsxs = (jsxRuntime as any).jsxs;
    (jsxRuntime as any).jsxs = patchJsx(origJsxs);
  }
} catch (_) {}

// 3. Patch React.createElement & defaultProps
try {
  const origCreateElement = (React as any).createElement;
  if (origCreateElement) {
    (React as any).createElement = function (this: any, type: any, props: any, ...children: any[]) {
      if (props && isTextComponent(type)) {
        const patchedProps = {
          ...props,
          style: patchStyle(props.style),
          ...(props.maxFontSizeMultiplier === undefined ? { maxFontSizeMultiplier: MAX_FONT_SCALE } : null),
        };
        return origCreateElement.call(this, type, patchedProps, ...children);
      }
      return origCreateElement.call(this, type, props, ...children);
    };
  }

  if ((RNText as any).defaultProps) {
    (RNText as any).defaultProps = {
      ...(RNText as any).defaultProps,
      style: { fontFamily: 'Inter_400Regular' },
    };
  } else {
    (RNText as any).defaultProps = { style: { fontFamily: 'Inter_400Regular' } };
  }

  if ((RNTextInput as any).defaultProps) {
    (RNTextInput as any).defaultProps = {
      ...(RNTextInput as any).defaultProps,
      style: { fontFamily: 'Inter_400Regular' },
    };
  } else {
    (RNTextInput as any).defaultProps = { style: { fontFamily: 'Inter_400Regular' } };
  }
} catch (_) {}

// 4. Inject global Inter font for Web DOM to eradicate system font fallbacks
if (typeof document !== 'undefined') {
  try {
    const fontStyle = document.createElement('style');
    fontStyle.type = 'text/css';
    fontStyle.appendChild(
      document.createTextNode(`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        *, *::before, *::after {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        input, textarea, button, select {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif !important;
        }
      `)
    );
    document.head.appendChild(fontStyle);
  } catch (_) {}
}

export default resolveInterFont;
