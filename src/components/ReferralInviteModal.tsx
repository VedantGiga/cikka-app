import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { ApplyReferralCodeRow } from './ApplyReferralCodeRow';
import { ReferralInviteContent, buildReferralInviteHtml } from './ReferralInviteContent';

import { runTry } from '@/utils/tryFlow';
const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ReferralInviteModalProps {
  visible: boolean;
  referralCode: string;
  onClose: () => void;
  onCopyInvite: () => void;
  onShare: () => void;
  /** Opens the referral Terms & Conditions screen. */
  onOpenTerms?: () => void;
}

export const ReferralInviteModal: React.FC<ReferralInviteModalProps> = ({
  visible,
  referralCode,
  onClose,
  onCopyInvite,
  onShare,
  onOpenTerms,
}) => {
  const insets = useSafeAreaInsets();
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const sheetAnim = useRef(new Animated.Value(SCREEN_HEIGHT || 750)).current;
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      sheetAnim.setValue(SCREEN_HEIGHT || 750);
      backdropAnim.setValue(0);
      // PERF: start the slide on the frame AFTER the Modal + WebView mount, so the mount work
      // doesn't swallow the first frames of the spring (which looked like a delayed jump).
      const raf = requestAnimationFrame(() => Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(sheetAnim, {
          toValue: 0,
          damping: 28,
          stiffness: 240,
          mass: 0.85,
          useNativeDriver: true,
        }),
      ]).start());
      return () => cancelAnimationFrame(raf);
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: SCREEN_HEIGHT || 750,
          duration: 220,
          easing: Easing.bezier(0.32, 0, 0.67, 0),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
      });
    }
  }, [visible]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const handleAction = (rawData: string) => {
    return runTry(() => {
      const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      if (parsed?.type === 'copy') {
        onCopyInvite();
      } else if (parsed?.type === 'share') {
        onShare();
      } else if (parsed?.type === 'close') {
        onClose();
      } else if (parsed?.type === 'terms') {
        onOpenTerms?.();
      }
    }, () => {
      // Ignore unrelated messages
    }, null);
  };

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    const onWindowMessage = (event: MessageEvent) => {
      if (typeof event.data === 'string') {
        handleAction(event.data);
      }
    };
    window.addEventListener('message', onWindowMessage);
    return () => window.removeEventListener('message', onWindowMessage);
  }, [visible, onCopyInvite, onShare, onClose]);

  if (!visible && !rendered) {
    // PERF: pre-load the WebView engine while idle so the first open paints instantly.
    return <ReferralWebViewWarmup referralCode={referralCode} />;
  }

  const sheetHeight = Math.min(SCREEN_HEIGHT * 0.88, 720);

  return (
    <Modal
      visible={visible || rendered}
      transparent
      animationType="none"
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          { paddingBottom: Math.max(insets.bottom + 9, Platform.OS === 'android' ? 16 : 9) },
        ]}
      >
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdropAnim,
            },
          ]}
        >
          <Pressable style={styles.dismissArea} onPress={onClose} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              height: sheetHeight,
              transform: [{ translateY: sheetAnim }],
            },
          ]}
        >
          <View style={styles.contentWrap}>
            <ReferralInviteContent
              referralCode={referralCode}
              onAction={handleAction}
            />
          </View>
          <ApplyReferralCodeRow ownCode={referralCode} />
        </Animated.View>
      </View>
    </Modal>
  );
};

/**
 * Invisible one-time warm-up: renders the same referral HTML in a 1x1 transparent WebView a few
 * seconds after the host screen settles, then unmounts. This loads the native WebView engine
 * (the slow part, often 300-800ms on low-end Android) ahead of time. Zero visual footprint.
 */
let referralWebViewWarmed = false;
const ReferralWebViewWarmup: React.FC<{ referralCode: string }> = ({ referralCode }) => {
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (referralWebViewWarmed || Platform.OS === 'web') return;
    const t = setTimeout(() => {
      if (!referralWebViewWarmed) setActive(true);
    }, 3000);
    return () => clearTimeout(t);
  }, []);
  if (!active || Platform.OS === 'web') return null;
  return (
    <View style={styles.warmup} pointerEvents="none">
      <WebView
        originWhitelist={['*']}
        source={{ html: buildReferralInviteHtml(referralCode) }}
        style={styles.warmup}
        onLoadEnd={() => {
          referralWebViewWarmed = true;
          setActive(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  warmup: {
    position: 'absolute',
    width: 1,
    height: 1,
    left: -10,
    top: -10,
    opacity: 0,
  },
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 9,
    paddingBottom: 9,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 5, 8, 0.62)',
  },
  dismissArea: {
    flex: 1,
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: '#17171a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  contentWrap: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
});
