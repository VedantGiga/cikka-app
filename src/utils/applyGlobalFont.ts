import React from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet } from 'react-native';
import * as jsxDevRuntime from 'react/jsx-dev-runtime';
import * as jsxRuntime from 'react/jsx-runtime';

export const resolveInterFont = (fontWeight?: string | number, currentFont?: string): string => {
  if (currentFont && (currentFont.startsWith('Inter') || currentFont.includes('Inter'))) {
    return currentFont;
  }
  const weight = String(fontWeight || '400').toLowerCase();
  switch (weight) {
    case '100':
    case '200':
    case '300':
    case 'light':
      return 'Inter_300Light';
    case '500':
    case 'medium':
      return 'Inter_500Medium';
    case '600':
    case 'semibold':
      return 'Inter_600SemiBold';
    case '700':
    case 'bold':
      return 'Inter_700Bold';
    case '800':
    case 'extrabold':
      return 'Inter_800ExtraBold';
    case '900':
    case 'black':
      return 'Inter_900Black';
    default:
      return 'Inter_400Regular';
  }
};

export const patchStyle = (style: any) => {
  if (!style) {
    return { fontFamily: 'Inter_400Regular' };
  }
  const flattened = StyleSheet.flatten(style);
  if (!flattened || typeof flattened !== 'object') {
    return { fontFamily: 'Inter_400Regular' };
  }

  const targetFont = resolveInterFont(flattened.fontWeight, flattened.fontFamily);
  const { fontWeight, ...cleanStyle } = flattened;
  return {
    ...cleanStyle,
    fontFamily: targetFont,
  };
};

// 1. Patch StyleSheet.create so all static styles automatically get Inter font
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
          rule.fontStyle !== undefined;

        if (hasTextProp) {
          const font = resolveInterFont(rule.fontWeight, rule.fontFamily);
          const { fontWeight, ...restRule } = rule;
          modifiedStyles[key] = {
            ...restRule,
            fontFamily: font,
          };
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
const patchJsx = (origFn: any) => {
  if (typeof origFn !== 'function') return origFn;
  return function (this: any, type: any, props: any, key: any, isStaticChildren: any, source: any, self: any) {
    if (
      props &&
      (type === RNText ||
        type === RNTextInput ||
        type?.displayName === 'Text' ||
        type?.name === 'Text' ||
        type?.displayName === 'TextInput' ||
        type?.name === 'TextInput')
    ) {
      const patchedProps = {
        ...props,
        style: patchStyle(props.style),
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
      if (
        props &&
        (type === RNText ||
          type === RNTextInput ||
          type?.displayName === 'Text' ||
          type?.name === 'Text')
      ) {
        const patchedProps = {
          ...props,
          style: patchStyle(props.style),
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

export default resolveInterFont;
