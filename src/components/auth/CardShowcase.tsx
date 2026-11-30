import React, { useRef, useMemo, useEffect, useCallback } from 'react';
import { View, StyleSheet, Platform, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { CARD_CONVEYOR_HTML } from './cardConveyorHtmlSource';

export interface CardShowcaseProps {
  style?: ViewStyle;
  /** Uniform scale applied to the 5-card stack (defaults to 1). */
  cardScale?: number;
}

export const CardShowcase: React.FC<CardShowcaseProps> = ({ style, cardScale = 1 }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<WebView | null>(null);
  const initialScaleRef = useRef(cardScale);

  const sceneHtml = useMemo(() => {
    const scaleScript = `<script>window.__CIKKA_CARD_SCALE__ = ${Number(initialScaleRef.current) || 1};</script>`;
    return CARD_CONVEYOR_HTML.replace('</head>', `${scaleScript}\n</head>`);
  }, []);

  const dispatchCardScale = useCallback((scale: number) => {
    const safeScale = Number(scale) > 0 ? Number(scale) : 1;
    const payload = JSON.stringify({ type: 'SET_CARD_SCALE', scale: safeScale });
    if (Platform.OS === 'web') {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        iframeRef.current.contentWindow.postMessage(payload, '*');
      }
    } else if (webViewRef.current) {
      webViewRef.current.postMessage(payload);
      webViewRef.current.injectJavaScript(
        `if (window.setCardScale) { window.setCardScale(${safeScale}); } true;`
      );
    }
  }, []);

  useEffect(() => {
    dispatchCardScale(cardScale);
  }, [cardScale, dispatchCardScale]);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, style]}>
        <iframe
          ref={iframeRef as any}
          srcDoc={sceneHtml}
          onLoad={() => dispatchCardScale(cardScale)}
          title="Cikka Credit Card Conveyor"
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: 'transparent',
            overflow: 'hidden',
            display: 'block',
          }}
          sandbox="allow-scripts allow-same-origin"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        source={{ html: sceneHtml }}
        onLoadEnd={() => dispatchCardScale(cardScale)}
        originWhitelist={['*']}
        style={styles.webView}
        containerStyle={styles.webViewContainer}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        androidLayerType="hardware"
        allowFileAccessFromFileURLs={true}
        allowUniversalAccessFromFileURLs={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  webView: {
    backgroundColor: 'transparent',
    width: '100%',
    height: '100%',
  },
  webViewContainer: {
    backgroundColor: 'transparent',
  },
});
