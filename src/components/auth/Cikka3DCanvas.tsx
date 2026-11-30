import React, { forwardRef, useImperativeHandle, useRef, useEffect, useCallback, useMemo } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { CIKKA_3D_HTML } from './cikka3dHtmlSource';

export interface Cikka3DCanvasRef {
  goToPage: (pageIndex: number, isForward?: boolean) => void;
}

export interface Cikka3DCanvasProps {
  onPageChange?: (pageIndex: number, isForward?: boolean) => void;
  onStartAuth?: () => void;
  onReady?: () => void;
  currentPage?: number;
  /** Uniform scale applied to all 4 3D models inside the scene (defaults to 1). */
  sceneScale?: number;
}

export const Cikka3DCanvas = forwardRef<Cikka3DCanvasRef, Cikka3DCanvasProps>(
  ({ onPageChange, onStartAuth, onReady, currentPage = 0, sceneScale = 1 }, ref) => {
    const webViewRef = useRef<WebView>(null);
    const iframeRef = useRef<HTMLIFrameElement | null>(null);

    const activePageRef = useRef(currentPage);
    const initialScaleRef = useRef(sceneScale);
    const latestScaleRef = useRef(sceneScale);
    const isSceneReadyRef = useRef(false);
    const pendingPageRef = useRef<{ index: number; isForward?: boolean } | null>(null);

    latestScaleRef.current = sceneScale;

    const sceneHtml = useMemo(() => {
      const scaleScript = `<script>window.__CIKKA_SCENE_SCALE__ = ${Number(initialScaleRef.current) || 1};</script>`;
      return CIKKA_3D_HTML.replace('</head>', `${scaleScript}\n</head>`);
    }, []);

    const dispatchScaleToScene = useCallback((scale: number) => {
      const safeScale = Number(scale) > 0 ? Number(scale) : 1;
      const payload = JSON.stringify({ type: 'SET_SCALE', scale: safeScale });
      if (Platform.OS === 'web') {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          iframeRef.current.contentWindow.postMessage(payload, '*');
        }
      } else if (webViewRef.current) {
        webViewRef.current.postMessage(payload);
        webViewRef.current.injectJavaScript(
          `if (window.setSceneScale) { window.setSceneScale(${safeScale}); } true;`
        );
      }
    }, []);

    const dispatchPageToScene = useCallback((index: number, isForward?: boolean) => {
      const payload = JSON.stringify({ type: 'GO_TO_PAGE', index, isForward });
      if (Platform.OS === 'web') {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          iframeRef.current.contentWindow.postMessage(payload, '*');
        }
      } else if (webViewRef.current) {
        webViewRef.current.postMessage(payload);
        const forwardArg = typeof isForward === 'boolean' ? isForward : 'undefined';
        webViewRef.current.injectJavaScript(
          `if (window.goToPage) { window.goToPage(${Number(index)}, ${forwardArg}); } true;`
        );
      }
    }, []);

    const handleMessageData = useCallback((rawData: any) => {
      try {
        const data = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
        if (!data || !data.type) return;

        if (data.type === 'PAGE_CHANGE') {
          if (typeof data.index === 'number') {
            activePageRef.current = data.index;
            pendingPageRef.current = null;
            onPageChange?.(data.index, data.isForward);
          }
        } else if (data.type === 'START_AUTH') {
          onStartAuth?.();
        } else if (data.type === 'SCENE_READY') {
          isSceneReadyRef.current = true;
          dispatchScaleToScene(latestScaleRef.current);
          if (pendingPageRef.current !== null) {
            const target = pendingPageRef.current;
            pendingPageRef.current = null;
            activePageRef.current = target.index;
            dispatchPageToScene(target.index, target.isForward);
          } else if (activePageRef.current !== 0) {
            dispatchPageToScene(activePageRef.current);
          }
          onReady?.();
        }
      } catch {
        // Non-JSON or internal message
      }
    }, [dispatchPageToScene, dispatchScaleToScene, onPageChange, onStartAuth, onReady]);

    const sendGoToPage = useCallback((index: number, isForward?: boolean) => {
      activePageRef.current = index;
      if (!isSceneReadyRef.current) {
        pendingPageRef.current = { index, isForward };
        return;
      }
      dispatchPageToScene(index, isForward);
    }, [dispatchPageToScene]);

    // Expose imperative API
    useImperativeHandle(ref, () => ({
      goToPage: (index: number, isForward?: boolean) => {
        sendGoToPage(index, isForward);
      },
    }), [sendGoToPage]);

    // Keep currentPage in sync only when changed externally (e.g. Continue button or indicator dots)
    useEffect(() => {
      if (activePageRef.current !== currentPage) {
        sendGoToPage(currentPage);
      }
    }, [currentPage, sendGoToPage]);

    // Sync sceneScale changes (e.g., tablet orientation change) without reloading the scene
    useEffect(() => {
      if (isSceneReadyRef.current) {
        dispatchScaleToScene(sceneScale);
      }
    }, [sceneScale, dispatchScaleToScene]);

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
          <iframe
            ref={iframeRef as any}
            srcDoc={sceneHtml}
            title="Cikka 3D Scene"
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
      <View style={styles.container}>
        <WebView
          ref={webViewRef}
          source={{ html: sceneHtml }}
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

Cikka3DCanvas.displayName = 'Cikka3DCanvas';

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
