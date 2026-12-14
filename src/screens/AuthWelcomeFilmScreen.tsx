import { getAuthWelcomeFilmHtml } from '@/components/auth/authWelcomeFilmHtmlSource';
import { useAuth } from '@/context/AuthContext';
import { setAndroidNavBarDark } from '@/utils/navigationBar';
import React, { useCallback, useEffect, useRef } from 'react';
import { Platform, StyleSheet, View, Vibration } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { runTry } from '@/utils/tryFlow';
export interface AuthWelcomeFilmScreenProps {
  onComplete?: () => void;
  data?: any;
}

export default function AuthWelcomeFilmScreen({ onComplete, data }: AuthWelcomeFilmScreenProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const webViewRef = useRef<WebView>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const extractFirstName = (rawName?: string): string => {
    if (!rawName) return 'Member';
    // Setu names often start with a title ("MR RAHUL SHARMA") — skip it.
    const words = rawName.trim().split(/\s+/).filter((w) => !/^(mr|mrs|ms|miss|dr|shri|smt)\.?$/i.test(w));
    const clean = words[0] || '';
    if (/^cikka$/i.test(clean) && /member/i.test(rawName)) return 'Member';
    if (
      !clean ||
      clean.toLowerCase() === 'sujal' ||
      clean.toUpperCase() === 'DEV' ||
      clean.toLowerCase().includes('bypass')
    ) {
      return 'Member';
    }
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  };

  const rawName = data?.registeredName || user?.name || '';
  const firstName = extractFirstName(rawName);

  useEffect(() => {
    setAndroidNavBarDark();
    return () => {
      setAndroidNavBarDark();
    };
  }, []);

  const handleMessageData = useCallback(
    (rawData: any) => {
      return runTry(() => {
        const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (!parsed) return;

        if (parsed.type === 'VIBRATE') {
          try {
            if (Array.isArray(parsed.pattern)) {
              Vibration.vibrate(parsed.pattern);
            } else if (typeof parsed.pattern === 'number') {
              Vibration.vibrate(parsed.pattern);
            } else {
              Vibration.vibrate([0, 30, 35, 30]);
            }
          } catch {}
          return;
        }

        if (parsed.type === 'TRANSITION_COMPLETE' || parsed.type === 'NAVIGATE_HOME') {
          onComplete?.();
        }
      }, () => {
        // Ignore non-json
      }, null);
    },
    [onComplete]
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

  const htmlContent = getAuthWelcomeFilmHtml(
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
          title="Welcome to Cikka"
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
