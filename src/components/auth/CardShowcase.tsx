import React, { useRef } from 'react';
import { View, StyleSheet, Platform, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { CARD_CONVEYOR_HTML } from './cardConveyorHtmlSource';

export interface CardShowcaseProps {
  style?: ViewStyle;
}

export const CardShowcase: React.FC<CardShowcaseProps> = ({ style }) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, style]}>
        <iframe
          ref={iframeRef as any}
          srcDoc={CARD_CONVEYOR_HTML}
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
        source={{ html: CARD_CONVEYOR_HTML }}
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
        androidHardwareAccelerationDisabled={false}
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
