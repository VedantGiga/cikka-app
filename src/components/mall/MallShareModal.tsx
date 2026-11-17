import '@/utils/applyGlobalFont';
import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Image,
  Modal,
  Platform,
  Animated,
  Linking,
  Share,
  Vibration,
  Easing,
} from 'react-native';
import { BlurView } from 'expo-blur';
import ViewShot, { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import Svg, {
  Path,
  Line,
  Circle,
  Polyline,
  Rect,
} from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { getCIPointsForPrice } from '@/data/mallCatalog';
import type { MallProduct } from '@/screens/MallScreen';
import { copyToClipboard } from '@/utils/clipboard';
import { buildProductShareMessage } from '@/utils/shareLinks';

const { width: SCREEN_W } = Dimensions.get('window');

const CI_COIN_IMAGE = require('../../../assets/images/ci-coin.png');
const CIKKA_LOGO_IMAGE = require('../../../assets/images/cikka-logo.png');

export interface MallShareModalProps {
  visible: boolean;
  product: MallProduct | null;
  onClose: () => void;
  isRewardStore?: boolean;
  isDirectContent?: boolean;
}

export function MallShareModal({
  visible,
  product,
  onClose,
  isRewardStore = false,
  isDirectContent = false,
}: MallShareModalProps) {
  const [activeTab, setActiveTab] = useState<'link' | 'qr'>('link');
  const [copied, setCopied] = useState(false);
  const [sharingPass, setSharingPass] = useState(false);
  const shareCardCanvasRef = useRef<any>(null);

  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setActiveTab('link');
      setCopied(false);
      setSharingPass(false);
      scaleAnim.setValue(0.92);
      opacityAnim.setValue(0);

      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          damping: 18,
          mass: 0.8,
          stiffness: 140,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 160,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  if (!visible && !product) return null;
  if (!product) return null;

  const ciPts = getCIPointsForPrice(product.price, 1);
  const rewardPoints = Number((product as any).ptsNum ?? product.price ?? 0);
  const rewardPtsDisplay = `${Math.round(rewardPoints).toLocaleString('en-IN')} CI Pts`;
  const productImage =
    product.image ||
    (product as any).imageUrl ||
    (product as any).imageUrls?.[0] ||
    'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80';

  const sharedPayload = buildProductShareMessage({
    id: product.id || 'p1',
    title: product.title,
    brand: product.brand,
    price: product.price,
    points: rewardPoints,
    image: productImage,
    isRewardStore,
  });
  const fullUrl = sharedPayload.url;
  const shareUrl = fullUrl.replace(/^https?:\/\//, '');
  const shareTitle = isRewardStore
    ? `${product.title} • Cikka Reward Store`
    : `${product.title} • Cikka Mall`;
  const shareText = isRewardStore
    ? `${product.title}\nRedeem for ${rewardPtsDisplay} on Cikka Reward Store\n\n${fullUrl}`
    : `${product.brand ? `${product.brand} ` : ''}${product.title} — ₹${Math.round(product.price).toLocaleString('en-IN')}\nEarn +${ciPts} CI Points on Cikka Mall\n\n${fullUrl}`;

  const copyLink = async () => {
    try {
      Vibration.vibrate(20);
      await copyToClipboard(fullUrl);
    } catch (_) { }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const captureAestheticSharePass = async (): Promise<string | null> => {
    if (!shareCardCanvasRef.current) return null;
    try {
      await new Promise((r) => setTimeout(r, 120));
      const uri = await captureRef(shareCardCanvasRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
      });
      return uri;
    } catch (e) {
      console.warn('[MallShareModal] captureRef failed:', e);
      return null;
    }
  };

  const shareToWhatsApp = async () => {
    setSharingPass(true);
    try {
      const uri = await captureAestheticSharePass();
      await copyToClipboard(shareText);

      if (Platform.OS === 'ios' && uri) {
        await Share.share({
          message: shareText,
          url: uri,
          title: shareTitle,
        });
        return;
      }

      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: shareTitle,
          UTI: 'public.png',
        });
        return;
      }

      const encoded = encodeURIComponent(shareText);
      const waUrl = `whatsapp://send?text=${encoded}`;
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) {
        await Linking.openURL(waUrl);
      } else {
        await Linking.openURL(`https://wa.me/?text=${encoded}`);
      }
    } catch (_) {
      await Share.share({ message: shareText, url: fullUrl, title: shareTitle });
    } finally {
      setSharingPass(false);
    }
  };

  const shareToInstagram = async () => {
    setSharingPass(true);
    try {
      const uri = await captureAestheticSharePass();
      await copyToClipboard(shareText);

      if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: shareTitle,
          UTI: 'public.png',
        });
        return;
      }

      const igUrl = 'instagram://app';
      const supported = await Linking.canOpenURL(igUrl);
      if (supported) {
        await Linking.openURL(igUrl);
      }
  } catch (_) {
  } finally {
    setSharingPass(false);
  }
};

const shareToX = async () => {
  setSharingPass(true);
  try {
    const uri = await captureAestheticSharePass();
    await copyToClipboard(shareText);

    if (uri && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: shareTitle,
        UTI: 'public.png',
      });
      return;
    }

    const encoded = encodeURIComponent(shareText);
    const xUrl = `twitter://post?message=${encoded}`;
    const supported = await Linking.canOpenURL(xUrl);
    if (supported) {
      await Linking.openURL(xUrl);
    } else {
      await Linking.openURL(`https://twitter.com/intent/tweet?text=${encoded}`);
    }
  } catch (_) {
    await Share.share({ message: shareText, url: fullUrl, title: shareTitle });
  } finally {
    setSharingPass(false);
  }
};

const shareMore = async () => {
  setSharingPass(true);
  try {
    const uri = await captureAestheticSharePass();
    await copyToClipboard(shareText);

    if (uri && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: shareTitle,
        UTI: 'public.png',
      });
      return;
    }

    await Share.share({
      title: shareTitle,
      message: shareText,
      url: uri || fullUrl,
    });
} catch (_) {
} finally {
  setSharingPass(false);
}
  };

const renderCardContent = () => (
  <Animated.View
    style={[
      styles.shareCard,
      {
        opacity: opacityAnim,
        transform: [{ scale: scaleAnim }],
      },
    ]}
    pointerEvents="box-none"
  >
    {/* Top Header */}
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        <View style={styles.shareIconCircle}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#9333EA" strokeWidth={2.2}>
            <Circle cx="18" cy="5" r="3" />
            <Circle cx="6" cy="12" r="3" />
            <Circle cx="18" cy="19" r="3" />
            <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </Svg>
        </View>
        <Text style={styles.headerTitle}>Share Privilege Product</Text>
      </View>

      <TouchableOpacity style={styles.closeBtn} activeOpacity={0.8} onPress={handleClose}>
        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth={2.2}>
          <Line x1="18" y1="6" x2="6" y2="18" />
          <Line x1="6" y1="6" x2="18" y2="18" />
        </Svg>
      </TouchableOpacity>
    </View>

    {/* 2-Option Switcher: Copy Link | QR Code */}
    <View style={styles.tabSwitcher}>
      <TouchableOpacity
        style={[styles.tabBtn, activeTab === 'link' && styles.tabBtnActive]}
        activeOpacity={0.85}
        onPress={() => setActiveTab('link')}
      >
        <Text style={[styles.tabBtnText, activeTab === 'link' && styles.tabBtnTextActive]}>
          Copy Link
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.tabBtn, activeTab === 'qr' && styles.tabBtnActive]}
        activeOpacity={0.85}
        onPress={() => setActiveTab('qr')}
      >
        <Text style={[styles.tabBtnText, activeTab === 'qr' && styles.tabBtnTextActive]}>
          QR Code
        </Text>
      </TouchableOpacity>
    </View>

    {/* Product Preview Card with Official CI Coin Logo instead of purple dot */}
    <View style={styles.productCard}>
      <View style={styles.productThumbWrap}>
        <Image
          source={{
            uri: productImage,
          }}
          style={styles.productThumb}
          resizeMode="cover"
        />
      </View>

      <View style={styles.productInfoCol}>
        <Text style={styles.productBrandText} numberOfLines={1}>
          {product.brand?.toUpperCase() || 'OFFICIAL PARTNER'}
        </Text>
        <Text style={styles.productTitleText} numberOfLines={1}>
          {product.title}
        </Text>
        <View style={styles.productPriceRow}>
          {isRewardStore ? (
            <>
              <Text style={[styles.productPriceVal, { color: '#8B5CF6' }]}>
                {rewardPtsDisplay}
              </Text>
              <View style={styles.productPointsBadge}>
                <Image
                  source={CI_COIN_IMAGE}
                  style={styles.ciCoinBadge}
                  resizeMode="contain"
                />
                <Text style={[styles.productPointsVal, { color: '#10B981', fontWeight: '800' }]}>
                  0 CASH
                </Text>
              </View>
            </>
          ) : (
            <>
              <Text style={styles.productPriceVal}>
                ₹{product.price.toLocaleString('en-IN')}
              </Text>
              <View style={styles.productPointsBadge}>
                <Image
                  source={CI_COIN_IMAGE}
                  style={styles.ciCoinBadge}
                  resizeMode="contain"
                />
                <Text style={styles.productPointsVal}>
                  +{ciPts} CI Pts
                </Text>
              </View>
            </>
          )}
        </View>
      </View>
    </View>

    {/* TAB 1: Copy Link & Social Platforms */}
    {activeTab === 'link' && (
      <View style={styles.tabContent}>
        {/* Product Link Input & Copy Button */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>PRODUCT LINK</Text>
          <View style={styles.linkBar}>
            <Text style={styles.linkText} numberOfLines={1}>
              {shareUrl}
            </Text>
            <TouchableOpacity
              style={[styles.copyPillBtn, copied && styles.copyPillBtnSuccess]}
              activeOpacity={0.85}
              onPress={copyLink}
            >
              <Text style={styles.copyPillBtnText}>
                {copied ? 'Copied! ✓' : 'Copy'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Social Platforms Row (4 Columns) with PNG Card Generation */}
        <View style={styles.fieldSection}>
          <Text style={styles.fieldLabel}>SHARE AESTHETIC CARD & LINK</Text>
          <View style={styles.socialGrid}>
            {/* WhatsApp */}
              <TouchableOpacity
                style={styles.socialBtn}
                activeOpacity={0.8}
                disabled={sharingPass}
                onPress={shareToWhatsApp}
              >
                <View style={styles.socialIconBox}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="#25D366">
                    <Path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.143 4.174 4.286-1.124z" />
                  </Svg>
                </View>
                <Text style={styles.socialLabel}>WhatsApp</Text>
              </TouchableOpacity>

                {/* IG Feed / Story */}
                <TouchableOpacity
                  style={styles.socialBtn}
                  activeOpacity={0.8}
                  disabled={sharingPass}
                  onPress={shareToInstagram}
                >
                  <View style={styles.socialIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#E4405F" strokeWidth={2}>
                      <Rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <Line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </Svg>
                  </View>
                  <Text style={styles.socialLabel}>Instagram</Text>
                </TouchableOpacity>

                  {/* Twitter / X */}
                  <TouchableOpacity
                    style={styles.socialBtn}
                    activeOpacity={0.8}
                    disabled={sharingPass}
                    onPress={shareToX}
                  >
                    <View style={styles.socialIconBox}>
                        <Svg width={18} height={18} viewBox="0 0 24 24" fill="#000000">
                          <Path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </Svg>
                    </View>
                    <Text style={styles.socialLabel}>X (Twitter)</Text>
                  </TouchableOpacity>

                    {/* More / Native */}
                    <TouchableOpacity
                      style={styles.socialBtn}
                      activeOpacity={0.8}
                      disabled={sharingPass}
                      onPress={shareMore}
                    >
                      <View style={styles.socialIconBox}>
                          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                            <Circle cx="18" cy="5" r="3" />
                            <Circle cx="6" cy="12" r="3" />
                            <Circle cx="18" cy="19" r="3" />
                            <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                            <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                          </Svg>
                      </View>
                      <Text style={styles.socialLabel}>More</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
      )}

              {/* TAB 2: QR Code View */}
              {activeTab === 'qr' && (
                    <View style={styles.qrContentWrap}>
                      <Text style={styles.qrHeaderLabel}>SCAN TO VIEW PRIVILEGE PRODUCT</Text>

                        <View style={styles.qrMatrixWrap}>
                          <QRCode
                            value={fullUrl}
                            size={132}
                            color="#09090B"
                            backgroundColor="#FFFFFF"
                            ecl="H"
                            quietZone={2}
                          />
                          <View style={styles.qrLogoCenterBadge} pointerEvents="none">
                            <CikkaLogo size={22} variant="purple" />
                          </View>
                        </View>

                        <Text style={styles.qrSubtitle}>
                          Scan with any smartphone camera to open directly in Cikka Mall
                        </Text>

                        {/* Full Width Copy Link Button */}
                        <TouchableOpacity
                          style={[styles.qrCopyFullBtn, copied && styles.copyPillBtnSuccess]}
                          activeOpacity={0.85}
                          onPress={copyLink}
                        >
                          <Text style={styles.qrCopyFullBtnText}>
                            {copied ? 'Copied to Clipboard! ✓' : 'Copy Product Link'}
                          </Text>
                        </TouchableOpacity>
                      </View>
      )}
                    </Animated.View>
                    );

  /**
   * Premium & Aesthetic White Background Product Card PNG
   * Minimal text, luxury editorial typography, hero image, CI Coin logo & QR Code.
   */
  const renderAestheticShareCard = () => (
                    <View style={styles.offscreenCapture} pointerEvents="none" collapsable={false}>
                      <ViewShot
                        ref={shareCardCanvasRef}
                        options={{ format: 'png', quality: 1.0 }}
                        style={styles.aestheticShotCanvas}
                      >
                        {/* Luxury Top Header */}
                        <View style={styles.shotHeader}>
                          <View style={styles.shotHeaderTagWrap}>
                            <View style={styles.shotHeaderDot} />
                            <Text style={styles.shotHeaderTag}>
                              {isRewardStore ? 'CIKKA REWARD STORE' : 'CIKKA PRIVILEGE MALL'}
                            </Text>
                          </View>

          <View style={styles.shotCikkaBrandWrap}>
                                  <Image
                                    source={CIKKA_LOGO_IMAGE}
                                    style={styles.shotCikkaLogo}
                                    resizeMode="contain"
                                  />
                                  <Text style={styles.shotCikkaText}>CIKKA</Text>
                                </View>
                            </View>

                            {/* Hero Product Image */}
                            <View style={styles.shotImageWrap}>
                              <Image
                                source={{ uri: productImage }}
                                style={styles.shotImage}
                                resizeMode="cover"
                              />
                        </View>

                  {/* Product Details Section - Minimal & Aesthetic */}
                  <View style={styles.shotBody}>
                    <View style={styles.shotBrandRow}>
                      <Text style={styles.shotBrandText} numberOfLines={1}>
                        {product.brand?.toUpperCase() || 'OFFICIAL PARTNER'}
                      </Text>
                      <View style={styles.shotRatingWrap}>
                        <Text style={styles.shotStar}>★</Text>
                        <Text style={styles.shotRatingScore}>
                          {product.rating ? product.rating.toFixed(1) : '4.9'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.shotTitleText} numberOfLines={2}>
                      {product.title}
                    </Text>

                    <Text style={styles.shotSubtitleText} numberOfLines={1}>
                      {product.specs?.join(' • ') || 'Premium Quality • Official Cikka Privilege'}
                    </Text>

                    {/* Price & Reward Row */}
                    <View style={styles.shotPriceRow}>
                      <View>
                        <Text style={styles.shotPriceLabel}>
                          {isRewardStore ? 'REWARD PRICE' : 'EXCLUSIVE PRICE'}
                        </Text>
                        <Text style={styles.shotPriceValue}>
                          {isRewardStore ? rewardPtsDisplay : `₹${product.price.toLocaleString('en-IN')}`}
                        </Text>
                      </View>

                      <View style={styles.shotRewardPill}>
                        <Image
                          source={CI_COIN_IMAGE}
                          style={styles.shotCoinIcon}
                          resizeMode="contain"
                        />
                        <Text style={styles.shotRewardPillText}>
                          {isRewardStore ? '0 CASH REQUIRED' : `+${ciPts} CI Points`}
                        </Text>
                      </View>
                    </View>

                    {/* Minimal Divider */}
                    <View style={styles.shotDivider} />

                    {/* Footer Bar with Link Watermark & QR Code */}
                    <View style={styles.shotFooterRow}>
                      <View style={styles.shotFooterLeft}>
                        <Text style={styles.shotFooterSite}>cikka.com/mall</Text>
                        <Text style={styles.shotFooterTagline}>
                          Scan or open link to view & earn CI Points
                        </Text>
                      </View>

                      <View style={styles.shotQrWrap}>
                        <QRCode
                          value={fullUrl}
                          size={44}
                          color="#0F172A"
                          backgroundColor="#FFFFFF"
                          ecl="M"
                          quietZone={1}
                        />
                      </View>
                    </View>
                  </View>
                </ViewShot>
    </View>
          );

          return (
          <>
            {isDirectContent ? (
              <>
                {renderCardContent()}
                {renderAestheticShareCard()}
              </>
            ) : (
              <Modal
                visible={visible}
                transparent
                animationType="none"
                onRequestClose={handleClose}
                statusBarTranslucent
              >
                <View style={styles.modalRoot}>
                  <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill}>
                    <TouchableOpacity
                      style={StyleSheet.absoluteFill}
                      activeOpacity={1}
                      onPress={handleClose}
                    />
                  </BlurView>

                  {renderCardContent()}
                  {renderAestheticShareCard()}
                </View>
              </Modal>
            )}
          </>
          );
}

          const styles = StyleSheet.create({
            modalRoot: {
            flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(5, 5, 12, 0.45)',
          paddingHorizontal: 20,
  },
          shareCard: {
            width: '100%',
          maxWidth: 356,
          backgroundColor: '#FFFFFF',
          borderRadius: 24,
          padding: 18,
          gap: 14,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 16 },
          shadowOpacity: 0.22,
          shadowRadius: 28,
          elevation: 8,
          borderWidth: 1,
          borderColor: '#E2E8F0',
  },

          /* Header */
          headerRow: {
            flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 2,
  },
          headerLeft: {
            flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
  },
          shareIconCircle: {
            width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: '#F3E8FF',
          alignItems: 'center',
          justifyContent: 'center',
  },
          headerTitle: {
            fontSize: 14,
          fontFamily: 'Inter_800ExtraBold',
          color: '#0F172A',
          letterSpacing: -0.2,
  },
          closeBtn: {
            width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: '#F1F5F9',
          alignItems: 'center',
          justifyContent: 'center',
  },

          /* Switcher Tabs */
          tabSwitcher: {
            flexDirection: 'row',
          alignItems: 'center',
          padding: 3.5,
          borderRadius: 12,
          backgroundColor: '#F1F5F9',
          borderWidth: 1,
          borderColor: '#E2E8F0',
  },
          tabBtn: {
            flex: 1,
          paddingVertical: 6,
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
  },
          tabBtnActive: {
            backgroundColor: '#09090B',
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 1 },
          shadowOpacity: 0.15,
          shadowRadius: 2,
          elevation: 2,
  },
          tabBtnText: {
            fontSize: 11,
          fontFamily: 'Inter_700Bold',
          color: '#64748B',
  },
          tabBtnTextActive: {
            color: '#FFFFFF',
  },

          /* Product Compact Card */
          productCard: {
            flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          padding: 10,
          borderRadius: 14,
          backgroundColor: '#F8FAFC',
          borderWidth: 1,
          borderColor: '#E2E8F0',
  },
          productThumbWrap: {
            width: 48,
          height: 48,
          borderRadius: 10,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          overflow: 'hidden',
  },
          productThumb: {
            width: '100%',
          height: '100%',
  },
          productInfoCol: {
            flex: 1,
          gap: 2,
  },
          productBrandText: {
            fontSize: 9,
          fontFamily: 'Inter_800ExtraBold',
          color: '#64748B',
          letterSpacing: 0.5,
  },
          productTitleText: {
            fontSize: 11.5,
          fontFamily: 'Inter_700Bold',
          color: '#0F172A',
  },
          productPriceRow: {
            flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
  },
          productPriceVal: {
            fontSize: 12,
          fontFamily: 'Inter_900Black',
          color: '#0F172A',
  },
          productPointsBadge: {
            flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#F3E8FF',
          paddingHorizontal: 7,
          paddingVertical: 2.5,
          borderRadius: 8,
          gap: 3.5,
  },
          ciCoinBadge: {
            width: 12,
          height: 12,
  },
          productPointsVal: {
          fontSize: 10,
          fontFamily: 'Inter_800ExtraBold',
          color: '#7E22CE',
  },

          /* Tab Content */
          tabContent: {
            gap: 16,
          marginTop: 2,
  },
          fieldSection: {
            gap: 7,
  },
          fieldLabel: {
            fontSize: 10,
          fontFamily: 'Inter_800ExtraBold',
          color: '#94A3B8',
          letterSpacing: 0.8,
  },
          linkBar: {
            flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingLeft: 12,
          paddingRight: 5,
          paddingVertical: 5,
          borderRadius: 12,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
  },
          linkText: {
            flex: 1,
          fontSize: 12,
          fontFamily: 'Inter_500Medium',
          color: '#334155',
          marginRight: 8,
  },
          copyPillBtn: {
            paddingHorizontal: 14,
          paddingVertical: 6.5,
          borderRadius: 8,
          backgroundColor: '#09090B',
          alignItems: 'center',
          justifyContent: 'center',
  },
          copyPillBtnSuccess: {
            backgroundColor: '#10B981',
  },
          copyPillBtnText: {
            fontSize: 11.5,
          fontFamily: 'Inter_700Bold',
          color: '#FFFFFF',
  },

          /* Social Grid */
          socialGrid: {
            flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 2,
  },
          socialBtn: {
            alignItems: 'center',
          gap: 6,
  },
          socialIconBox: {
            width: 46,
          height: 46,
          borderRadius: 13,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: '#E2E8F0',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 1 },
          shadowOpacity: 0.04,
          shadowRadius: 2,
          elevation: 1,
  },
          socialLabel: {
            fontSize: 10,
          fontFamily: 'Inter_700Bold',
          color: '#1E293B',
          textAlign: 'center',
  },

          /* QR Code View */
          qrContentWrap: {
            alignItems: 'center',
          justifyContent: 'center',
          paddingVertical: 10,
          gap: 12,
  },
          qrHeaderLabel: {
            fontSize: 10,
          fontFamily: 'Inter_800ExtraBold',
          color: '#94A3B8',
          letterSpacing: 0.8,
  },
          qrMatrixWrap: {
            width: 148,
          height: 148,
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          padding: 6,
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 2 },
          shadowOpacity: 0.06,
          shadowRadius: 6,
          elevation: 2,
  },
          qrLogoCenterBadge: {
            position: 'absolute',
          width: 32,
          height: 32,
          borderRadius: 8,
          backgroundColor: '#FFFFFF',
          borderWidth: 1.5,
          borderColor: '#F1F5F9',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 3,
          elevation: 3,
  },
          qrSubtitle: {
            fontSize: 10.5,
          fontFamily: 'Inter_500Medium',
          color: '#64748B',
          textAlign: 'center',
  },
          qrCopyFullBtn: {
            width: '100%',
          height: 44,
          borderRadius: 12,
          backgroundColor: '#09090B',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
  },
          qrCopyFullBtnText: {
            fontSize: 13,
          fontFamily: 'Inter_700Bold',
          color: '#FFFFFF',
  },

          /* ── Aesthetic White Background Share Pass Canvas (Offscreen for ViewShot) ── */
          offscreenCapture: {
            position: 'absolute',
          top: 0,
          left: 0,
          zIndex: -999,
          opacity: 0.01,
  },
          aestheticShotCanvas: {
            width: 360,
          backgroundColor: '#FFFFFF',
          borderRadius: 24,
          padding: 18,
          borderWidth: 1,
          borderColor: '#E2E8F0',
  },
          shotHeader: {
            flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12,
  },
          shotHeaderTagWrap: {
            flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
  },
          shotHeaderDot: {
            width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: '#9333EA',
  },
          shotHeaderTag: {
            fontSize: 9.5,
          fontFamily: 'Inter_800ExtraBold',
          color: '#64748B',
          letterSpacing: 1.0,
  },
          shotCikkaBrandWrap: {
            flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
  },
          shotCikkaLogo: {
            width: 16,
          height: 16,
  },
          shotCikkaText: {
            fontSize: 12,
          fontFamily: 'Inter_900Black',
          color: '#0F172A',
          letterSpacing: 0.8,
  },
          shotImageWrap: {
            width: '100%',
          height: 340,
          borderRadius: 18,
          backgroundColor: '#F8FAFC',
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: '#F1F5F9',
  },
          shotImage: {
            width: '100%',
          height: '100%',
  },
          shotBody: {
            paddingTop: 14,
  },
          shotBrandRow: {
            flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 4,
  },
          shotBrandText: {
            fontSize: 10.5,
          fontFamily: 'Inter_800ExtraBold',
          color: '#64748B',
          letterSpacing: 0.8,
  },
          shotRatingWrap: {
            flexDirection: 'row',
          alignItems: 'center',
          gap: 3,
  },
          shotStar: {
            color: '#F59E0B',
          fontSize: 12,
  },
          shotRatingScore: {
            fontSize: 11.5,
          fontFamily: 'Inter_800ExtraBold',
          color: '#0F172A',
  },
          shotTitleText: {
            fontSize: 16.5,
          fontFamily: 'Inter_800ExtraBold',
          color: '#0F172A',
          lineHeight: 22,
          marginBottom: 4,
  },
          shotSubtitleText: {
            fontSize: 11,
          fontFamily: 'Inter_500Medium',
          color: '#94A3B8',
          marginBottom: 12,
  },
          shotPriceRow: {
            flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
  },
          shotPriceLabel: {
            fontSize: 9,
          fontFamily: 'Inter_800ExtraBold',
          color: '#94A3B8',
          letterSpacing: 0.8,
          marginBottom: 2,
  },
          shotPriceValue: {
            fontSize: 22,
          fontFamily: 'Inter_900Black',
          color: '#0F172A',
          lineHeight: 26,
  },
          shotRewardPill: {
            flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#F3E8FF',
          paddingHorizontal: 11,
          paddingVertical: 6,
          borderRadius: 12,
          gap: 5,
  },
          shotCoinIcon: {
            width: 15,
          height: 15,
  },
          shotRewardPillText: {
            fontSize: 12,
          fontFamily: 'Inter_800ExtraBold',
          color: '#7E22CE',
  },
          shotDivider: {
            height: 1,
          backgroundColor: '#F1F5F9',
          marginVertical: 12,
  },
          shotFooterRow: {
            flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
  },
          shotFooterLeft: {
            flex: 1,
          marginRight: 10,
  },
          shotFooterSite: {
            fontSize: 11,
          fontFamily: 'Inter_700Bold',
          color: '#64748B',
          marginBottom: 2,
  },
          shotFooterTagline: {
            fontSize: 9.5,
          fontFamily: 'Inter_500Medium',
          color: '#94A3B8',
  },
          shotQrWrap: {
            width: 52,
          height: 52,
          backgroundColor: '#FFFFFF',
          borderRadius: 8,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          alignItems: 'center',
          justifyContent: 'center',
  },
});

          export default MallShareModal;
