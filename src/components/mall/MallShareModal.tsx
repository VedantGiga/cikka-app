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
import Svg, {
  Path,
  Line,
  Circle,
  Polyline,
  Rect,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import type { MallProduct } from '@/screens/MallScreen';

function getCIPointsForPrice(price: number, qty: number = 1): number {
  return Math.max(10, Math.round(price * qty * 0.05));
}

const { width: SCREEN_W } = Dimensions.get('window');

export interface MallShareModalProps {
  visible: boolean;
  product: MallProduct | null;
  onClose: () => void;
  isRewardStore?: boolean;
  isDirectContent?: boolean;
}

export default function MallShareModal({
  visible,
  product,
  onClose,
  isRewardStore = false,
  isDirectContent = false,
}: MallShareModalProps) {
  const [activeTab, setActiveTab] = useState<'link' | 'qr'>('link');
  const [copied, setCopied] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setActiveTab('link');
      setCopied(false);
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
  const shareUrl = isRewardStore
    ? `cikka.club/rewardstore/${product.id || 'p1'}`
    : `cikka.club/cikkamall/${product.id || 'p1'}`;
  const fullUrl = `https://${shareUrl}`;
  const shareTitle = isRewardStore
    ? `${product.title} • Cikka Reward Store`
    : `${product.title} • Cikka Mall`;
  const shareText = isRewardStore
    ? `🎁 Claim ${product.title} on Cikka Reward Store!\n⭐ Cost: ${(product.price * 12).toLocaleString('en-IN')} CI Points\n\n🔗 ${fullUrl}`
    : `🛍️ Check out ${product.title} on Cikka Mall!\n💰 Price: ₹${product.price.toLocaleString('en-IN')}\n🎁 Earn +${ciPts} CI Points!\n\n🔗 ${fullUrl}`;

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

      {/* Product Preview Card (Compact) */}
      <View style={styles.productCard}>
        <View style={styles.productThumbWrap}>
          <Image
            source={{
              uri:
                product.image ||
                (product as any).imageUrl ||
                'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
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
                  {(product as any).pts || `${(product.price * 12).toLocaleString('en-IN')} Pts`}
                </Text>
                <Text style={[styles.productPointsVal, { color: '#10B981', fontWeight: '800' }]}>
                  ● ₹0 CASH
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.productPriceVal}>
                  ₹{product.price.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.productPointsVal}>
                  ● +{ciPts} Pts
                </Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* TAB 1: Copy Link & Social Platforms */}
      {activeTab === 'link' && (
        <View style={styles.tabContent}>
          {/* Main Box matching the exact height & styling of the QR Code Box */}
          <View style={styles.linkContainerBox}>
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
                    <Svg width={18} height={18} viewBox="0 0 24 24" fill="#09090B">
                      <Path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </Svg>
                  </View>
                  <Text style={styles.socialLabel}>X</Text>
                </TouchableOpacity>

                {/* More */}
                <TouchableOpacity style={styles.socialBtn} activeOpacity={0.8} onPress={shareMore}>
                  <View style={styles.socialIconBox}>
                    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#9333EA" strokeWidth={2.2}>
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
              {copied ? 'Copied to Clipboard! ✓' : 'Copy Link'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* TAB 2: QR Code View */}
      {activeTab === 'qr' && (
        <View style={styles.tabContent}>
          <View style={styles.qrContainerBox}>
            <Text style={styles.qrHeaderLabel}>SCAN QR TO VIEW PRODUCT</Text>

            {/* Dynamic Generated Scannable QR Code with Centered Cikka Logo Badge */}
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
              Scan with camera to view product details
            </Text>
          </View>

          {/* Full Width Copy Link Button */}
          <TouchableOpacity
            style={[styles.qrCopyFullBtn, copied && styles.copyPillBtnSuccess]}
            activeOpacity={0.85}
            onPress={copyLink}
          >
            <Text style={styles.qrCopyFullBtnText}>
              {copied ? 'Copied to Clipboard! ✓' : 'Copy Link'}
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
        {/* Backdrop with Profile Blur */}
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: opacityAnim }]}>
          <BlurView
            intensity={12}
            tint="dark"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />
          <TouchableOpacity
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10, 8, 20, 0.32)' }]}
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
  },
  shareCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 20,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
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
  productPointsVal: {
    fontSize: 9.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#9333EA',
  },

  /* Tab Content */
  tabContent: {
    gap: 12,
  },
  linkContainerBox: {
    height: 232,
    paddingHorizontal: 14,
    paddingVertical: 18,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    gap: 18,
  },
  fieldSection: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 9.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  linkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  linkText: {
    flex: 1,
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: '#334155',
    marginRight: 6,
  },
  copyPillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyPillBtnSuccess: {
    backgroundColor: '#10B981',
  },
  copyPillBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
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
    width: (340 - 32 - 24) / 5,
  },
  socialIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  socialLabel: {
    fontSize: 9.5,
    fontFamily: 'Inter_700Bold',
    color: '#1E293B',
    textAlign: 'center',
  },

  /* QR Code View */
  qrContainerBox: {
    height: 232,
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrHeaderLabel: {
    fontSize: 9.5,
    fontFamily: 'Inter_800ExtraBold',
    color: '#94A3B8',
    letterSpacing: 0.6,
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
    height: 38,
    borderRadius: 999,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrCopyFullBtnText: {
    fontSize: 11.5,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
});
