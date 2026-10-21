import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  Share,
  Platform,
  FlatList,
  Modal,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { CikkaIcon } from '@/components/CikkaComponents';
import QRCode from 'react-native-qrcode-svg';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface RewardProductScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const DEFAULT_ITEM = {
  id: 2,
  cat: 'PRESTIGE TIMEPIECES',
  brand: 'PRESTIGE TIMEPIECES',
  title: 'Prestige Chronograph 42mm',
  pts: '22,56,098 Pts',
  ptsNum: 2256098,
  cash: '₹0 CASH',
  rating: 5,
  desc: 'Premium quality product with excellent craftsmanship. Designed for comfort and style, perfect for everyday use.',
  images: [
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=1000&q=95',
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000&q=90',
  ],
  colors: [
    { name: 'Midnight Black', hex: '#000000' },
    { name: 'Vintage Indigo', hex: '#3B3670' },
    { name: 'Amethyst Purple', hex: '#7C3AED' },
  ],
  sizes: ['XS', 'S', 'M', 'L', 'XL'],
  isRealProduct: true,
};

export default function RewardProductScreen({ onNavigate, onBack, data }: RewardProductScreenProps) {
  let item = DEFAULT_ITEM;

  if (data?.item) {
    try {
      const parsed = typeof data.item === 'string' ? JSON.parse(data.item) : data.item;
      if (parsed && typeof parsed === 'object') {
        item = {
          ...DEFAULT_ITEM,
          ...parsed,
          cat: parsed.cat || parsed.brand || DEFAULT_ITEM.cat,
          brand: parsed.brand || parsed.cat || DEFAULT_ITEM.brand,
          images: parsed.images && parsed.images.length > 0 ? parsed.images : [parsed.image || DEFAULT_ITEM.images[0]],
        };
      }
    } catch (_e) {}
  }

  const normalizedColors = (item.colors && Array.isArray(item.colors) && item.colors.length > 0 ? item.colors : DEFAULT_ITEM.colors).map((c: any, index: number) => {
    if (typeof c === 'string') {
      const lower = c.toLowerCase();
      const hex = lower.includes('indigo') ? '#3B3670'
        : lower.includes('white') ? '#FFFFFF'
        : lower.includes('gold') ? '#EAB308'
        : lower.includes('silver') || lower.includes('platinum') ? '#CBD5E1'
        : lower.includes('stone') ? '#94A3B8'
        : lower.includes('purple') ? '#7C3AED'
        : '#000000';
      return { name: c, hex, id: `color_${index}_${c}` };
    }
    return {
      name: c?.name || `Color ${index + 1}`,
      hex: c?.hex || '#000000',
      id: `color_${index}_${c?.name || index}`,
    };
  });

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState(normalizedColors[0]?.name || 'Midnight Black');
  const [selectedSize, setSelectedSize] = useState('XS');

  // Share Modal State (Screenshot 1)
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [shareTab, setShareTab] = useState<'link' | 'qr'>('link');
  const [copiedLink, setCopiedLink] = useState(false);

  const productUrl = `cikka.club/rewardstore/p${item.id || 2}`;

  const handleOpenShare = () => {
    setShareModalVisible(true);
    setCopiedLink(false);
  };

  const handleCopyLink = () => {
    setCopiedLink(true);
    setTimeout(() => {
      setCopiedLink(false);
    }, 2500);
  };

  const handleSharePlatform = async (platform: string) => {
    try {
      await Share.share({
        message: `Check out ${item.title} on Cikka Reward Store: ${productUrl}`,
        url: `https://${productUrl}`,
        title: item.title,
      });
    } catch (_e) {}
  };

  const handleAddToCart = () => {
    onNavigate?.('reward-cart', {
      item: {
        ...item,
        selectedColor,
        selectedSize,
      },
    });
  };

  const onScrollImages = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (slide !== activeImageIdx) {
      setActiveImageIdx(slide);
    }
  };

  return (
    <View style={styles.container}>
      {/* ── TOP FLOATING NAVIGATION BAR ── */}
      <View style={styles.floatingHeader}>
        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={() => (onBack ? onBack() : onNavigate?.('rewards'))}
          activeOpacity={0.8}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CikkaIcon name="ArrowLeft" size={19} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={handleOpenShare}
          activeOpacity={0.8}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <CikkaIcon name="Share2" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ── HERO MEDIA SECTION (Shadows Removed for Clean Crisp Imagery) ── */}
        <View style={styles.heroSection}>
          <FlatList
            data={item.images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScrollImages}
            scrollEventThrottle={16}
            keyExtractor={(_, index) => `hero_img_${index}`}
            renderItem={({ item: imgUri }) => (
              <View style={styles.heroImageWrap}>
                <Image source={{ uri: imgUri }} style={styles.heroImage} resizeMode="contain" />
              </View>
            )}
          />

          {/* Pill Carousel Indicator: [ ━  •  • ] */}
          <View style={styles.carouselPillContainer}>
            <View style={styles.carouselPill}>
              {item.images.map((_, idx) => {
                const isActive = idx === activeImageIdx;
                return (
                  <View
                    key={`carousel_dot_${idx}`}
                    style={[styles.carouselDot, isActive ? styles.carouselDotActive : styles.carouselDotInactive]}
                  />
                );
              })}
            </View>
          </View>
        </View>

        {/* ── PRODUCT DETAILS BOTTOM SHEET CARD ── */}
        <View style={styles.detailsSheetCard}>
          {/* Brand */}
          <Text style={styles.brandText}>{item.brand.toUpperCase()}</Text>

          {/* Title */}
          <Text style={styles.titleText}>{item.title}</Text>

          {/* Points */}
          <Text style={styles.pointsText}>{item.pts}</Text>

          {/* Description */}
          <Text style={styles.descText}>{item.desc}</Text>

          {/* ── COLOR SELECTION SECTION (Exact to Screenshot 2) ── */}
          <View style={styles.colorSection}>
            <Text style={styles.colorHeaderTitle}>
              Select Color: <Text style={styles.colorHeaderHighlight}>{selectedColor}</Text>
            </Text>

            <View style={styles.colorsRow}>
              {normalizedColors.map((colorObj, idx) => {
                const isSelected = selectedColor === colorObj.name;
                return (
                  <TouchableOpacity
                    key={colorObj.id || colorObj.name || `color_${idx}`}
                    style={[styles.colorPill, isSelected ? styles.colorPillSelected : styles.colorPillUnselected]}
                    activeOpacity={0.85}
                    onPress={() => setSelectedColor(colorObj.name)}
                  >
                    <View
                      style={[
                        styles.colorSwatchDot,
                        { backgroundColor: colorObj.hex },
                        isSelected && styles.colorSwatchDotSelected,
                      ]}
                    />
                    <Text style={[styles.colorPillText, isSelected ? styles.colorPillTextSelected : styles.colorPillTextUnselected]}>
                      {colorObj.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── SIZE SELECTION SECTION (Exact to Screenshot 2) ── */}
          <View style={styles.sizeSection}>
            <View style={styles.sizeHeaderRow}>
              <Text style={styles.sizeHeaderTitle}>Select Size</Text>
              <TouchableOpacity activeOpacity={0.7}>
                <Text style={styles.sizeGuideText}>Size Guide →</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.sizesRow}>
              {(item.sizes || ['XS', 'S', 'M', 'L', 'XL']).map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <TouchableOpacity
                    key={`size_${size}`}
                    style={[styles.sizePill, isSelected && styles.sizePillSelected]}
                    activeOpacity={0.8}
                    onPress={() => setSelectedSize(size)}
                  >
                    <Text style={[styles.sizePillText, isSelected && styles.sizePillTextSelected]}>
                      {size}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ── FIXED / STICKY BOTTOM ACTION BAR (Shifted Upwards Slightly) ── */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomLeftRow}>
          <View style={styles.greenGlowDot} />
          <Text style={styles.zeroCashText}>₹0 CASH</Text>
        </View>

        <TouchableOpacity style={styles.addToCartBtn} activeOpacity={0.88} onPress={handleAddToCart}>
          <Text style={styles.addToCartBtnText}>Add to C-Cart</Text>
        </TouchableOpacity>
      </View>

      {/* ── SHARE PRIVILEGE PRODUCT MODAL (Exact to Screenshot 1) ── */}
      <Modal
        visible={shareModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setShareModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShareModalVisible(false)}
          />

          <View style={styles.shareSheet}>
            {/* Modal Header */}
            <View style={styles.shareHeaderRow}>
              <View style={styles.shareHeaderLeft}>
                <View style={styles.shareIconBadge}>
                  <CikkaIcon name="Share2" size={17} color="#8B5CF6" />
                </View>
                <Text style={styles.shareModalTitle}>Share Privilege Product</Text>
              </View>

              <TouchableOpacity
                style={styles.shareCloseBtn}
                onPress={() => setShareModalVisible(false)}
                activeOpacity={0.8}
              >
                <CikkaIcon name="X" size={17} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Segment Switcher: [ Copy Link ] vs [ QR Code ] */}
            <View style={styles.shareTabContainer}>
              <TouchableOpacity
                style={[styles.shareTabBtn, shareTab === 'link' && styles.shareTabBtnActive]}
                activeOpacity={0.85}
                onPress={() => setShareTab('link')}
              >
                <Text style={[styles.shareTabText, shareTab === 'link' && styles.shareTabTextActive]}>
                  Copy Link
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shareTabBtn, shareTab === 'qr' && styles.shareTabBtnActive]}
                activeOpacity={0.85}
                onPress={() => setShareTab('qr')}
              >
                <Text style={[styles.shareTabText, shareTab === 'qr' && styles.shareTabTextActive]}>
                  QR Code
                </Text>
              </TouchableOpacity>
            </View>

            {/* Product Summary Preview Card */}
            <View style={styles.shareProductCard}>
              <Image source={{ uri: item.images[0] }} style={styles.shareProductImg} resizeMode="cover" />
              <View style={styles.shareProductMeta}>
                <Text style={styles.shareBrandText}>{item.brand.toUpperCase()}</Text>
                <Text style={styles.shareProductTitle} numberOfLines={1}>{item.title}</Text>
                <View style={styles.sharePriceRow}>
                  <Text style={styles.sharePtsText}>{item.pts}</Text>
                  <View style={styles.shareCashBadge}>
                    <Text style={styles.shareCashBadgeText}>₹0 CASH</Text>
                  </View>
                </View>
              </View>
            </View>

            {shareTab === 'link' ? (
              <>
                {/* Product Link Input Section */}
                <View style={styles.shareSectionWrap}>
                  <Text style={styles.shareSectionLabel}>PRODUCT LINK</Text>
                  <View style={styles.linkBarWrap}>
                    <Text style={styles.linkBarText} numberOfLines={1}>
                      {productUrl}
                    </Text>
                    <TouchableOpacity
                      style={styles.copyLinkBtn}
                      activeOpacity={0.85}
                      onPress={handleCopyLink}
                    >
                      <Text style={styles.copyLinkBtnText}>
                        {copiedLink ? 'Copied! ✓' : 'Copy Link'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Share Via Platform Section */}
                <View style={styles.shareSectionWrap}>
                  <Text style={styles.shareSectionLabel}>SHARE VIA PLATFORM</Text>
                  <View style={styles.platformsRow}>
                    {/* WhatsApp */}
                    <TouchableOpacity
                      style={styles.platformItem}
                      activeOpacity={0.8}
                      onPress={() => handleSharePlatform('whatsapp')}
                    >
                      <View style={[styles.platformIconCircle, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
                        <CikkaIcon name="MessageCircle" size={24} color="#22C55E" />
                      </View>
                      <Text style={styles.platformLabel}>WhatsApp</Text>
                    </TouchableOpacity>

                    {/* IG Feed */}
                    <TouchableOpacity
                      style={styles.platformItem}
                      activeOpacity={0.8}
                      onPress={() => handleSharePlatform('instagram')}
                    >
                      <View style={[styles.platformIconCircle, { backgroundColor: '#FDF2F8', borderColor: '#FBCFE8' }]}>
                        <CikkaIcon name="Instagram" size={24} color="#E1306C" />
                      </View>
                      <Text style={styles.platformLabel}>IG Feed</Text>
                    </TouchableOpacity>

                    {/* IG Story */}
                    <TouchableOpacity
                      style={styles.platformItem}
                      activeOpacity={0.8}
                      onPress={() => handleSharePlatform('ig-story')}
                    >
                      <View style={[styles.platformIconCircle, { backgroundColor: '#FFF1F2', borderColor: '#FECDD3' }]}>
                        <CikkaIcon name="PlusCircle" size={24} color="#F43F5E" />
                      </View>
                      <Text style={styles.platformLabel}>IG Story</Text>
                    </TouchableOpacity>

                    {/* X */}
                    <TouchableOpacity
                      style={styles.platformItem}
                      activeOpacity={0.8}
                      onPress={() => handleSharePlatform('twitter')}
                    >
                      <View style={[styles.platformIconCircle, { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }]}>
                        <CikkaIcon name="Twitter" size={22} color="#0F172A" />
                      </View>
                      <Text style={styles.platformLabel}>X</Text>
                    </TouchableOpacity>

                    {/* More */}
                    <TouchableOpacity
                      style={styles.platformItem}
                      activeOpacity={0.8}
                      onPress={() => handleSharePlatform('more')}
                    >
                      <View style={[styles.platformIconCircle, { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }]}>
                        <CikkaIcon name="Upload" size={22} color="#8B5CF6" />
                      </View>
                      <Text style={styles.platformLabel}>More</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            ) : (
              /* QR Code Tab View */
              <View style={styles.qrCodeContainer}>
                <View style={styles.qrCodeCard}>
                  <QRCode
                    value={`https://${productUrl}`}
                    size={170}
                    color="#0F172A"
                    backgroundColor="#FFFFFF"
                  />
                </View>
                <Text style={styles.qrScanText}>Scan to redeem this privilege reward instantly</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090610',
  },

  /* Floating Header */
  floatingHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 48 : 36,
    left: 20,
    right: 20,
    zIndex: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(25, 20, 35, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },

  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 130,
  },

  /* Hero Media (Clean, No dark shadow overlay) */
  heroSection: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.48,
    position: 'relative',
    backgroundColor: '#ECECEC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroImageWrap: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: SCREEN_WIDTH * 0.9,
    height: '100%',
  },

  /* Pill Carousel Indicator */
  carouselPillContainer: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  carouselPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 12, 22, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  carouselDot: {
    height: 4,
    borderRadius: 2,
  },
  carouselDotActive: {
    width: 22,
    backgroundColor: '#FFFFFF',
  },
  carouselDotInactive: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },

  /* Details Bottom Sheet Card */
  detailsSheetCard: {
    marginTop: -20,
    backgroundColor: '#120E1C',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  titleText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    marginBottom: 8,
    lineHeight: 28,
  },
  pointsText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#C084FC',
    letterSpacing: -0.2,
    marginBottom: 16,
  },
  descText: {
    fontSize: 13,
    lineHeight: 21,
    color: '#9CA3AF',
    fontWeight: '400',
    marginBottom: 24,
  },

  /* Color Selector */
  colorSection: {
    marginTop: 4,
    marginBottom: 20,
  },
  colorHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  colorHeaderHighlight: {
    color: '#E2E8F0',
    fontWeight: '700',
  },
  colorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  colorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    gap: 8,
  },
  colorPillSelected: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  colorPillUnselected: {
    backgroundColor: '#1E1730',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  colorSwatchDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  colorSwatchDotSelected: {
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.3)',
  },
  colorPillText: {
    fontSize: 12.5,
  },
  colorPillTextSelected: {
    color: '#09090B',
    fontWeight: '800',
  },
  colorPillTextUnselected: {
    color: '#9CA3AF',
    fontWeight: '700',
  },

  /* Size Selector (Exact to Screenshot 2) */
  sizeSection: {
    marginTop: 4,
  },
  sizeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sizeHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sizeGuideText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
  },
  sizesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sizePill: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#1E1730',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizePillSelected: {
    backgroundColor: '#2D234A',
    borderColor: '#8B5CF6',
  },
  sizePillText: {
    fontSize: 13,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.85)',
  },
  sizePillTextSelected: {
    color: '#FFFFFF',
    fontWeight: '900',
  },

  /* Fixed Sticky Bottom Bar (Shifted Upwards Slightly) */
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 96 : 84,
    backgroundColor: '#0B0714',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
  },
  bottomLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greenGlowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  zeroCashText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  addToCartBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  addToCartBtnText: {
    color: '#09090B',
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: -0.1,
  },

  /* Share Privilege Product Modal (Screenshot 1) */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  shareSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: Platform.OS === 'ios' ? 38 : 26,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  shareHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  shareHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  shareIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  shareCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Segment Switcher */
  shareTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 3,
    marginBottom: 16,
  },
  shareTabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  shareTabBtnActive: {
    backgroundColor: '#000000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  shareTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  shareTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  /* Product Summary Preview Card */
  shareProductCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 18,
    gap: 12,
  },
  shareProductImg: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  shareProductMeta: {
    flex: 1,
    justifyContent: 'center',
  },
  shareBrandText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#8B5CF6',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  shareProductTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  sharePriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sharePtsText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#8B5CF6',
  },
  shareCashBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  shareCashBadgeText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '800',
  },

  /* Product Link Section */
  shareSectionWrap: {
    marginBottom: 18,
  },
  shareSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  linkBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 4,
    height: 48,
  },
  linkBarText: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
    marginRight: 8,
  },
  copyLinkBtn: {
    backgroundColor: '#000000',
    borderRadius: 10,
    paddingHorizontal: 16,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyLinkBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },

  /* Platforms Row */
  platformsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  platformItem: {
    alignItems: 'center',
  },
  platformIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  platformLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },

  /* QR Code View */
  qrCodeContainer: {
    alignItems: 'center',
    paddingVertical: 18,
  },
  qrCodeCard: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 12,
  },
  qrScanText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },
});
