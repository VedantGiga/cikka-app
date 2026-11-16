import React, { forwardRef, useImperativeHandle, useRef, useEffect, useCallback, useMemo } from 'react';
import { StyleSheet, View, Platform, StatusBar } from 'react-native';
import { WebView } from 'react-native-webview';
import { getReward3DHtmlSource, Reward3DParams } from './reward3dHtmlSource';

export interface Reward3DCanvasProps extends Reward3DParams {
  onExploreStore?: (data: { cashback: number; ciPoints: number }) => void;
  onClose?: () => void;
  onStageChange?: (data: { stage: number; name: string }) => void;
}

export interface Reward3DCanvasRef {
  reload: () => void;
}

export const Reward3DCanvas = forwardRef<Reward3DCanvasRef, Reward3DCanvasProps>(
  ({ cashbackAmount, ciPointsAmount, hasCashback, billTitle, subtitleCashback, subtitleCiPoints, onExploreStore, onClose, onStageChange }, ref) => {
    const webViewRef = useRef<WebView>(null);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);

    const htmlContent = useMemo(() => {
      return getReward3DHtmlSource({
        cashbackAmount,
        ciPointsAmount,
        hasCashback,
        billTitle,
        subtitleCashback,
        subtitleCiPoints,
      });
    }, [cashbackAmount, ciPointsAmount, hasCashback, billTitle, subtitleCashback, subtitleCiPoints]);

    const handleMessageData = useCallback((rawData: any) => {
      try {
        const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (!data || !data.type) return;

        if (data.type === 'EXPLORE_STORE') {
          onExploreStore?.({
            cashback: data.cashback ?? (cashbackAmount ?? 0),
            ciPoints: data.ciPoints ?? (ciPointsAmount ?? 0),
          });
        } else if (data.type === 'CLOSE') {
          onClose?.();
        } else if (data.type === 'STAGE_CHANGE') {
          onStageChange?.(data);
        }
      } catch {
        // Non-JSON or internal message
      }
    }, [onExploreStore, onClose, onStageChange, cashbackAmount, ciPointsAmount]);

    // Expose imperative API
    useImperativeHandle(ref, () => ({
      reload: () => {
        if (Platform.OS === 'web') {
          if (iframeRef.current) {
            iframeRef.current.srcdoc = htmlContent;
          }
        } else {
          webViewRef.current?.reload();
        }
      },
    }), [htmlContent]);

    // Listen for Web postMessage events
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

    if (Platform.OS === 'web') {
      return (
        <View style={styles.container}>
          <StatusBar hidden />
          <iframe
            ref={iframeRef as any}
            srcDoc={htmlContent}
            title="Cikka 3D Reward Experience"
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              backgroundColor: '#050408',
              overflow: 'hidden',
              display: 'block',
            }}
            sandbox="allow-scripts allow-same-origin"
          />
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <StatusBar hidden />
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
          allowFileAccessFromFileURLs={true}
          allowUniversalAccessFromFileURLs={true}
          onMessage={(event) => handleMessageData(event.nativeEvent.data)}
        />
      </View>
    );
  }
);

Reward3DCanvas.displayName = 'Reward3DCanvas';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#050408',
    overflow: 'hidden',
    zIndex: 100,
    elevation: 50,
  },
  webView: {
    backgroundColor: '#050408',
    width: '100%',
    height: '100%',
    zIndex: 100,
  },
  webViewContainer: {
    backgroundColor: '#050408',
    zIndex: 100,
  },
});
