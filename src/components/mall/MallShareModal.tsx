import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { getCIPointsForPrice, isSpecialSellerProduct } from '@/data/mallCatalog';
import type { MallProduct } from '@/screens/MallScreen';
import '@/utils/applyGlobalFont';
import { copyToClipboard } from '@/utils/clipboard';
import { buildProductShareMessage, CIKKA_WEB_ORIGIN } from '@/utils/shareLinks';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Image,
  Linking,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import Reanimated, {
  Easing as ReanimatedEasing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import QRCode from 'react-native-qrcode-svg';
import Svg, {
  Circle,
  Line,
} from 'react-native-svg';
import ViewShot, { captureRef } from 'react-native-view-shot';

import { runTryAsync } from '@/utils/tryFlow';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';
import { hitSlopFor } from '@/constants/touch';

const CI_COIN_IMAGE = require('../../../assets/images/ci-coin.png');
const CIKKA_LOGO_IMAGE = require('../../../assets/images/cikka-logo.png');
const SOCIAL_WHATSAPP = require('../../../assets/images/social/whatsapp.jpg');
const SOCIAL_INSTAGRAM = require('../../../assets/images/social/instagram.jpg');
const SOCIAL_X = require('../../../assets/images/social/x.jpg');

export interface MallShareModalProps {
  visible: boolean;
  product: MallProduct | null;
  onClose: () => void;
  isRewardStore?: boolean;
  isDirectContent?: boolean;
  /** Render as an in-tree overlay instead of a native Modal (instant open/close with zero Dialog lag). */
  inTree?: boolean;
}

export function MallShareModal({
  visible,
  product,
  onClose,
  isRewardStore = false,
  isDirectContent = false,
  inTree = false,
}: MallShareModalProps) {
  const [activeTab, setActiveTab] = useState<'link' | 'qr'>('link');
  const [copied, setCopied] = useState(false);
  const [sharingPass, setSharingPass] = useState(false);
  const [shotReady, setShotReady] = useState(false);
  const later = useSafeTimeout();
  const shareCardCanvasRef = useRef<any>(null);
  const isClosingRef = useRef(false);

  const slideY = useSharedValue(64);
  const scaleSV = useSharedValue(0.94);
  const opacitySV = useSharedValue(0);
  const backdropSV = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      isClosingRef.current = false;
      setActiveTab('link');
      setCopied(false);
      setSharingPass(false);
      setShotReady(false);
      if (productImage) {
        Image.prefetch(productImage).catch(() => { });
      }

      if (isDirectContent) {
        slideY.value = 0;
        scaleSV.value = 1;
        opacitySV.value = 1;
        backdropSV.value = 1;
        setShotReady(true);
        return;
      }

      slideY.value = 24;
      scaleSV.value = 0.96;
      opacitySV.value = 0;
      backdropSV.value = 0;

      const raf = requestAnimationFrame(() => {
        backdropSV.value = withTiming(1, {
          duration: 130,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        });
        opacitySV.value = withTiming(1, {
          duration: 140,
          easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
        });
        slideY.value = withTiming(0, {
          duration: 170,
          easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
        });
        scaleSV.value = withTiming(
          1,
          {
            duration: 170,
            easing: ReanimatedEasing.bezier(0.22, 1, 0.36, 1),
          },
        );
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [visible, isDirectContent, slideY, scaleSV, opacitySV, backdropSV]);

  useEffect(() => {
    if (!inTree || !visible || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [inTree, visible]);

  const finishClose = () => {
    onClose();
  };

  const handleClose = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    if (isDirectContent) {
      onClose();
      return;
    }
    // Fade + small slide only (cheap, GPU friendly). The card must be fully transparent before it unmounts.
    backdropSV.value = withTiming(0, { duration: 130, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) });
    opacitySV.value = withTiming(0, { duration: 110, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) });
    slideY.value = withTiming(16, { duration: 130, easing: ReanimatedEasing.out(ReanimatedEasing.cubic) }, (finished) => {
      if (finished) runOnJS(finishClose)();
    });
  };

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: opacitySV.value,
    transform: [{ translateY: slideY.value }, { scale: scaleSV.value }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropSV.value,
  }));

  if (!visible && !product) return null;
  if (!product) return null;

  const isSpecial = isSpecialSellerProduct(product);
  const ciPts = (product as any).ciPts || getCIPointsForPrice(product.price, 1, isSpecial);
  const rawPts = (product as any).ptsNum ?? (product as any).pts;
  const rewardPoints = rawPts !== undefined && rawPts !== null
    ? (typeof rawPts === 'number' ? rawPts : Number(String(rawPts).replace(/[^0-9]/g, '')) || 0)
    : (product.price ? Math.round(product.price * 6) : 0);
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
  const cleanProductUrl = isRewardStore
    ? `${CIKKA_WEB_ORIGIN}/rewards/product/${encodeURIComponent(String(product.id || 'p1'))}`
    : `${CIKKA_WEB_ORIGIN}/mall/${encodeURIComponent(String(product.id || 'p1'))}`;
  const shareDisplayUrl = cleanProductUrl.replace(/^https?:\/\//, '');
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
    later(() => setCopied(false), 2000);
  };

  const captureAestheticSharePass = async (): Promise<string | null> => {
    if (!shareCardCanvasRef.current) return null;
    try {
      await new Promise((r) => setTimeout(r, 200));
      let uri: string | null = null;
      if (typeof shareCardCanvasRef.current.capture === 'function') {
        uri = await shareCardCanvasRef.current.capture();
      } else {
        uri = await captureRef(shareCardCanvasRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
      }
      return uri;
    } catch (e) {
      console.warn('[MallShareModal] captureRef failed, retrying with fallback:', e);
      try {
        return await captureRef(shareCardCanvasRef, {
          format: 'png',
          quality: 0.95,
          result: 'tmpfile',
        });
      } catch (err) {
        console.warn('[MallShareModal] fallback captureRef failed:', err);
        return null;
      }
    }
  };

  const shareToWhatsApp = async () => {
    setSharingPass(true);
    return await runTryAsync(async () => {
      await copyToClipboard(shareText);
      const encoded = encodeURIComponent(shareText);
      const waUrl = `whatsapp://send?text=${encoded}`;
      const supported = await Linking.canOpenURL(waUrl).catch(() => false);
      if (supported) {
        await Linking.openURL(waUrl);
      } else {
        const webWaUrl = `https://api.whatsapp.com/send?text=${encoded}`;
        const webSupported = await Linking.canOpenURL(webWaUrl).catch(() => false);
        if (webSupported) {
          await Linking.openURL(webWaUrl);
        } else {
          await Share.share({ message: shareText, url: fullUrl, title: shareTitle });
        }
      }
    }, async (_) => {
      await Share.share({ message: shareText, url: fullUrl, title: shareTitle });
    }, async () => {
      setSharingPass(false);
    });
  };

  const shareToInstagram = async () => {
    setSharingPass(true);
    return await runTryAsync(async () => {
      // The heavy off-screen card is only built now (not while the sheet opens), then given time to lay out.
      setShotReady(true);
      await new Promise((r) => setTimeout(r, 400));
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
    }, async (_) => {
    }, async () => {
      setSharingPass(false);
    });
  };

  const shareToX = async () => {
    setSharingPass(true);
    return await runTryAsync(async () => {
      await copyToClipboard(shareText);
      const encoded = encodeURIComponent(shareText);
      const xUrl = `twitter://post?message=${encoded}`;
      const supported = await Linking.canOpenURL(xUrl).catch(() => false);
      if (supported) {
        await Linking.openURL(xUrl);
      } else {
        await Linking.openURL(`https://twitter.com/intent/tweet?text=${encoded}`);
      }
    }, async (_) => {
      await Share.share({ message: shareText, url: fullUrl, title: shareTitle });
    }, async () => {
      setSharingPass(false);
    });
  };

  const shareMore = async () => {
    setSharingPass(true);
    return await runTryAsync(async () => {
      await copyToClipboard(shareText);
      await Share.share({
        title: shareTitle,
        message: shareText,
        url: fullUrl,
      });
    }, async (_) => {
    }, async () => {
      setSharingPass(false);
    });
  };

  const renderCardContent = () => (
    <Reanimated.View
      style={[
        styles.shareCard,
        cardAnimatedStyle,
      ]}
      pointerEvents="box-none"
      renderToHardwareTextureAndroid
      shouldRasterizeIOS
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Circle cx="18" cy="5" r="3" />
            <Circle cx="6" cy="12" r="3" />
            <Circle cx="18" cy="19" r="3" />
            <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </Svg>
          <Text style={styles.headerTitle}>Share Privilege Product</Text>
        </View>

        <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(28)} style={styles.closeBtn} activeOpacity={0.8} onPress={handleClose}>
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

      {/* Product Preview Card */}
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
                {shareDisplayUrl}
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

          {/* Social Platforms Row (4 Columns) with Official Brand Logos */}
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
                  <Image
                    source={SOCIAL_WHATSAPP}
                    style={styles.socialIconImg}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.socialLabel}>WhatsApp</Text>
              </TouchableOpacity>

              {/* Instagram */}
              <TouchableOpacity
                style={styles.socialBtn}
                activeOpacity={0.8}
                disabled={sharingPass}
                onPress={shareToInstagram}
              >
                <View style={styles.socialIconBox}>
                  <Image
                    source={SOCIAL_INSTAGRAM}
                    style={styles.socialIconImg}
                    resizeMode="cover"
                  />
                </View>
                <Text style={styles.socialLabel}>Instagram</Text>
              </TouchableOpacity>

              {/* X (Twitter) */}
              <TouchableOpacity
                style={styles.socialBtn}
                activeOpacity={0.8}
                disabled={sharingPass}
                onPress={shareToX}
              >
                <View style={styles.socialIconBox}>
                  <Image
                    source={SOCIAL_X}
                    style={styles.socialIconImg}
                    resizeMode="cover"
                  />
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
                <View style={[styles.socialIconBox, styles.socialIconBoxMore]}>
                  <Svg
                    width={20}
                    height={20}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#334155"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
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
        </View >
      )
      }

      {/* TAB 2: QR Code View */}
      {
        activeTab === 'qr' && (
          <View style={styles.qrContentWrap}>
            <Text style={styles.qrHeaderLabel}>SCAN TO VIEW PRIVILEGE PRODUCT</Text>

            <View style={styles.qrMatrixWrap}>
              <QRCode
                value={cleanProductUrl}
                size={132}
                color="#09090B"
                backgroundColor="#FFFFFF"
                ecl="M"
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
        )
      }
    </Reanimated.View >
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
        style={[
          styles.aestheticShotCanvas,
          isRewardStore && styles.aestheticShotCanvasReward,
        ]}
      >
        {/* Luxury Top Header */}
        <View style={styles.shotHeader}>
          <View style={styles.shotHeaderTagWrap}>
            <View style={[styles.shotHeaderDot, isRewardStore && styles.shotHeaderDotReward]} />
            <Text style={[styles.shotHeaderTag, isRewardStore && styles.shotHeaderTagReward]}>
              {isRewardStore ? 'CIKKA REWARD STORE' : 'CIKKA MALL'}
            </Text>
          </View>

          <View style={styles.shotCikkaBrandWrap}>
            <Image
              source={CIKKA_LOGO_IMAGE}
              style={styles.shotCikkaLogo}
              resizeMode="contain"
            />
            <Text style={[styles.shotCikkaText, isRewardStore && styles.shotCikkaTextReward]}>CIKKA</Text>
          </View>
        </View>

        {/* Hero Product Image */}
        <View style={[styles.shotImageWrap, isRewardStore && styles.shotImageWrapReward]}>
          <Image
            source={{ uri: productImage }}
            style={styles.shotImage}
            resizeMode="cover"
          />
        </View>

        {/* Product Details Section - Minimal & Aesthetic */}
        <View style={styles.shotBody}>
          <View style={styles.shotBrandRow}>
            <Text style={[styles.shotBrandText, isRewardStore && styles.shotBrandTextReward]} numberOfLines={1}>
              {product.brand?.toUpperCase() || 'OFFICIAL PARTNER'}
            </Text>
            <View style={styles.shotRatingWrap}>
              <Text style={styles.shotStar}>★</Text>
              <Text style={[styles.shotRatingScore, isRewardStore && styles.shotRatingScoreReward]}>
                {product.rating ? product.rating.toFixed(1) : '4.9'}
              </Text>
            </View>
          </View>

          <Text style={[styles.shotTitleText, isRewardStore && styles.shotTitleTextReward]} numberOfLines={2}>
            {product.title}
          </Text>

          <Text style={[styles.shotSubtitleText, isRewardStore && styles.shotSubtitleTextReward]} numberOfLines={1}>
            {product.specs?.join(' • ') || (isRewardStore ? 'Official Reward Catalog • Zero Cash' : 'Premium Quality • Official Cikka Mall')}
          </Text>

          {/* Price & Reward Row */}
          <View style={styles.shotPriceRow}>
            <View>
              <Text style={[styles.shotPriceLabel, isRewardStore && styles.shotPriceLabelReward]}>
                {isRewardStore ? 'REWARD PRICE' : 'EXCLUSIVE PRICE'}
              </Text>
              <Text style={[styles.shotPriceValue, isRewardStore && styles.shotPriceValueReward]}>
                {isRewardStore ? rewardPtsDisplay : `₹${product.price.toLocaleString('en-IN')}`}
              </Text>
            </View>

            <View style={[styles.shotRewardPill, isRewardStore && styles.shotRewardPillReward]}>
              <Image
                source={CI_COIN_IMAGE}
                style={styles.shotCoinIcon}
                resizeMode="contain"
              />
              <Text style={[styles.shotRewardPillText, isRewardStore && styles.shotRewardPillTextReward]}>
                {isRewardStore ? '0 CASH REQUIRED' : `+${ciPts} CI Points`}
              </Text>
            </View>
          </View>
        </View>
      </ViewShot>
    </View>
  );

  const renderModalBody = () => (
    <View style={styles.modalRoot}>
      <Reanimated.View style={[StyleSheet.absoluteFill, backdropAnimatedStyle]}>
        <TouchableOpacity
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8, 10, 16, 0.72)' }]}
          activeOpacity={1}
          onPress={handleClose}
        />
      </Reanimated.View>

      {renderCardContent()}
    </View>
  );

  return (
    <>
      {isDirectContent ? (
        <>
          {renderCardContent()}
          {renderAestheticShareCard()}
        </>
      ) : inTree ? (
        visible ? (
          <View style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]}>
            {renderModalBody()}
            {shotReady ? renderAestheticShareCard() : null}
          </View>
        ) : null
      ) : (
        <Modal
          visible={visible}
          transparent
          animationType="none"
          onRequestClose={handleClose}
          statusBarTranslucent
        >
          {renderModalBody()}
          {shotReady ? renderAestheticShareCard() : null}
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
    paddingHorizontal: 20,
  },
  shareCard: {
    width: '100%',
    maxWidth: 356,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    gap: 14,
    // No Android `elevation`: its shadow ignores the card's opacity and stays on screen as a ghost box while closing.
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 16 },
        shadowOpacity: 0.22,
        shadowRadius: 28,
      },
      default: {},
    }),
    borderWidth: 1,
    borderColor: '#CBD5E1',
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
    shadowOffset: { width: 0, height: 1 },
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
    width: 48,
    height: 48,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  socialIconBoxMore: {
    backgroundColor: '#F8FAFC',
  },
  socialIconImg: {
    width: '100%',
    height: '100%',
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
    shadowOffset: { width: 0, height: 2 },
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
    shadowOffset: { width: 0, height: 1 },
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
    left: -9999,
    top: -9999,
    width: 360,
    opacity: 1,
  },
  aestheticShotCanvas: {
    width: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    paddingBottom: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  aestheticShotCanvasReward: {
    backgroundColor: '#120E1C',
    borderColor: 'rgba(168, 85, 247, 0.28)',
  },
  shotHeaderDotReward: {
    backgroundColor: '#C084FC',
  },
  shotHeaderTagReward: {
    color: '#C084FC',
  },
  shotCikkaTextReward: {
    color: '#FFFFFF',
  },
  shotImageWrapReward: {
    backgroundColor: '#120E1C',
    borderColor: 'rgba(168, 85, 247, 0.2)',
  },
  shotBrandTextReward: {
    color: '#A1A1AA',
  },
  shotRatingScoreReward: {
    color: '#F4F4F5',
  },
  shotTitleTextReward: {
    color: '#FFFFFF',
  },
  shotSubtitleTextReward: {
    color: '#9CA3AF',
  },
  shotPriceLabelReward: {
    color: '#A855F7',
  },
  shotPriceValueReward: {
    color: '#C084FC',
  },
  shotRewardPillReward: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  shotRewardPillTextReward: {
    color: '#34D399',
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
    width: 72,
    height: 72,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
});

export default MallShareModal;
