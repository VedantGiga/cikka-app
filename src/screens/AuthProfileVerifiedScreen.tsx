import React, { useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getAuthProfileVerifiedHtml } from '@/components/auth/authProfileVerifiedHtmlSource';

import { runTry } from '@/utils/tryFlow';
export interface AuthProfileVerifiedScreenProps {
  onContinue?: () => void;
  onRetry?: () => void;
  data?: any;
}

export default function AuthProfileVerifiedScreen({ onContinue, onRetry, data }: AuthProfileVerifiedScreenProps) {
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebView>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const handleMessageData = useCallback(
    (rawData: any) => {
      return runTry(() => {
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (parsed && parsed.type === 'RETRY') {
          onRetry?.();
        } else if (parsed && (parsed.type === 'CONTINUE' || parsed.type === 'NAVIGATE_CARD')) {
          onContinue?.();
        }
      }, () => {
        // Ignore non-json
      }, null);
    },
    [onContinue, onRetry]
  );

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const handleWebMessage = (event: MessageEvent) => {
      handleMessageData(event.data);
    };

    window.addEventListener('message', handleWebMessage);
    return () => {
      window.removeEventListener('message', handleWebMessage);
    };
  }, [handleMessageData]);

  const cleanPhone = String(data?.phone || '').replace(/\D/g, '').slice(-10);
  const cleanPan = String(data?.pan || '').trim().toUpperCase();
  const isFailed =
    data?.failed === 'true' ||
    data?.failed === true ||
    cleanPhone === '9999900000' ||
    cleanPan === 'FAILP0000F';

  const htmlContent = getAuthProfileVerifiedHtml(
    Math.max(insets.top, 24),
    Math.max(insets.bottom, Platform.OS === 'android' ? 36 : 24),
    isFailed
  );

  return (
    <View style={styles.container}>
      {Platform.OS === 'web' ? (
        <iframe
          ref={iframeRef as any}
          srcDoc={htmlContent}
          title="Profile Verified"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100%',
            height: '100%',
            border: 'none',
            backgroundColor: '#09090b',
            overflow: 'hidden',
            display: 'block',
          }}
          allow="autoplay; encrypted-media"
          sandbox="allow-scripts allow-same-origin"
        />
      ) : (
        <WebView
          ref={webViewRef}
          source={{ html: htmlContent }}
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
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          allowFileAccessFromFileURLs={true}
          allowUniversalAccessFromFileURLs={true}
          onMessage={(event) => handleMessageData(event.nativeEvent.data)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#09090b',
    overflow: 'hidden',
  },
  webView: {
    backgroundColor: '#09090b',
    flex: 1,
  },
  webViewContainer: {
    backgroundColor: '#09090b',
    flex: 1,
  },
});

