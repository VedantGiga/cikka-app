import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
  Alert,
} from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { X, RefreshCw, ShieldCheck, Tag } from 'lucide-react-native';
import { HubbleAppService, HubbleSSOResponseData } from '../services/hubbleService';

import { runTryAsync } from '@/utils/tryFlow';
import { runTry } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';
interface HubbleStoreModalProps {
  visible: boolean;
  onClose: () => void;
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  onOrderSuccess?: (orderData: any) => void;
}

export const HubbleStoreModal: React.FC<HubbleStoreModalProps> = ({
  visible,
  onClose,
  userPhone,
  userName,
  userEmail,
  onOrderSuccess,
}) => {
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [ssoData, setSsoData] = useState<HubbleSSOResponseData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [key, setKey] = useState<number>(0);

  useEffect(() => {
    if (visible) {
      loadHubbleSession();
    } else {
      setInitialLoading(true);
      setLoadError(null);
    }
  }, [visible]);

  const loadHubbleSession = async () => {
    return await runTryAsync(async () => {
      setInitialLoading(true);
      setLoadError(null);
      const data = await HubbleAppService.fetchSSOToken({
        phone: userPhone,
        name: userName,
        email: userEmail,
      });
      setSsoData(data);
    }, async (err: any) => {
      console.error('[BrandVoucherModal] Session load failed:', err);
      setLoadError(err.message || 'Failed to connect to Gift Card Store');
    }, async () => {
      setInitialLoading(false);
    });
  };

  const handleReload = () => {
    setKey((prev) => prev + 1);
    loadHubbleSession();
  };

  const handleMessage = (event: any) => {
    return runTry(() => {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('[HubbleStoreModal] Message received from Hubble SDK:', data);

      if (data.type === 'BACK_PRESSED' || data.action === 'close') {
        onClose();
      } else if (data.type === 'TRANSACTION_COMPLETE' || data.type === 'ORDER_SUCCESS') {
        if (onOrderSuccess) {
          onOrderSuccess(data.payload || data);
        }
        Alert.alert(
          '🎉 Purchase Successful!',
          'Your gift card voucher has been issued. Check your email or voucher wallet.',
          [{ text: 'Great!' }]
        );
      } else if (data.type === 'INSUFFICIENT_COINS') {
        Alert.alert('Coins Update', 'Insufficient Cikka coins to complete this discount redemption.');
      }
    }, (e) => {
      // Non-JSON webview message string
      if (event.nativeEvent.data === 'BACK_PRESSED') {
        onClose();
      }
    }, null);
  };

  const renderWebLoading = () => (
    <View style={styles.webLoadingOverlay}>
      <ActivityIndicator size="large" color="#FF5722" />
      <Text style={styles.loadingText}>Loading Gift Cards...</Text>
    </View>
  );

  return (
    <Modal visible={visible} animationType="none" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0F172A" />

        {/* Header Bar */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <View style={styles.iconBadge}>
              <Tag size={18} color="#FF5722" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Gift Cards & Brand Offers</Text>
              <View style={styles.securityBadge}>
                <ShieldCheck size={12} color="#10B981" />
                <Text style={styles.securityText}>Verified Brand Vouchers</Text>
              </View>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity accessibilityLabel="Refresh" hitSlop={hitSlopFor(36)} style={styles.actionBtn} onPress={handleReload} activeOpacity={0.7}>
              <RefreshCw size={18} color="#94A3B8" />
            </TouchableOpacity>

            <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(36)} style={styles.actionBtn} onPress={onClose} activeOpacity={0.7}>
              <X size={20} color="#F8FAFC" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Body Content */}
        <View style={styles.body}>
          {initialLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#FF5722" />
              <Text style={styles.loadingText}>Loading Brand Vouchers...</Text>
            </View>
          )}

          {loadError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorTitle}>Store Unavailable</Text>
              <Text style={styles.errorSubtitle}>{loadError}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={handleReload} activeOpacity={0.8}>
                <Text style={styles.retryBtnText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            ssoData?.embedUrl && (
              <WebView
                key={key}
                source={{ uri: ssoData.embedUrl }}
                onMessage={handleMessage}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                originWhitelist={['*']}
                mixedContentMode="always"
                allowsInlineMediaPlayback={true}
                startInLoadingState={true}
                renderLoading={renderWebLoading}
                onError={(syntheticEvent) => {
                  const { nativeEvent } = syntheticEvent;
                  console.warn('[HubbleStoreModal] WebView error:', nativeEvent);
                  setLoadError('Failed to load store content. Please check network connection.');
                }}
                style={styles.webview}
              />
            )
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    backgroundColor: '#0F172A',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 87, 34, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  securityText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  webview: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  webLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#0F172A',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryBtn: {
    backgroundColor: '#FF5722',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
