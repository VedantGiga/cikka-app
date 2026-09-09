import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Alert,
  Dimensions,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { HubbleAppService, HubbleSSOResponseData } from '../services/hubbleService';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface HubbleCouponsSectionProps {
  userPhone?: string;
  userName?: string;
  userEmail?: string;
  searchQuery?: string;
  onOrderSuccess?: (orderData: any) => void;
}

const SkeletonItem = ({ style }: { style: any }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return <Animated.View style={[style, { opacity, backgroundColor: 'rgba(255, 255, 255, 0.08)', borderRadius: 12 }]} />;
};

const HubbleSkeletonView = () => (
  <View style={styles.skeletonContainer}>
    {/* Featured Banner Skeleton */}
    <SkeletonItem style={styles.skeletonBanner} />

    {/* Filter Pills Skeleton */}
    <View style={styles.skeletonPillsRow}>
      <SkeletonItem style={styles.skeletonPill} />
      <SkeletonItem style={styles.skeletonPill} />
      <SkeletonItem style={styles.skeletonPill} />
      <SkeletonItem style={styles.skeletonPill} />
    </View>

    {/* Grid Cards Skeleton */}
    <View style={styles.skeletonGrid}>
      <View style={styles.skeletonCard}>
        <SkeletonItem style={styles.skeletonCardImage} />
        <SkeletonItem style={styles.skeletonCardText1} />
        <SkeletonItem style={styles.skeletonCardText2} />
      </View>
      <View style={styles.skeletonCard}>
        <SkeletonItem style={styles.skeletonCardImage} />
        <SkeletonItem style={styles.skeletonCardText1} />
        <SkeletonItem style={styles.skeletonCardText2} />
      </View>
      <View style={styles.skeletonCard}>
        <SkeletonItem style={styles.skeletonCardImage} />
        <SkeletonItem style={styles.skeletonCardText1} />
        <SkeletonItem style={styles.skeletonCardText2} />
      </View>
      <View style={styles.skeletonCard}>
        <SkeletonItem style={styles.skeletonCardImage} />
        <SkeletonItem style={styles.skeletonCardText1} />
        <SkeletonItem style={styles.skeletonCardText2} />
      </View>
    </View>
  </View>
);

export const HubbleCouponsSection: React.FC<HubbleCouponsSectionProps> = ({
  userPhone = '9876543210',
  userName = 'Cikka Customer',
  userEmail = 'user@cikka.app',
  searchQuery = '',
  onOrderSuccess,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [ssoData, setSsoData] = useState<HubbleSSOResponseData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [key, setKey] = useState<number>(0);

  useEffect(() => {
    loadHubbleSession();
  }, []);

  // Sync Cikka's top search bar query directly into Hubble's Web DOM
  useEffect(() => {
    if (ssoData?.embedUrl && webViewRef.current) {
      const sanitizedQuery = JSON.stringify(searchQuery || '');
      const searchInjectionJS = `
        (function() {
          try {
            const inputs = document.querySelectorAll('input[type="text"], input[type="search"], input[placeholder*="Search"], input[placeholder*="search"]');
            inputs.forEach(input => {
              input.value = ${sanitizedQuery};
              input.dispatchEvent(new Event('input', { bubbles: true }));
              input.dispatchEvent(new Event('change', { bubbles: true }));
            });
          } catch(e) {}
        })();
        true;
      `;
      webViewRef.current.injectJavaScript(searchInjectionJS);
    }
  }, [searchQuery, ssoData]);

  const loadHubbleSession = async () => {
    try {
      setInitialLoading(true);
      setLoadError(null);
      const data = await HubbleAppService.fetchSSOToken({
        phone: userPhone,
        name: userName,
        email: userEmail,
      });
      setSsoData(data);
    } catch (err: any) {
      console.error('[HubbleCouponsSection] Session load failed:', err);
      setLoadError(err.message || 'Failed to connect to Hubble Gift Card Store');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('[HubbleCouponsSection] Message received from Hubble SDK:', data);

      if (data.type === 'TRANSACTION_COMPLETE' || data.type === 'ORDER_SUCCESS') {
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
    } catch (e) {
      // Ignore non-JSON strings
    }
  };

  // Injected JS/CSS script to enforce dark mode safely
  const injectedCSSBeforeLoad = `
    (function() {
      try {
        if (document.documentElement) {
          document.documentElement.classList.add('dark');
          document.documentElement.setAttribute('data-theme', 'dark');
          document.documentElement.setAttribute('theme', 'dark');
          document.documentElement.style.backgroundColor = '#050507';
        }
      } catch(e) {}
    })();
    true;
  `;

  const injectedCSSAfterLoad = `
    (function() {
      try {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
        document.documentElement.setAttribute('theme', 'dark');
        document.documentElement.style.backgroundColor = '#050507';
        if (document.body) {
          document.body.classList.add('dark');
          document.body.style.backgroundColor = '#050507';
        }

        if (document.head && !document.getElementById('cikka-custom-styles')) {
          const style = document.createElement('style');
          style.id = 'cikka-custom-styles';
          style.innerHTML = \`
            html, body {
              background-color: #050507 !important;
              color: #FFFFFF !important;
            }
            /* Hide internal search bar header & specific back buttons in Hubble store web view */
            div[class*="searchBar"],
            div[class*="SearchBar"],
            header input[type="search"],
            header input[type="text"],
            form[class*="search"],
            input[placeholder*="Search brands"],
            input[placeholder*="search brands"],
            button[aria-label*="Back"],
            button[aria-label*="back"],
            a[aria-label*="Back"],
            a[aria-label*="back"],
            .back-btn,
            .back-button,
            .backIcon,
            .BackIcon,
            [data-testid*="back-btn"],
            [data-testid*="back-button"],
            header button[class*="back-"],
            header a[class*="back-"] {
              display: none !important;
            }
          \`;
          document.head.appendChild(style);
        }
      } catch(e) {}
    })();
    true;
  `;

  return (
    <View style={styles.container}>
      {initialLoading && (
        <View style={styles.loadingOverlay}>
          <HubbleSkeletonView />
        </View>
      )}

      {loadError ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Coupons Unavailable</Text>
          <Text style={styles.errorSubtitle}>{loadError}</Text>
          <TouchableOpacity
            style={{
              marginTop: 16,
              paddingHorizontal: 20,
              paddingVertical: 10,
              backgroundColor: '#6D28D9',
              borderRadius: 8,
            }}
            onPress={() => loadHubbleSession()}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        ssoData?.embedUrl && (
          <WebView
            ref={webViewRef}
            key={key}
            source={{ uri: ssoData.embedUrl }}
            onMessage={handleMessage}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
            mixedContentMode="always"
            allowsInlineMediaPlayback={true}
            startInLoadingState={true}
            renderLoading={() => <HubbleSkeletonView />}
            injectedJavaScript={injectedCSSAfterLoad}
            injectedJavaScriptBeforeContentLoaded={injectedCSSBeforeLoad}
            cacheEnabled={false}
            cacheMode="LOAD_NO_CACHE"
            androidLayerType="hardware"
            nestedScrollEnabled={true}
            scrollEnabled={true}
            overScrollMode="always"
            showsVerticalScrollIndicator={true}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('[HubbleCouponsSection] WebView error:', nativeEvent);
              setLoadError('Failed to load store content. Please check network connection.');
            }}
            style={styles.webview}
          />
        )
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: SCREEN_HEIGHT - 180,
    backgroundColor: '#050507',
  },
  webview: {
    flex: 1,
    minHeight: SCREEN_HEIGHT - 180,
    backgroundColor: '#050507',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050507',
    zIndex: 10,
  },
  webLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050507',
  },
  errorContainer: {
    flex: 1,
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#050507',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  errorSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
  },
  skeletonContainer: {
    flex: 1,
    padding: 16,
    backgroundColor: '#050507',
  },
  skeletonBanner: {
    height: 130,
    width: '100%',
    marginBottom: 16,
  },
  skeletonPillsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  skeletonPill: {
    height: 32,
    width: 76,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  skeletonCard: {
    width: (Dimensions.get('window').width - 44) / 2,
    backgroundColor: '#12101E',
    borderRadius: 16,
    padding: 10,
    gap: 8,
  },
  skeletonCardImage: {
    height: 90,
    width: '100%',
  },
  skeletonCardText1: {
    height: 14,
    width: '75%',
  },
  skeletonCardText2: {
    height: 12,
    width: '45%',
  },
});
