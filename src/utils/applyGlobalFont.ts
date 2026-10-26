import React from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet, Platform } from 'react-native';
import * as jsxDevRuntime from 'react/jsx-dev-runtime';
import * as jsxRuntime from 'react/jsx-runtime';

/**
 * Universal font family resolver for Inter.
 * Ensures system fonts (Roboto, San Francisco, monospace, Courier, Menlo, Arial, etc.)
 * are completely eliminated and mapped to their exact Inter font weight counterpart.
 */
export const resolveInterFont = (fontWeight?: string | number, currentFont?: string): string => {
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

  const weight = String(fontWeight || '400').toLowerCase().trim();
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
};

/**
 * Resolves standard CSS numeric/keyword font-weight for Web rendering.
 */
export const resolveWebFontWeight = (fontWeight?: string | number, currentFont?: string): any => {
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

  const weight = String(fontWeight || '400').toLowerCase().trim();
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
};

/**
 * Normalizes style objects to guarantee Inter font family and proper font weight across platforms.
 */
export const patchStyle = (style: any): any => {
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

// Style objects produced by the patched StyleSheet.create that already carry the resolved Inter font.
// Passing one of these straight through is equivalent to patching it again, minus the work.
const fontPatchedStyles = new WeakSet<object>();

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
        const hasTextProp =
          rule.fontSize !== undefined ||
          rule.color !== undefined ||
          rule.lineHeight !== undefined ||
          rule.letterSpacing !== undefined ||
          rule.textAlign !== undefined ||
          rule.fontWeight !== undefined ||
          rule.fontFamily !== undefined ||
          rule.fontStyle !== undefined ||
          rule.textTransform !== undefined ||
          rule.textDecorationLine !== undefined;

        if (hasTextProp) {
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

  const created = originalStyleSheetCreate(modifiedStyles);
  for (const key in created) {
    const rule = (created as any)[key];
    if (rule && typeof rule === 'object' && rule.fontFamily !== undefined && rule.fontWeight === undefined) {
      fontPatchedStyles.add(rule);
    }
  }
  return created;
};

// 2. Patch modern JSX runtimes (React 17/18/19 dev & prod)
// These wrappers run for every element the app creates, so keep the hot path cheap.
const textComponentCache = new WeakMap<object, boolean>();

const isTextComponent = (type: any): boolean => {
  if (!type) return false;
  if (type === RNText || type === RNTextInput) return true;
  if (typeof type !== 'object' && typeof type !== 'function') return false;
  let cached = textComponentCache.get(type);
  if (cached === undefined) {
    cached = computeIsTextComponent(type);
    textComponentCache.set(type, cached);
  }
  return cached;
};

const computeIsTextComponent = (type: any): boolean => {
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

const patchedStyleCache = new WeakMap<object, any>();
const DEFAULT_TEXT_STYLE = patchStyle(undefined);

// Same result as patchStyle, but reuses earlier results so a re-render with the same style object
// doesn't flatten and copy it again (and keeps the style prop referentially stable).
const getPatchedStyle = (style: any): any => {
  if (!style) return DEFAULT_TEXT_STYLE;
  if (typeof style !== 'object') return patchStyle(style);
  if (fontPatchedStyles.has(style)) return style;
  let patched = patchedStyleCache.get(style);
  if (patched === undefined) {
    patched = patchStyle(style);
    patchedStyleCache.set(style, patched);
  }
  return patched;
};

const withPatchedStyle = (props: any) => {
  const style = getPatchedStyle(props.style);
  return style === props.style ? props : { ...props, style };
};

const patchJsx = (origFn: any) => {
  if (typeof origFn !== 'function') return origFn;
  return function (this: any, type: any, props: any, key: any, isStaticChildren: any, source: any, self: any) {
    if (props && isTextComponent(type)) {
      return origFn.call(this, type, withPatchedStyle(props), key, isStaticChildren, source, self);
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
        return origCreateElement.call(this, type, withPatchedStyle(props), ...children);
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
