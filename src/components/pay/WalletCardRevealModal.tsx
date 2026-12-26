import { CARD_ART_IMAGES, CARD_ART_XML } from '@/components/card/LifestyleCardArt';
import { BANK_IMAGE_MAP, CIKKA_BANKS } from '@/components/home/BankPickerModal';
import { ReflectingAnimationModal } from './ReflectingAnimationModal';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image as RNImage,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { buildWalletCardRevealHtml } from './walletCardRevealHtml';
import CardSuccessSplash from '@/screens/CardSuccessSplash';

import { runTry } from '@/utils/tryFlow';
export interface WalletRevealCardDetails {
  bankId?: string;
  bankName?: string;
  last4?: string;
  cardholder?: string;
  expiry?: string;
  network?: string;
  bgGradient?: readonly string[];
  logoSource?: any;
  /** Card art id (test cards) — applied to the card inside the wallet. */
  artId?: string;
}

export interface WalletCardRevealModalProps {
  visible: boolean;
  cardDetails?: WalletRevealCardDetails;
  onGotIt?: () => void;
  /** Wallet animation (loading → card goes back into the wallet → comes out) has finished. */
  onAnimationComplete?: () => void;
  /**
   * Card is saved. Once the wallet animation has finished AND this is true, the same popup switches
   * to the onboarding "Card linked and added" animation, whose "Got it" calls onGotIt.
   * Leave undefined for the old single-phase behaviour (wallet animation with its own "Got it").
   */
  cardReady?: boolean;
  /**
   * Add Art: skip the loading phase. The card lands plain, then its design is applied (onboarding
   * art reveal) with "Card art applied" and Got it.
   */
  artApplyOnly?: boolean;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let result = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    result += chars[(triplet >> 18) & 63];
    result += chars[(triplet >> 12) & 63];
    result += i + 1 < bytes.length ? chars[(triplet >> 6) & 63] : '=';
    result += i + 2 < bytes.length ? chars[triplet & 63] : '=';
  }
  return result;
}

function loadInlineImageUri(source: any, setUri: (u: string | undefined) => void): () => void {
  let cancelled = false;
  if (!source) {
    setUri(undefined);
    return () => {};
  }

  let uri: string | undefined;
  if (typeof source === 'string') {
    uri = source;
  } else {
    runTry(() => {
      uri = RNImage.resolveAssetSource?.(source)?.uri;
    }, () => {
      uri = undefined;
    }, null);
  }

  if (!uri) {
    setUri(undefined);
    return () => {};
  }
  if (uri.startsWith('data:')) {
    setUri(uri);
    return () => {};
  }

  // Immediate URI fallback, then upgrade to inline base64 data URI via ArrayBuffer (Hermes-safe)
  setUri(uri);
  fetch(uri)
    .then((res) => res.arrayBuffer())
    .then((buf) => {
      if (!cancelled && buf && buf.byteLength > 0) {
        setUri(`data:image/png;base64,${arrayBufferToBase64(buf)}`);
      }
    })
    .catch(() => {
      // Fallback via XMLHttpRequest for file:// or asset:/ URIs on Android
      try {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', uri!, true);
        xhr.responseType = 'arraybuffer';
        xhr.onload = () => {
          if (!cancelled && xhr.response && xhr.response.byteLength > 0) {
            setUri(`data:image/png;base64,${arrayBufferToBase64(xhr.response)}`);
          }
        };
        xhr.send();
      } catch {
        // Keep raw URI fallback
      }
    });

  return () => {
    cancelled = true;
  };
}

export const WalletCardRevealModal: React.FC<WalletCardRevealModalProps> = ({
  visible,
  cardDetails,
  onGotIt,
  onAnimationComplete,
  cardReady,
  artApplyOnly = false,
}) => {
  const twoPhase = cardReady !== undefined || artApplyOnly;
  const [walletDone, setWalletDone] = useState(false);
  const showAdded = artApplyOnly || (twoPhase && walletDone && !!cardReady);
  const [logoDataUri, setLogoDataUri] = useState<string | undefined>(undefined);

  const resolvedLogoSource =
    cardDetails?.logoSource ||
    (cardDetails?.bankId ? BANK_IMAGE_MAP[cardDetails.bankId] : undefined);

  useEffect(() => loadInlineImageUri(resolvedLogoSource, setLogoDataUri), [resolvedLogoSource]);

  // Card art (test cards): SVG markup or a bitmap converted to an inline data URI.
  const artId = cardDetails?.artId;
  const artXml = artId ? CARD_ART_XML[artId] : undefined;
  const artImageSource = artId ? CARD_ART_IMAGES[artId] : undefined;
  const [artImageUri, setArtImageUri] = useState<string | undefined>(undefined);
  useEffect(() => loadInlineImageUri(artImageSource, setArtImageUri), [artImageSource]);

  const revealHtml = useMemo(
    () =>
      buildWalletCardRevealHtml({
        bankId: cardDetails?.bankId,
        bankName: cardDetails?.bankName,
        last4: cardDetails?.last4,
        cardholder: cardDetails?.cardholder,
        expiry: cardDetails?.expiry,
        network: cardDetails?.network,
        bgGradient: cardDetails?.bgGradient,
        logoUri: logoDataUri,
        artId,
        artSvg: artXml,
        artImageUri,
      }),
    [
      cardDetails?.bankId,
      cardDetails?.bankName,
      cardDetails?.last4,
      cardDetails?.cardholder,
      cardDetails?.expiry,
      cardDetails?.network,
      cardDetails?.bgGradient,
      logoDataUri,
      artId,
      artXml,
      artImageUri,
    ]
  );
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  // Two-phase popup also hosts the onboarding "card added" animation, which needs more room.
  const sheetHeight = twoPhase
    ? Math.min(Math.round(screenHeight * 0.62), 560)
    : Math.min(Math.round(screenHeight * 0.48), Math.max(360, screenWidth - 28));
  const bottomMargin = Math.max(insets.bottom + 8, 16);
  const slideOutOffset = sheetHeight + bottomMargin + 32;

  const [rendered, setRendered] = useState(visible);
  const [runKey, setRunKey] = useState(0);
  const [webViewReady, setWebViewReady] = useState(false);

  const backdropAnim = useState(() => new Animated.Value(0))[0];
  const sheetSlideAnim = useState(() => new Animated.Value(slideOutOffset))[0];
  const slideOutOffsetRef = useRef(slideOutOffset);
  slideOutOffsetRef.current = slideOutOffset;
  const renderedRef = useRef(rendered);
  renderedRef.current = rendered;
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (visible) {
      if (wasVisibleRef.current) return;
      wasVisibleRef.current = true;
      setWebViewReady(false);
      setWalletDone(false);
      setRunKey((k) => k + 1);
      setRendered(true);
      backdropAnim.setValue(0);
      sheetSlideAnim.setValue(slideOutOffsetRef.current);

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
    } else {
      wasVisibleRef.current = false;
      if (!renderedRef.current) return;
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetSlideAnim, {
          toValue: slideOutOffsetRef.current,
          duration: 260,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        if (!wasVisibleRef.current) {
          setRendered(false);
        }
      });
    }
  }, [visible, backdropAnim, sheetSlideAnim]);

const handleMessageData = useCallback(
  (rawData: unknown) => {
    try {
      const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      if (!parsed || typeof parsed !== 'object') return;
      const msg = parsed as { type?: string };
      if (msg.type === 'GOT_IT_CLICKED') {
        onGotIt?.();
      } else if (msg.type === 'ANIMATION_COMPLETE') {
        setWalletDone(true);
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
    <View style={[styles.overlayRoot, { paddingBottom: bottomMargin }]}>
      <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />

      <Animated.View
        style={[
          styles.sheetContainer,
          // Onboarding animation: one dark surface, no white border / light strip around it.
          twoPhase && styles.sheetContainerDark,
          {
            height: sheetHeight,
            transform: [{ translateY: sheetSlideAnim }],
          },
        ]}
      >
        {twoPhase ? null : (
          <LinearGradient
            colors={['#E3E6EC', '#D7DBE3', '#CCD1DB', '#DCE0E8']}
            locations={[0, 0.35, 0.72, 1]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {twoPhase ? null : <View style={styles.handleBar} />}
        <View style={styles.webViewWrap}>
          {artApplyOnly ? null : twoPhase ? (
            // Onboarding card-add animation (card lifts, goes back, comes out), inside the popup.
            <View style={[StyleSheet.absoluteFill, styles.addedLayer]}>
              <ReflectingAnimationModal
                key={`card-loading-${runKey}`}
                visible
                embedded
                frameWidth={screenWidth - 28}
                frameHeight={sheetHeight}
                bank={CIKKA_BANKS.find((b) => b.id === cardDetails?.bankId)}
                last4={cardDetails?.last4}
                expiry={cardDetails?.expiry}
                cardholder={cardDetails?.cardholder}
                onAnimationComplete={() => {
                  setWalletDone(true);
                  onAnimationComplete?.();
                }}
              />
            </View>
          ) : Platform.OS === 'web' ? (
            <iframe
              key={`wallet-reveal-web-${runKey}`}
              srcDoc={twoPhase ? revealHtml.replace('</head>', '<style>#wallet-cta-btn{display:none!important}</style></head>') : revealHtml}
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
              source={{ html: twoPhase ? revealHtml.replace('</head>', '<style>#wallet-cta-btn{display:none!important}</style></head>') : revealHtml }}
              style={[styles.webView, { opacity: webViewReady ? 1 : 0 }]}
              androidLayerType="hardware"
              allowFileAccess
              mixedContentMode="always"
              scrollEnabled={false}
              bounces={false}
              overScrollMode="never"
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              javaScriptEnabled
              domStorageEnabled
              onLoadEnd={() => setWebViewReady(true)}
              onMessage={(e) => handleMessageData(e.nativeEvent.data)}
            />
          )}
        </View>
          {showAdded ? (
            <View style={[StyleSheet.absoluteFill, styles.addedLayer]}>
              <CardSuccessSplash
                key={`card-added-${runKey}`}
                embedded
                startDelayMs={artApplyOnly ? 420 : 60}
                ctaLabel="Got it"
                headline={artApplyOnly ? 'Card art applied' : undefined}
                subheadline={artApplyOnly ? '' : undefined}
                footerNote={artApplyOnly ? 'Card designs are stylized representations for visual identification only.' : undefined}
                cardArt={cardDetails?.artId}
                card={{
                  bankName: cardDetails?.bankName,
                  bankId: cardDetails?.bankId,
                  last4: cardDetails?.last4,
                  cardholder: cardDetails?.cardholder,
                  expiry: cardDetails?.expiry,
                  network: cardDetails?.network,
                  gradient: cardDetails?.bgGradient,
                  logoSource: resolvedLogoSource,
                }}
                onComplete={() => onGotIt?.()}
              />
            </View>
          ) : null}
      </Animated.View>
    </View>
  </Modal>
);
};

const styles = StyleSheet.create({
  overlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetContainer: {
    width: '100%',
    backgroundColor: '#D7DBE3',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    paddingTop: 8,
    paddingBottom: 6,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 28,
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
  sheetContainerDark: {
    backgroundColor: '#080410',
    borderWidth: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  addedLayer: {
    zIndex: 3,
    backgroundColor: '#080410',
    borderRadius: 34,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
