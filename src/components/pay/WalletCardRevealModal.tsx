import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { WALLET_CARD_REVEAL_HTML } from './walletCardRevealHtml';

export interface WalletCardRevealModalProps {
  visible: boolean;
  onGotIt?: () => void;
  onAnimationComplete?: () => void;
}

export const WalletCardRevealModal: React.FC<WalletCardRevealModalProps> = ({
  visible,
  onGotIt,
  onAnimationComplete,
}) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const sheetHeight = Math.round(screenHeight * 0.35);

  const [rendered, setRendered] = useState(visible);
  const [runKey, setRunKey] = useState(0);

  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetSlideAnim = useRef(new Animated.Value(sheetHeight)).current;

  useEffect(() => {
    if (visible) {
      setRunKey((k) => k + 1);
      setRendered(true);
      backdropAnim.setValue(0);
      sheetSlideAnim.setValue(sheetHeight);

      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetSlideAnim, {
          toValue: 0,
          duration: 380,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetSlideAnim, {
          toValue: sheetHeight,
          duration: 260,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setRendered(false);
        }
      });
    }
}, [visible, rendered, sheetHeight, backdropAnim, sheetSlideAnim]);

const handleMessageData = useCallback(
  (rawData: unknown) => {
    try {
      const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      if (!parsed || typeof parsed !== 'object') return;
      const msg = parsed as { type?: string };
      if (msg.type === 'GOT_IT_CLICKED') {
        onGotIt?.();
      } else if (msg.type === 'ANIMATION_COMPLETE') {
        onAnimationComplete?.();
      }
    } catch {
      // Ignore malformed postMessage payloads
    }
  },
  [onGotIt, onAnimationComplete]
);

useEffect(() => {
  if (Platform.OS !== 'web' || !rendered) return;
  const onWebMsg = (event: MessageEvent) => handleMessageData(event.data);
  window.addEventListener('message', onWebMsg);
  return () => window.removeEventListener('message', onWebMsg);
}, [rendered, handleMessageData]);

if (!rendered) return null;

return (
  <Modal
    visible={rendered}
    transparent
    statusBarTranslucent
    animationType="none"
    onRequestClose={onGotIt}
  >
    <View style={styles.overlayRoot}>
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />

      <Animated.View
        style={[
          styles.sheetContainer,
          {
            height: sheetHeight,
            paddingBottom: Math.max(insets.bottom, 6),
            transform: [{ translateY: sheetSlideAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={['#F5F6F8', '#EAECEF', '#DCDFE5', '#E8EBEF']}
          locations={[0, 0.35, 0.72, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.handleBar} />
        <View style={styles.webViewWrap}>
          {Platform.OS === 'web' ? (
            <iframe
              key={`wallet-reveal-web-${runKey}`}
              srcDoc={WALLET_CARD_REVEAL_HTML}
              title="Your card is ready"
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: 'transparent',
              }}
            />
          ) : (
            <WebView
              key={`wallet-reveal-native-${runKey}`}
              originWhitelist={['*']}
              source={{ html: WALLET_CARD_REVEAL_HTML }}
              style={styles.webView}
              scrollEnabled={false}
              bounces={false}
              overScrollMode="never"
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              javaScriptEnabled
              domStorageEnabled
              onMessage={(e) => handleMessageData(e.nativeEvent.data)}
            />
          )}
        </View>
      </Animated.View>
    </View>
  </Modal>
);
};

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetContainer: {
    width: '100%',
    backgroundColor: '#EAECEF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    paddingTop: 8,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 20,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(100, 116, 139, 0.28)',
    alignSelf: 'center',
    marginBottom: 2,
    zIndex: 2,
  },
  webViewWrap: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
