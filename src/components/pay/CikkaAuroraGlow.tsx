import React, { useEffect, useRef, useMemo } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import { WebView } from 'react-native-webview';

interface CikkaAuroraGlowProps {
  isSweepingUp?: boolean;
}

const CSS_KEYFRAMES = `
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  html, body {
    width: 100%;
    height: 100%;
    background-color: transparent !important;
    background: transparent !important;
    overflow: hidden;
    pointer-events: none;
    -webkit-user-select: none;
    user-select: none;
  }
  @keyframes auroraMove1 {
    0%   { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.75; }
    33%  { transform: translate3d(-35px, -18px, 0) scale(1.15); opacity: 0.95; }
    66%  { transform: translate3d(30px, -8px, 0) scale(0.9); opacity: 0.7; }
    100% { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.75; }
  }
  @keyframes auroraMove2 {
    0%   { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.7; }
    40%  { transform: translate3d(40px, -22px, 0) scale(1.2); opacity: 0.9; }
    70%  { transform: translate3d(-25px, -10px, 0) scale(0.85); opacity: 0.65; }
    100% { transform: translate3d(0px, 0px, 0) scale(1); opacity: 0.7; }
  }
  @keyframes auroraMove3 {
    0%   { transform: translate3d(0px, 0px, 0) scale(0.95); opacity: 0.8; }
    50%  { transform: translate3d(-20px, -28px, 0) scale(1.25); opacity: 1; }
    100% { transform: translate3d(0px, 0px, 0) scale(0.95); opacity: 0.8; }
  }
  @keyframes auroraSweepUp {
    0%   { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
    45%  { transform: translate3d(0, -60vh, 0) scale(1.6); opacity: 0.95; }
    100% { transform: translate3d(0, -140vh, 0) scale(2.2); opacity: 0; }
  }
  .cikka-aurora-wrap {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 380px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    pointer-events: none;
    overflow: visible;
    z-index: 0;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
  }
  .cikka-aurora-sweep-up {
    animation: auroraSweepUp 1.8s cubic-bezier(0.16, 1, 0.3, 1) forwards !important;
  }
  .cikka-aurora-blob-1 {
    width: 350px;
    height: 250px;
    border-radius: 9999px;
    background: linear-gradient(to top right, #7c3aed, #8b5cf6, #6366f1);
    opacity: 0.95;
    filter: blur(45px);
    -webkit-filter: blur(45px);
    position: absolute;
    bottom: 8px;
    animation: auroraMove1 4.5s ease-in-out infinite;
    pointer-events: none;
    will-change: transform, opacity;
    -webkit-transform: translate3d(0,0,0);
    transform: translate3d(0,0,0);
  }
  .cikka-aurora-blob-2 {
    width: 310px;
    height: 220px;
    border-radius: 9999px;
    background: linear-gradient(to bottom right, #ec4899, #d946ef, #a855f7);
    opacity: 0.90;
    filter: blur(40px);
    -webkit-filter: blur(40px);
    position: absolute;
    bottom: 0px;
    animation: auroraMove2 3.8s ease-in-out infinite;
    pointer-events: none;
    will-change: transform, opacity;
    -webkit-transform: translate3d(0,0,0);
    transform: translate3d(0,0,0);
  }
  .cikka-aurora-blob-3 {
    width: 290px;
    height: 200px;
    border-radius: 9999px;
    background: linear-gradient(to right, #f59e0b, #f43f5e, #06b6d4);
    opacity: 0.95;
    filter: blur(35px);
    -webkit-filter: blur(35px);
    position: absolute;
    bottom: 16px;
    animation: auroraMove3 5.2s ease-in-out infinite;
    pointer-events: none;
    will-change: transform, opacity;
    -webkit-transform: translate3d(0,0,0);
    transform: translate3d(0,0,0);
  }
`;

const buildAuroraHtml = (isSweepingUp: boolean) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    ${CSS_KEYFRAMES}
  </style>
</head>
<body style="background-color: transparent !important; background: transparent !important;">
  <div id="aurora-wrap" class="cikka-aurora-wrap ${isSweepingUp ? 'cikka-aurora-sweep-up' : ''}">
    <div class="cikka-aurora-blob-1"></div>
    <div class="cikka-aurora-blob-2"></div>
    <div class="cikka-aurora-blob-3"></div>
  </div>
</body>
</html>`;

export function CikkaAuroraGlow({ isSweepingUp = false }: CikkaAuroraGlowProps) {
  // Inject CSS keyframes for Web environment
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const existing = document.getElementById('cikka-aurora-glow-style');
      if (!existing) {
        const style = document.createElement('style');
        style.id = 'cikka-aurora-glow-style';
        style.innerHTML = CSS_KEYFRAMES;
        document.head.appendChild(style);
      }
    }
  }, []);

  const webViewRef = useRef<WebView>(null);

  // Sync sweep-up state dynamically via JS injection on native
  useEffect(() => {
    if (Platform.OS !== 'web' && webViewRef.current) {
      if (isSweepingUp) {
        webViewRef.current.injectJavaScript(
          "document.getElementById('aurora-wrap')?.classList.add('cikka-aurora-sweep-up'); true;"
        );
      } else {
        webViewRef.current.injectJavaScript(
          "document.getElementById('aurora-wrap')?.classList.remove('cikka-aurora-sweep-up'); true;"
        );
      }
    }
  }, [isSweepingUp]);

  const initialHtml = useMemo(() => buildAuroraHtml(isSweepingUp), []);

  if (Platform.OS === 'web') {
    return (
      <div
        className={`cikka-aurora-wrap ${isSweepingUp ? 'cikka-aurora-sweep-up' : ''}`}
        style={{ pointerEvents: 'none' }}
      >
        <div className="cikka-aurora-blob-1" />
        <div className="cikka-aurora-blob-2" />
        <div className="cikka-aurora-blob-3" />
      </div>
    );
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: initialHtml }}
        style={styles.webview}
        containerStyle={styles.webview}
        androidLayerType="hardware"
        androidHardwareAccelerationDisabled={false}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  webview: {
    backgroundColor: 'transparent',
  },
});
