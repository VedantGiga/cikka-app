import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { getAuthVerifyHtml } from '@/components/auth/authVerifyHtmlSource';

import { runTry } from '@/utils/tryFlow';
export interface AuthVerifyScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function AuthVerifyScreen({ onNavigate, data }: AuthVerifyScreenProps) {
  const insets = useSafeAreaInsets();
  const { user, updateUserProfile } = useAuth();
  const webViewRef = useRef<WebView>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const extractFirstName = (rawName?: string): string => {
    if (!rawName) return 'Member';
    const clean = rawName.trim().split(/\s+/)[0];
    if (!clean || clean.toLowerCase() === 'sujal' || clean.toUpperCase() === 'DEV') {
      return 'Member';
    }
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  };

  const rawName = data?.registeredName || user?.name || '';
  const firstName = extractFirstName(rawName);

  useEffect(() => {
    if (data?.registeredName) {
      updateUserProfile({
        name: data.registeredName,
        panNumber: data?.pan || undefined,
        panVerified: true,
      });
    }
  }, [data?.registeredName]);

  const handleMessageData = useCallback(
    (rawData: any) => {
      return runTry(() => {
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (parsed && (parsed.type === 'TRANSITION_COMPLETE' || parsed.type === 'NAVIGATE_HOME')) {
          onNavigate?.('home');
        }
      }, () => {
        // Ignore non-json
      }, null);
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
    Math.max(insets.bottom, Platform.OS === 'android' ? 36 : 24),
    firstName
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
