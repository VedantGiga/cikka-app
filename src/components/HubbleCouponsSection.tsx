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
              color: #F8FAFC !important;
            }

            /* Scope header-only hiding for top search bar & main back buttons (never inside modals) */
            body > header div[class*="searchBar"],
            body > header div[class*="SearchBar"],
            body > header input[type="search"],
            body > header input[type="text"],
            body > header form[class*="search"],
            header button[aria-label*="Back"],
            header button[aria-label*="back"],
            header a[aria-label*="Back"],
            header a[aria-label*="back"],
            header .backIcon,
            header .BackIcon,
            header [data-testid*="back-btn"] {
              display: none !important;
            }

            /* Premium Dark Theme for Modals, Popups, Dialogs, Bottom Sheets & Overlays */
            div[role="dialog"],
            div[class*="modal"],
            div[class*="Modal"],
            div[class*="popup"],
            div[class*="Popup"],
            div[class*="dialog"],
            div[class*="Dialog"],
            div[class*="drawer"],
            div[class*="Drawer"],
            div[class*="bottomSheet"],
            div[class*="BottomSheet"],
            div[class*="sheet"],
            div[class*="Sheet"] {
              background-color: #12101E !important;
              background: #12101E !important;
              color: #FFFFFF !important;
              border: 1px solid rgba(255, 255, 255, 0.15) !important;
              border-radius: 24px 24px 0 0 !important;
              box-shadow: 0 -10px 40px rgba(0, 0, 0, 0.9) !important;
              padding-bottom: 85px !important;
              max-height: 88vh !important;
              overflow-y: auto !important;
            }

            /* Modal inner elements & text visibility */
            div[role="dialog"] p, div[role="dialog"] span, div[role="dialog"] h1, div[role="dialog"] h2, div[role="dialog"] h3, div[role="dialog"] label, div[role="dialog"] div,
            div[class*="modal"] p, div[class*="modal"] span, div[class*="modal"] h1, div[class*="modal"] h2, div[class*="modal"] h3, div[class*="modal"] label, div[class*="modal"] div,
            div[class*="popup"] p, div[class*="popup"] span, div[class*="popup"] h1, div[class*="popup"] h2, div[class*="popup"] h3, div[class*="popup"] label, div[class*="popup"] div,
            div[class*="bottomSheet"] p, div[class*="bottomSheet"] span, div[class*="bottomSheet"] h1, div[class*="bottomSheet"] h2, div[class*="bottomSheet"] h3 {
              color: #F8FAFC !important;
              opacity: 1 !important;
              visibility: visible !important;
            }

            /* Warning / Notice banners inside Modals */
            div[role="dialog"] [class*="warning"], div[class*="modal"] [class*="warning"], div[class*="popup"] [class*="warning"],
            div[role="dialog"] [class*="alert"], div[class*="modal"] [class*="alert"], div[class*="popup"] [class*="alert"],
            div[role="dialog"] [class*="notice"], div[class*="modal"] [class*="notice"] {
              color: #FBBF24 !important;
              background-color: rgba(251, 191, 36, 0.12) !important;
              border: 1px solid rgba(251, 191, 36, 0.3) !important;
              border-radius: 12px !important;
              padding: 12px 16px !important;
              margin-top: 8px !important;
              margin-bottom: 12px !important;
            }

            /* Action Buttons inside Modals / Popups / Bottom Sheets */
            div[role="dialog"] button,
            div[class*="modal"] button,
            div[class*="popup"] button,
            div[class*="dialog"] button,
            div[class*="bottomSheet"] button,
            div[role="dialog"] a[role="button"],
            div[class*="modal"] a[role="button"],
            div[class*="bottomSheet"] a[role="button"] {
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              opacity: 1 !important;
              visibility: visible !important;
              font-weight: 800 !important;
              font-size: 15px !important;
              border-radius: 14px !important;
              padding: 14px 20px !important;
              min-height: 48px !important;
              margin-top: 14px !important;
              margin-bottom: 16px !important;
              cursor: pointer !important;
            }

            /* Primary Action Buttons (Proceed/Pay/Buy/Confirm) */
            div[role="dialog"] button[class*="primary"],
            div[role="dialog"] button[type="submit"],
            div[class*="modal"] button[class*="primary"],
            div[class*="modal"] button[type="submit"],
            div[class*="popup"] button[class*="primary"],
            div[class*="bottomSheet"] button[class*="primary"],
            div[class*="bottomSheet"] button,
            div[role="dialog"] button:not([class*="secondary"]):not([class*="close"]):not([class*="cancel"]) {
              background: linear-gradient(135deg, #7C3AED, #6D28D9) !important;
              background-color: #7C3AED !important;
              color: #FFFFFF !important;
              border: none !important;
              box-shadow: 0 6px 20px rgba(124, 58, 237, 0.45) !important;
            }

            /* Secondary / Cancel / Dismiss Buttons */
            div[role="dialog"] button[class*="secondary"],
            div[role="dialog"] button[class*="cancel"],
            div[role="dialog"] button[class*="close"],
            div[class*="modal"] button[class*="secondary"],
            div[class*="modal"] button[class*="cancel"],
            div[class*="popup"] button[class*="secondary"],
            div[class*="bottomSheet"] button[class*="secondary"] {
              background: rgba(255, 255, 255, 0.1) !important;
              background-color: rgba(255, 255, 255, 0.1) !important;
              color: #E2E8F0 !important;
              border: 1px solid rgba(255, 255, 255, 0.2) !important;
            }

            /* Input fields inside Modals */
            div[role="dialog"] input,
            div[class*="modal"] input,
            div[class*="popup"] input {
              background-color: #09090D !important;
              color: #FFFFFF !important;
              border: 1px solid #3F3F46 !important;
              border-radius: 10px !important;
              padding: 10px 14px !important;
            }
          \`;
          document.head.appendChild(style);
        }

        // Polling observer for dynamic popups and bottom sheets
        setInterval(function() {
          try {
            var dialogs = document.querySelectorAll('div[role="dialog"], div[class*="modal"], div[class*="Modal"], div[class*="popup"], div[class*="Popup"], div[class*="dialog"], div[class*="Dialog"], div[class*="bottomSheet"], div[class*="BottomSheet"]');
            dialogs.forEach(function(el) {
              if (el.style.backgroundColor !== 'rgb(18, 16, 30)') {
                el.style.setProperty('background-color', '#12101E', 'important');
                el.style.setProperty('color', '#FFFFFF', 'important');
                el.style.setProperty('padding-bottom', '85px', 'important');
              }
              
              var textNodes = el.querySelectorAll('p, span, div, h1, h2, h3, h4, label, strong');
              textNodes.forEach(function(txt) {
                if (txt.offsetHeight > 0 || txt.offsetWidth > 0) {
                  txt.style.setProperty('opacity', '1', 'important');
                  txt.style.setProperty('visibility', 'visible', 'important');
                  if (!txt.style.color || txt.style.color === 'rgb(255, 255, 255)' || txt.style.color === 'white') {
                    txt.style.setProperty('color', '#F8FAFC', 'important');
                  }
                }
              });

              var btns = el.querySelectorAll('button, a[role="button"], input[type="button"], input[type="submit"]');
              btns.forEach(function(btn) {
                btn.style.setProperty('display', 'flex', 'important');
                btn.style.setProperty('opacity', '1', 'important');
                btn.style.setProperty('visibility', 'visible', 'important');
                btn.style.setProperty('min-height', '48px', 'important');
                if (!btn.style.backgroundColor || btn.style.backgroundColor === 'transparent' || btn.style.backgroundColor === 'rgba(0, 0, 0, 0)') {
                  btn.style.setProperty('background-color', '#7C3AED', 'important');
                  btn.style.setProperty('color', '#FFFFFF', 'important');
                }
              });
            });
          } catch(e) {}
        }, 600);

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
    minHeight: SCREEN_HEIGHT - 260,
    backgroundColor: '#050507',
  },
  webview: {
    flex: 1,
    minHeight: SCREEN_HEIGHT - 260,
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
