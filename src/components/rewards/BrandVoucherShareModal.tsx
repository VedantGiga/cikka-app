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
  if (url.startsWith('/')) return `https://api.cikka.club${url}`;
  return url;
};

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

  const shareUrl = voucher?.id
    ? `cikka.club/v/${voucher.id}`
    : `cikka.club/gift-cards/${encodeURIComponent(brandName.toLowerCase().replace(/\s+/g, '-'))}`;
  const fullUrl = `https://${shareUrl}`;

  const shareTitle = `${brandName} Gift Card • Cikka Reward Store`;
  const shareText = voucher?.cardNumber
    ? `🎁 Here is your ${brandName} Gift Card worth ${amountStr}!\n💳 Card No: ${voucherCode}\n🔑 PIN: ${voucherPin || 'N/A'}\n⏳ Validity: ${voucher.validity || '1 Year'}\n\n🔗 Redeem or claim here: ${fullUrl}`
    : `🎁 Get up to 10% off on ${brandName} Gift Cards with instant reward points on Cikka!\n\n🔗 Check it out: ${fullUrl}`;

  const copyLink = async () => {
    try {
      Vibration.vibrate(20);
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullUrl);
      }
    } catch (_) {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareToWhatsApp = async () => {
    const encoded = encodeURIComponent(shareText);
    const waUrl = `whatsapp://send?text=${encoded}`;
    try {
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) {
        await Linking.openURL(waUrl);
      } else {
        await Linking.openURL(`https://wa.me/?text=${encoded}`);
      }
    } catch (_) {
      await Share.share({ message: shareText, title: shareTitle });
    }
  };

  const shareToInstagram = async () => {
    await copyLink();
    try {
      const igUrl = 'instagram://app';
      const supported = await Linking.canOpenURL(igUrl);
      if (supported) {
        await Linking.openURL(igUrl);
      }
    } catch (_) {}
  };

  const shareToX = async () => {
    const encoded = encodeURIComponent(shareText);
    const xUrl = `twitter://post?message=${encoded}`;
    try {
      const supported = await Linking.canOpenURL(xUrl);
      if (supported) {
        await Linking.openURL(xUrl);
      } else {
        await Linking.openURL(`https://twitter.com/intent/tweet?text=${encoded}`);
      }
    } catch (_) {
      await Share.share({ message: shareText, title: shareTitle });
    }
  };

  const shareMore = async () => {
    try {
      await Share.share({
        title: shareTitle,
        message: shareText,
      });
    } catch (_) {}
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
            <CikkaIcon name="Share2" size={15} color="#A78BFA" />
          </View>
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

      {/* Brand Voucher Preview Card with Brand Logo */}
      <View style={styles.productCard}>
        <View style={styles.brandLogoWrap}>
          {logoUri && !imageFailed ? (
            <Image
              source={{ uri: logoUri }}
              style={styles.brandLogoImg}
              resizeMode="contain"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <LinearGradient
              colors={['#7C3AED', '#3B1D82']}
              style={styles.brandLogoFallback}
            >
              <Text style={styles.brandLogoInitial}>
                {brandName.charAt(0).toUpperCase()}
              </Text>
            </LinearGradient>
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
            {amountStr} Gift Card
          </Text>
          {voucher?.cardNumber ? (
            <View style={styles.cardMaskRow}>
              <Text style={styles.cardMaskText}>
                No: •••• {voucher.cardNumber.slice(-4)}
              </Text>
              {voucher.cardPin ? (
                <Text style={styles.pinMaskText}>• PIN: ••••</Text>
              ) : null}
            </View>
          ) : (
            <Text style={styles.validityBadgeText}>Instant Voucher Delivery</Text>
          )}
        </View>
      </View>

      {/* TAB 1: Copy Link & Social Platforms */}
      {activeTab === 'link' && (
        <View style={styles.tabContent}>
          <View style={styles.linkContainerBox}>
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

            {/* Social Platforms Row (5 Columns) */}
            <View style={styles.fieldSection}>
              <Text style={styles.fieldLabel}>SHARE VIA PLATFORM</Text>
              <View style={styles.socialGrid}>
                {/* WhatsApp */}
                <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToWhatsApp}>
                  <View style={styles.socialIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="#25D366">
                      <Path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.143 4.174 4.286-1.124z" />
                    </Svg>
                  </View>
                  <Text style={styles.socialLabel}>WhatsApp</Text>
                </TouchableOpacity>

                {/* IG Feed */}
                <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToInstagram}>
                  <View style={styles.socialIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#E4405F" strokeWidth={2}>
                      <Rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <Path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <Line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </Svg>
                  </View>
                  <Text style={styles.socialLabel}>IG Feed</Text>
                </TouchableOpacity>

                {/* IG Story */}
                <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToInstagram}>
                  <View style={styles.socialIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#E4405F" strokeWidth={2}>
                      <Circle cx="12" cy="12" r="9" strokeDasharray="4 2" />
                      <Path d="M12 8v8m-4-4h8" strokeLinecap="round" />
                    </Svg>
                  </View>
                  <Text style={styles.socialLabel}>IG Story</Text>
                </TouchableOpacity>

                {/* X / Twitter */}
                <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareToX}>
                  <View style={styles.socialIconBox}>
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="#FFFFFF">
                      <Path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </Svg>
                  </View>
                  <Text style={styles.socialLabel}>X</Text>
                </TouchableOpacity>

                {/* More */}
                <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareMore}>
                  <View style={styles.socialIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#A78BFA" strokeWidth={2.2}>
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

          {/* Full Width Copy Link Button */}
          <TouchableOpacity
            style={[styles.qrCopyFullBtn, copied && styles.copyPillBtnSuccess]}
            activeOpacity={0.85}
            onPress={copyLink}
          >
            <Text style={styles.qrCopyFullBtnText}>
              {copied ? 'Copied to Clipboard! ✓' : 'Copy Voucher Link'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* TAB 2: QR Code View */}
      {activeTab === 'qr' && (
        <View style={styles.tabContent}>
          <View style={styles.qrContainerBox}>
            <Text style={styles.qrHeaderLabel}>SCAN QR TO REDEEM GIFT CARD</Text>

            {/* Generated Scannable QR Code */}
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
              Scan with phone camera or brand scanner at checkout
            </Text>
          </View>

          {/* Full Width Copy Link Button */}
          <TouchableOpacity
            style={[styles.qrCopyFullBtn, copied && styles.copyPillBtnSuccess]}
            activeOpacity={0.85}
            onPress={copyLink}
          >
            <Text style={styles.qrCopyFullBtnText}>
              {copied ? 'Copied to Clipboard! ✓' : 'Copy Voucher Link'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );

  if (isDirectContent) {
    return renderCardContent();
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
    backgroundColor: '#13111F',
    borderRadius: 26,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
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
  shareIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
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
    color: '#FFFFFF',
  },

  /* Product Compact Card */
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#1A172B',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.2)',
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
    gap: 12,
  },
  linkContainerBox: {
    height: 220,
    paddingHorizontal: 14,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#181528',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    justifyContent: 'center',
    gap: 16,
  },
  fieldSection: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  linkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#120F20',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  linkText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#CBD5E1',
    marginRight: 8,
  },
  copyPillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyPillBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyPillBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Social Grid */
  socialGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  socialBtn: {
    alignItems: 'center',
    gap: 5,
    width: (350 - 36 - 28) / 5,
  },
  socialIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#201C34',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  socialLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    textAlign: 'center',
  },

  /* QR Code View */
  qrContainerBox: {
    height: 220,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#181528',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrHeaderLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.6,
  },
  qrMatrixWrap: {
    width: 144,
    height: 144,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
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
    fontSize: 10,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
  },
  qrCopyFullBtn: {
    width: '100%',
    height: 42,
    borderRadius: 999,
    backgroundColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  qrCopyFullBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
