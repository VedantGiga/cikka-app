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
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import Svg, {
  Path,
  Line,
  Circle,
  Polyline,
  Rect,
} from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { CikkaIcon } from '@/components/CikkaComponents';
import { getActiveBaseUrl } from '@/api/client';
import { copyToClipboard } from '@/utils/clipboard';
import { buildCouponDiscoveryShareMessage } from '@/utils/shareLinks';

export interface BrandShareData {
  id?: string;
  title?: string;
  name?: string;
  brandName?: string;
  logoUrl?: string;
  iconImageUrl?: string;
  thumbnailUrl?: string;
  image?: string;
  logo?: string;
  brandLogo?: string;
  [key: string]: any;
}

export interface VoucherShareData {
  id?: string;
  amount?: number;
  cardNumber?: string;
  cardPin?: string;
  validity?: string;
  orderId?: string;
}

export interface BrandVoucherShareModalProps {
  visible: boolean;
  onClose: () => void;
  brand: BrandShareData | null;
  voucher?: VoucherShareData | null;
  isDirectContent?: boolean;
}

const resolveImageUrl = (url?: string): string | null => {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/')) {
    const active = getActiveBaseUrl();
    const baseOrigin = active.replace(/\/api\/?$/, '');
    return `${baseOrigin}${url}`;
  }
  return url;
};

const SOCIAL_WHATSAPP = require('../../../assets/images/social/whatsapp.jpg');
const SOCIAL_INSTAGRAM = require('../../../assets/images/social/instagram.jpg');
const SOCIAL_X = require('../../../assets/images/social/x.jpg');

export default function BrandVoucherShareModal({
  visible,
  onClose,
  brand,
  voucher,
  isDirectContent = false,
}: BrandVoucherShareModalProps) {
  const [activeTab, setActiveTab] = useState<'link' | 'qr'>('link');
  const [copied, setCopied] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [sharingPass, setSharingPass] = useState(false);
  const voucherCanvasRef = useRef<any>(null);

  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setActiveTab('link');
      setCopied(false);
      setImageFailed(false);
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

  if (!visible || !brand) return null;

  const brandName =
    brand.title ||
    brand.brandName ||
    brand.name ||
    (brand as any).brand ||
    'Gift Card';
  const amountStr = voucher?.amount
    ? `₹${voucher.amount.toLocaleString('en-IN')}`
    : 'Gift Card';
  const voucherCode = voucher?.cardNumber || '';
  const voucherPin = voucher?.cardPin || '';

  const logoUri = resolveImageUrl(
    brand.iconImageUrl ||
    brand.thumbnailUrl ||
    brand.logoUrl ||
    brand.image ||
    brand.logo ||
    brand.brandLogo
  );

  const brandKey = String(
    brand.id ||
    (brand as any).brandId ||
    (brand as any).productId ||
    brandName.toLowerCase().replace(/\s+/g, '-')
  );
  const hasOwnedVoucher = Boolean(voucher?.id || voucherCode);
  const discoveryShare = buildCouponDiscoveryShareMessage({
    brandId: brandKey,
    brandTitle: brandName,
    discountPercent: Number((brand as any).discountPercent || (brand as any).discount || 0) || undefined,
  });
  const fullUrl = discoveryShare.url;
  const shareUrl = fullUrl.replace(/^https?:\/\//, '');

  const companionText = hasOwnedVoucher
    ? `Redeem the ${brandName} coupon with Cikka\n\nCoupon Code: ${voucherCode}${voucherPin ? `\nPIN: ${voucherPin}` : ''
    }\n${fullUrl}`
    : discoveryShare.message;
  const shareTitle = hasOwnedVoucher
    ? `Redeem the ${brandName} coupon with Cikka`
    : `${brandName} Gift Card • Cikka Reward Store`;

  const copyLink = async () => {
    try {
      Vibration.vibrate(20);
      await copyToClipboard(fullUrl);
    } catch (_) { }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const captureVoucherPass = async (): Promise<string | null> => {
    if (!voucherCanvasRef.current) return null;
    try {
      await new Promise((r) => setTimeout(r, 200));
      let uri: string | null = null;
      if (typeof voucherCanvasRef.current.capture === 'function') {
        uri = await voucherCanvasRef.current.capture();
      } else {
        uri = await captureRef(voucherCanvasRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
      }
      return uri;
    } catch (e) {
      console.warn('[BrandVoucherShare] Failed to capture voucher pass:', e);
      try {
        return await captureRef(voucherCanvasRef, {
          format: 'png',
          quality: 0.95,
          result: 'tmpfile',
        });
      } catch (err) {
        return null;
      }
    }
  };

  const shareImageAndTextNative = async (
    uri: string,
    text: string,
    title: string,
    targetPackage?: string
  ) => {
    if (Platform.OS === 'ios') {
      await Share.share({
        title,
        message: text,
        url: uri,
      });
      return true;
    }

    if (Platform.OS === 'android') {
      try {
        const contentUri = await FileSystem.getContentUriAsync(uri);
        if (targetPackage) {
          try {
            await IntentLauncher.startActivityAsync('android.intent.action.SEND', {
              type: 'image/png',
              packageName: targetPackage,
              flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
              extra: {
                'android.intent.extra.TEXT': text,
                'android.intent.extra.STREAM': contentUri,
              },
            });
            return true;
          } catch (_) {
            // Target package not available, fall back to chooser below
          }
        }

        // Generic Android share chooser with BOTH image (STREAM) and link/text (TEXT)
        await IntentLauncher.startActivityAsync('android.intent.action.SEND', {
          type: 'image/png',
          flags: 1, // Intent.FLAG_GRANT_READ_URI_PERMISSION
          extra: {
            'android.intent.extra.TEXT': text,
            'android.intent.extra.STREAM': contentUri,
          },
        });
        return true;
      } catch (intentErr) {
        console.warn('[BrandVoucherShare] Android IntentLauncher share failed:', intentErr);
      }
    }

    // Fallback if IntentLauncher is unavailable
    if (uri && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: text,
        UTI: 'public.png',
      });
      return true;
    }

    await Share.share({ title, message: text });
    return true;
  };

  const shareToWhatsApp = async () => {
    setSharingPass(true);
    try {
      const uri = await captureVoucherPass();
      await copyToClipboard(companionText);

      if (uri) {
        if (Platform.OS === 'android') {
          try {
            const contentUri = await FileSystem.getContentUriAsync(uri);
            let launched = false;
            // Try regular WhatsApp
            try {
              await IntentLauncher.startActivityAsync('android.intent.action.SEND', {
                type: 'image/png',
                packageName: 'com.whatsapp',
                flags: 1,
                extra: {
                  'android.intent.extra.TEXT': companionText,
                  'android.intent.extra.STREAM': contentUri,
                },
              });
              launched = true;
            } catch (_) {
              // Try WhatsApp Business
              try {
                await IntentLauncher.startActivityAsync('android.intent.action.SEND', {
                  type: 'image/png',
                  packageName: 'com.whatsapp.w4b',
                  flags: 1,
                  extra: {
                    'android.intent.extra.TEXT': companionText,
                    'android.intent.extra.STREAM': contentUri,
                  },
                });
                launched = true;
              } catch (_) {}
            }

            if (launched) return;
          } catch (_) {}
        }

        await shareImageAndTextNative(uri, companionText, shareTitle);
        return;
      }

      const encoded = encodeURIComponent(companionText);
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
          await Share.share({ message: companionText, url: fullUrl, title: shareTitle });
        }
      }
    } catch (_) {
      await Share.share({ message: companionText, url: fullUrl, title: shareTitle });
    } finally {
      setSharingPass(false);
    }
  };

  const shareToInstagram = async () => {
    setSharingPass(true);
    try {
      const uri = await captureVoucherPass();
      await copyToClipboard(companionText);

      if (uri) {
        await shareImageAndTextNative(uri, companionText, shareTitle, 'com.instagram.android');
        return;
      }

      const igUrl = 'instagram://app';
      const supported = await Linking.canOpenURL(igUrl);
      if (supported) {
        await Linking.openURL(igUrl);
      }
    } catch (_) { }
    finally {
      setSharingPass(false);
    }
  };

  const shareToX = async () => {
    setSharingPass(true);
    try {
      const uri = await captureVoucherPass();
      await copyToClipboard(companionText);

      if (uri) {
        await shareImageAndTextNative(uri, companionText, shareTitle, 'com.twitter.android');
        return;
      }

      const encoded = encodeURIComponent(companionText);
      const xUrl = `twitter://post?message=${encoded}`;
      const supported = await Linking.canOpenURL(xUrl).catch(() => false);
      if (supported) {
        await Linking.openURL(xUrl);
      } else {
        await Linking.openURL(`https://twitter.com/intent/tweet?text=${encoded}`);
      }
    } catch (_) {
      await Share.share({ message: companionText, url: fullUrl, title: shareTitle });
    } finally {
      setSharingPass(false);
    }
  };

  const shareMore = async () => {
    setSharingPass(true);
    try {
      const uri = await captureVoucherPass();
      await copyToClipboard(companionText);

      if (uri) {
        await shareImageAndTextNative(uri, companionText, shareTitle);
        return;
      }

      await Share.share({
        title: shareTitle,
        message: companionText,
        url: fullUrl,
      });
    } catch (_) { }
    finally {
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
          <CikkaIcon name="Share2" size={18} color="#FFFFFF" />
          <Text style={styles.headerTitle}>Share Gift Card</Text>
        </View>

        <TouchableOpacity
          style={styles.closeBtn}
          activeOpacity={0.8}
          onPress={handleClose}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <CikkaIcon name="X" size={15} color="#94A3B8" />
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

      {/* Minimal Brand Voucher Identity (NO BOX AROUND LOGO, ONLY LOGO FLOATS) */}
      <View style={styles.productCard}>
        <View style={styles.cleanLogoOnlyWrap}>
          {logoUri && !imageFailed ? (
            <Image
              source={{ uri: logoUri }}
              style={styles.cleanFloatingLogo}
              resizeMode="contain"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <View style={styles.cleanInitialDot}>
              <Text style={styles.cleanInitialText}>
                {brandName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.productInfoCol}>
          <View style={styles.brandTitleRow}>
            <Text style={styles.brandNameText} numberOfLines={1}>
              {brandName}
            </Text>
            <View style={styles.verifiedBadge}>
              <CikkaIcon name="Check" size={10} color="#10B981" />
            </View>
          </View>
          <Text style={styles.productWorthText} numberOfLines={1}>
            {voucher?.amount ? `${amountStr} Privilege Voucher` : 'Privilege Gift Voucher'}
          </Text>
          {voucher?.cardNumber ? (
            <View style={styles.cardMaskRow}>
              <Text style={styles.cardMaskText}>
                Code: •••• {voucher.cardNumber.slice(-4)}
              </Text>
              {voucher.cardPin ? (
                <Text style={styles.pinMaskText}>• PIN: ••••</Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.validityBadgeText}>Instant Voucher Delivery • cikka.club</Text>
          )}
        </View>
      </View>

      {/* TAB 1: Copy Link & Social Platforms */}
      {activeTab === 'link' && (
        <View style={styles.tabContent}>
          {/* Gift Card Link Bar */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>GIFT CARD LINK</Text>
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

          {/* Social Platforms Row */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>SHARE VIA PLATFORM</Text>
            <View style={styles.socialGrid}>
              {/* WhatsApp */}
              <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToWhatsApp}>
                <View style={styles.socialIconBox}>
                  <Image source={SOCIAL_WHATSAPP} style={styles.socialIconImg} resizeMode="cover" />
                </View>
                <Text style={styles.socialLabel}>WhatsApp</Text>
              </TouchableOpacity>

              {/* Instagram */}
              <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToInstagram}>
                <View style={styles.socialIconBox}>
                  <Image source={SOCIAL_INSTAGRAM} style={styles.socialIconImg} resizeMode="cover" />
                </View>
                <Text style={styles.socialLabel}>Instagram</Text>
              </TouchableOpacity>

              {/* X / Twitter */}
              <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToX}>
                <View style={styles.socialIconBox}>
                  <Image source={SOCIAL_X} style={styles.socialIconImg} resizeMode="cover" />
                </View>
                <Text style={styles.socialLabel}>X</Text>
              </TouchableOpacity>

              {/* More */}
              <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareMore}>
                <View style={[styles.socialIconBox, styles.socialIconBoxMore]}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#E2E8F0" strokeWidth={2.2}>
                    <Path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                    <Polyline points="16 6 12 2 8 6" />
                    <Line x1="12" y1="2" x2="12" y2="15" />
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
        <View style={styles.tabContent}>
          <View style={styles.qrContentWrap}>
            <Text style={styles.qrHeaderLabel}>SCAN QR TO REDEEM GIFT CARD</Text>

            {/* Generated Scannable QR Code */}
            <View style={styles.qrMatrixWrap}>
              <QRCode
                value={fullUrl}
                size={136}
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
              {hasOwnedVoucher
                ? 'Scan with phone camera or brand scanner at checkout'
                : 'Scan with phone camera to open this brand on Cikka'}
            </Text>
          </View>

          {/* Full Width Copy Link Button */}
          <TouchableOpacity
            style={[styles.qrCopyFullBtn, copied && styles.copyPillBtnSuccess]}
            activeOpacity={0.85}
            onPress={copyLink}
          >
            <Text style={styles.qrCopyFullBtnText}>
              {copied ? 'Copied to Clipboard! ✓' : 'Copy Gift Card Link'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );

  const renderVoucherPassCanvas = () => (
    <View style={styles.offscreenVoucherCapture} pointerEvents="none" collapsable={false}>
      <ViewShot
        ref={voucherCanvasRef}
        options={{ format: 'png', quality: 1.0 }}
        style={styles.voucherShotCanvas}
      >
        {/* Ambient Obsidian Metallic Gradient */}
        <LinearGradient
          colors={['#18181b', '#09090b', '#000000']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />
        <LinearGradient
          colors={['rgba(139, 92, 246, 0.18)', 'rgba(0, 0, 0, 0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.8, y: 0.8 }}
          style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
        />

        {/* Dual Brand Header: Company Brand Logo + Authentic Cikka Logo */}
        <View style={styles.voucherShotHeader}>
          {/* Company Logo */}
          <View style={styles.voucherBrandLogoBox}>
            {logoUri && !imageFailed ? (
              <Image
                source={{ uri: logoUri }}
                style={styles.voucherBrandLogoImg}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.cleanInitialDot}>
                <Text style={styles.cleanInitialText}>
                  {brandName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.voucherDualCrossWrap}>
            <Text style={styles.voucherDualCross}>✕</Text>
          </View>

          {/* Authentic Cikka Logo */}
          <View style={styles.voucherCikkaLogoBox}>
            <Image
              source={require('../../../assets/images/cikka-logo.png')}
              style={styles.voucherCikkaLogoImg}
              resizeMode="contain"
            />
            <Text style={styles.voucherCikkaLogoText}>CIKKA</Text>
          </View>
        </View>

        <View style={styles.voucherShotDivider} />

        {/* Title Section */}
        <View style={styles.voucherShotTitleSection}>
          <Text style={styles.voucherShotTag}>EXCLUSIVE PRIVILEGE VOUCHER</Text>
          <Text style={styles.voucherShotBrandName} numberOfLines={1}>
            {brandName}
          </Text>
          {voucher?.amount ? (
            <View style={styles.voucherAmountBadge}>
              <Text style={styles.voucherAmountBadgeText}>{amountStr}</Text>
            </View>
          ) : null}
        </View>

        {/* Details Box: Coupon Code & PIN when owned, or Link & Lifetime Validity for brand discovery */}
        {hasOwnedVoucher ? (
          <View style={styles.voucherShotDetailsBox}>
            <View style={styles.voucherShotDetailRow}>
              <Text style={styles.voucherShotDetailLabel}>COUPON CODE</Text>
              <Text
                style={styles.voucherShotDetailValue}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {voucherCode}
              </Text>
            </View>
            <View style={styles.voucherShotDetailLine} />
            <View style={styles.voucherShotDetailRow}>
              <Text style={styles.voucherShotDetailLabel}>PIN</Text>
              <Text
                style={styles.voucherShotDetailValue}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {voucherPin || 'Not Required'}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.voucherShotDetailsBox}>
            <View style={styles.voucherShotDetailRow}>
              <Text style={styles.voucherShotDetailLabel}>VALIDITY</Text>
              <Text style={styles.voucherShotDetailValue}>Never Expires</Text>
            </View>
            <View style={styles.voucherShotDetailLine} />
            <View style={styles.voucherShotLinkSection}>
              <Text style={styles.voucherShotDetailLabel}>CIKKA LINK</Text>
              <Text style={styles.voucherShotFullLinkText} numberOfLines={2}>
                {shareUrl}
              </Text>
            </View>
          </View>
        )}

          {/* Footer: Official Authenticity Tag */}
          <View style={styles.voucherShotFooter}>
            <View style={styles.voucherShotFooterDot} />
            <Text style={styles.voucherShotFooterText}>
              Official Cikka Reward Voucher • Verified
            </Text>
          </View>
        </ViewShot>
      </View>
    );

  if (isDirectContent) {
    return (
      <View style={{ width: '100%', alignItems: 'center' }}>
        {renderCardContent()}
        {renderVoucherPassCanvas()}
      </View>
    );
  }

  return (
  <Modal
    visible={visible}
    transparent
    animationType="none"
    onRequestClose={handleClose}
    statusBarTranslucent
  >
    <View style={styles.modalOverlay}>
      {/* Dark Glass Backdrop with Fade Animation */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacityAnim }]}>
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={16}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(9, 8, 16, 0.78)' },
            ]}
          />
        )}
        <TouchableOpacity
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(5, 4, 10, 0.45)',
              ...(Platform.OS === 'web'
                ? ({
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                } as any)
                : {}),
            },
          ]}
          activeOpacity={1}
          onPress={handleClose}
        />
      </Animated.View>

      {renderCardContent()}
    </View>
    {renderVoucherPassCanvas()}
  </Modal>
);
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'transparent',
    zIndex: 999999,
  },
  shareCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#0d0c15',
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.5,
    shadowRadius: 28,
    elevation: 24,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Switcher Tabs */
  tabSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3.5,
    borderRadius: 12,
    backgroundColor: '#1E1A30',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 3,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
  tabBtnTextActive: {
    color: '#09090b',
  },

  /* Product Compact Card */
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cleanLogoOnlyWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  cleanFloatingLogo: {
    width: 46,
    height: 46,
  },
  cleanInitialDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#7c3aed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanInitialText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  brandLogoWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  brandLogoImg: {
    width: '100%',
    height: '100%',
  },
  brandLogoFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoInitial: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  productInfoCol: {
    flex: 1,
    gap: 2,
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandNameText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  verifiedBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productWorthText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C4B5FD',
  },
  cardMaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  cardMaskText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 0.5,
  },
  pinMaskText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
  },
  validityBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9CA3AF',
    marginTop: 2,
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
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  linkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 14,
    paddingRight: 5,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  linkText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#E2E8F0',
    marginRight: 10,
  },
  copyPillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6.5,
    borderRadius: 8,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyPillBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyPillBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  /* Social Grid */
  socialGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 4,
  },
  socialBtn: {
    alignItems: 'center',
    gap: 7,
  },
  socialIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  socialIconBoxMore: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  socialIconImg: {
    width: '100%',
    height: '100%',
  },
  socialLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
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
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  qrMatrixWrap: {
    width: 148,
    height: 148,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  qrLogoCenterBadge: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE9FE',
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
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
  },
  qrCopyFullBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  qrCopyFullBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: 0.1,
  },
  offscreenVoucherCapture: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: -999,
    opacity: 0.01,
  },
  voucherShotCanvas: {
    width: 340,
    backgroundColor: '#09090b',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
  },
  voucherShotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingBottom: 16,
  },
  voucherBrandLogoBox: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  voucherBrandLogoImg: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  voucherBrandLogoInitial: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
  },
  voucherDualCrossWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  voucherDualCross: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.4)',
  },
  voucherCikkaLogoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  voucherCikkaLogoImg: {
    width: 26,
    height: 26,
  },
  voucherCikkaLogoText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 1.2,
  },
  voucherShotDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    marginVertical: 12,
  },
  voucherShotTitleSection: {
    alignItems: 'center',
    marginVertical: 8,
  },
  voucherShotTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#a78bfa',
    marginBottom: 4,
  },
  voucherShotBrandName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  voucherAmountBadge: {
    marginTop: 8,
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  voucherAmountBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#c4b5fd',
  },
  voucherShotDetailsBox: {
    backgroundColor: 'rgba(24, 24, 27, 0.85)',
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  voucherShotDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    gap: 12,
  },
  voucherShotDetailLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    flexShrink: 0,
  },
  voucherShotDetailValue: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.3,
    flex: 1,
    textAlign: 'right',
  },
  voucherShotDetailLine: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 8,
  },
  voucherShotLinkSection: {
    paddingVertical: 4,
    gap: 4,
  },
  voucherShotFullLinkText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
    lineHeight: 18,
  },
  voucherShotFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  voucherShotFooterDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10b981',
  },
  voucherShotFooterText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#71717a',
    letterSpacing: 0.2,
  },
});