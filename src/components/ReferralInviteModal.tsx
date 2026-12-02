import React, { useEffect, useMemo } from 'react';
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { buildReferralInviteHtml } from '../constants/referralInviteHtml';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ReferralInviteModalProps {
  visible: boolean;
  referralCode: string;
  onClose: () => void;
  onCopyInvite: () => void;
  onShare: () => void;
}

export const ReferralInviteModal: React.FC<ReferralInviteModalProps> = ({
  visible,
  referralCode,
  onClose,
  onCopyInvite,
  onShare,
}) => {
  const html = useMemo(() => buildReferralInviteHtml(referralCode), [referralCode]);

  const handleAction = (rawData: string) => {
    try {
      const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      if (parsed?.type === 'copy') {
        onCopyInvite();
      } else if (parsed?.type === 'share') {
        onShare();
      } else if (parsed?.type === 'close') {
        onClose();
      }
    } catch {
      // Ignore unrelated messages
    }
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

  const sheetHeight = Math.min(SCREEN_HEIGHT * 0.72, 590);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={[styles.sheetContainer, { height: sheetHeight }]}>
          {Platform.OS === 'web' ? (
            <iframe
              srcDoc={html}
              title="Refer & Earn"
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                backgroundColor: 'transparent',
                borderRadius: 30,
              }}
            />
          ) : (
            <WebView
              originWhitelist={['*']}
              source={{ html }}
              onMessage={(event: WebViewMessageEvent) =>
                handleAction(event.nativeEvent.data)
              }
              style={styles.webview}
              scrollEnabled={false}
              bounces={false}
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              androidLayerType="hardware"
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 8, 0.62)',
    justifyContent: 'flex-end',
    paddingHorizontal: 9,
    paddingBottom: 9,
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
    backgroundColor: 'transparent',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
