import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { getAuthVerifyHtml } from '@/components/auth/authVerifyHtmlSource';

export interface AuthVerifyScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthVerifyScreen({ onNavigate, data }: AuthVerifyScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const webViewRef = useRef<WebView>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const userName = data?.registeredName || user?.name || 'Sujal';

  const handleMessageData = useCallback(
    (rawData: any) => {
      try {
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (parsed && (parsed.type === 'TRANSITION_COMPLETE' || parsed.type === 'NAVIGATE_HOME')) {
          onNavigate?.('home');
        }
      } catch {
        // Ignore non-json
      }
    },
    [onNavigate]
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

  const htmlContent = getAuthVerifyHtml(
    Math.max(insets.top, 24),
    Math.max(insets.bottom, 16),
    userName
  );

  return (
    <View style={styles.container}>
      {Platform.OS === 'web' ? (
        <iframe
          ref={iframeRef as any}
          srcDoc={htmlContent}
          title="Profile Verified"
          style={{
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
    backgroundColor: '#09090b',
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
