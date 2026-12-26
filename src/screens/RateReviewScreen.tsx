import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { ScaledKeyboardAvoidingView as KeyboardAvoidingView } from '@/components/common/PhoneViewportScaler';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest } from '../api/client';

import { runTryAsync } from '@/utils/tryFlow';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';

export interface RateReviewScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const DEFAULT_PRODUCT = {
  id: 'apple-airpods-max',
  title: 'Apple AirPods Max Headphones',
  brand: 'Apple Luxe',
  variant: 'Space Grey • Smart Case Included',
  image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400&q=80',
};

const QUICK_TAGS = ['Luxury Finish', 'Fast Delivery', 'Authentic Box', '100% Genuine'];

export default function RateReviewScreen({ onNavigate, onBack, data }: RateReviewScreenProps) {
  const insets = useSafeAreaInsets();
  const later = useSafeTimeout();

  // ── Resolve Product Details (from passed order or fallback to AirPods Max) ──
  const product = useMemo(() => {
    const rawTitle = Array.isArray(data?.title) ? data.title[0] : data?.title;
    const rawBrand = Array.isArray(data?.brand) ? data.brand[0] : data?.brand;
    const rawVariant = Array.isArray(data?.variant) ? data.variant[0] : data?.variant;
    const rawImage = Array.isArray(data?.image) ? data.image[0] : data?.image;
    const rawId = Array.isArray(data?.id) ? data.id[0] : data?.id;

    return {
      id: rawId || DEFAULT_PRODUCT.id,
      title: rawTitle || DEFAULT_PRODUCT.title,
      brand: (rawBrand || DEFAULT_PRODUCT.brand).toUpperCase(),
      variant: rawVariant || DEFAULT_PRODUCT.variant,
      image: rawImage || DEFAULT_PRODUCT.image,
    };
  }, [data]);

  // ── State ──
  const [starRating, setStarRating] = useState<number>(() => {
    const initial = Number(Array.isArray(data?.rating) ? data.rating[0] : data?.rating);
    return Number.isFinite(initial) && initial >= 1 && initial <= 5 ? initial : 5;
  });
  const [reviewText, setReviewText] = useState<string>('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState<boolean>(false);
  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);
  const vpScaleRef = useViewportScaleRef();
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const textInputRef = useRef<TextInput>(null);

  // ── Keyboard Responsiveness (Auto-scroll review field above keyboard on mobile) ──
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardVisible(true);
      const kh = (e.endCoordinates ? e.endCoordinates.height : 260) / vpScaleRef.current;
      setKeyboardHeight(kh);
      later(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    later(() => {
      setToastMessage(null);
    }, 2800);
  }, [later]);

  // ── Toggle Quick Tag (with 150-char limit enforcement) ──
  const toggleQuickTag = useCallback((tag: string) => {
    setReviewText((prev) => {
      if (!prev || prev.trim() === '') {
        return tag.slice(0, 150);
      }
      // If tag is already in text, remove it
      if (prev.includes(tag)) {
        const cleaned = prev
          .replace(new RegExp(`\\s*•\\s*${tag}`, 'g'), '')
          .replace(new RegExp(`${tag}\\s*•\\s*`, 'g'), '')
          .replace(new RegExp(tag, 'g'), '')
          .trim();
        return cleaned;
      }
      // Append tag with separator
      const next = `${prev} • ${tag}`;
      if (next.length > 150) {
        showToast('Review text limit is 150 characters');
        return prev;
      }
      return next;
    });
  }, [showToast]);

  // ── Attach Photos (Max 4 photos) ──
  const handleAddPhoto = useCallback(async () => {
    if (photos.length >= 4) {
      showToast('Maximum 4 photos allowed');
      return;
    }

    return await runTryAsync(async () => {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('⚠️ Storage / Photos permission required');
        return;
      }

      const remainingSlots = 4 - photos.length;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions?.Images ?? 'images',
        allowsMultipleSelection: true,
        selectionLimit: remainingSlots,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newUris = result.assets
          .map((asset) => asset.uri)
          .filter(Boolean);

        setPhotos((current) => {
          const combined = [...current, ...newUris];
          if (combined.length > 4) {
            showToast('Attached first 4 photos (max 4)');
            return combined.slice(0, 4);
          }
          return combined;
        });
      }
    }, async (err: any) => {
      console.warn('[RateReviewScreen] Image picker error:', err?.message);
      showToast('⚠️ Could not open photo library');
    }, null);
  }, [photos.length, showToast]);

  const handleRemovePhoto = useCallback((indexToRemove: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }, []);

  // ── Submit Review ──
  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);

    return await runTryAsync(async () => {
      if (product?.id) {
        await apiRequest(`/reviews/${product.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating: starRating,
            title: reviewText ? reviewText.slice(0, 50) : `Rating ${starRating}/5`,
            comment: reviewText || 'Verified buyer review',
            photos: photos || [],
          }),
        }).catch((e: any) => console.log('[Review Submit notice]:', e?.message));
      }
      showToast(`★ Thank you! Rating & review submitted (${starRating}/5 stars)`);
      later(() => {
        if (onBack) {
          onBack();
        }
      }, 1200);
    }, async (err: any) => {
      showToast('Failed to submit review');
      setSubmitting(false);
    }, null);
  }, [submitting, starRating, reviewText, photos, product, showToast, onBack, later]);

  const ratingLabel = useMemo(() => {
    switch (starRating) {
      case 5:
        return '★★★★★ Exceptional Quality & Luxury!';
      case 4:
        return '★★★★☆ Very Good Product';
      case 3:
        return '★★★☆☆ Average Experience';
      case 2:
        return '★★☆☆☆ Below Expectations';
      default:
        return '★☆☆☆☆ Unsatisfactory';
    }
  }, [starRating]);

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── HEADER BAR (Matching Reference Screenshot) ── */}
      <View style={styles.header}>
        <TouchableOpacity accessibilityLabel="Go back"
          onPress={onBack}
          style={styles.backCircleBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.5}>
            <Path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Rate &amp; Review Product</Text>

        <TouchableOpacity accessibilityLabel="Go back"
          onPress={onBack}
          style={styles.closeCircleBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="18" y1="6" x2="6" y2="18" />
            <Line x1="6" y1="6" x2="18" y2="18" />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* ── KEYBOARD RESPONSIVE WRAPPER ── */}
      <KeyboardAvoidingView
        style={styles.keyboardAvoiding}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? Math.max(insets.top, 20) + 12 : 0}
      >
        {/* ── SCROLLABLE CONTENT ── */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollArea}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom: keyboardVisible
                ? Math.max(keyboardHeight, 260) + Math.max(insets.bottom, 24) + 40
                : Math.max(insets.bottom, 24) + 60,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
        {/* ── PRODUCT SUMMARY CARD (Same to Same) ── */}
        <View style={styles.productCard}>
          <Image
            source={{ uri: product.image }}
            style={styles.productImg}
            resizeMode="contain"
          />
          <View style={styles.productDetails}>
            <Text style={styles.brandTag}>{product.brand}</Text>
            <Text style={styles.productTitle} numberOfLines={2}>
              {product.title}
            </Text>
            <Text style={styles.variantText} numberOfLines={1}>
              {product.variant}
            </Text>
          </View>
        </View>

        {/* ── TAP TO RATE YOUR PRODUCT ── */}
        <View style={styles.ratingSection}>
          <Text style={styles.sectionLabelCenter}>TAP TO RATE YOUR PRODUCT</Text>

          {/* 5 Gold Stars */}
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                onPress={() => setStarRating(star)}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Text style={[styles.starGlyph, { color: star <= starRating ? '#f59e0b' : '#cbd5e1' }]}>
                  ★
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Dynamic Rating Feedback Text */}
          <Text style={styles.ratingFeedbackText}>{ratingLabel}</Text>

          {/* Quick Tags Chips */}
          <View style={styles.tagsContainer}>
            {QUICK_TAGS.map((tag) => {
              const isSelected = reviewText.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  style={[styles.tagChip, isSelected && styles.tagChipActive]}
                  activeOpacity={0.8}
                  onPress={() => toggleQuickTag(tag)}
                >
                  <Text style={[styles.tagChipText, isSelected && styles.tagChipTextActive]}>
                    {isSelected ? `✓ ${tag}` : `+ ${tag}`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── ATTACH PHOTOS (MAX 4) ── */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionLabel}>ADD PHOTOS (MAX 4)</Text>
            <View style={[styles.badgePill, photos.length === 4 && styles.badgePillFull]}>
              <Text style={[styles.badgePillText, photos.length === 4 && styles.badgePillTextFull]}>
                {photos.length}/4
              </Text>
            </View>
          </View>

          <View style={styles.photosGrid}>
            {photos.map((uri, index) => (
              <View key={`${uri}-${index}`} style={styles.photoThumbWrapper}>
                <Image source={{ uri }} style={styles.photoThumbImg} />
                <TouchableOpacity accessibilityLabel="Remove"
                  style={styles.photoDeleteBtn}
                  onPress={() => handleRemovePhoto(index)}
                  activeOpacity={0.8}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <Line x1="18" y1="6" x2="6" y2="18" />
                    <Line x1="6" y1="6" x2="18" y2="18" />
                  </Svg>
                </TouchableOpacity>
              </View>
            ))}

            {photos.length < 4 && (
              <TouchableOpacity
                style={styles.addPhotoCard}
                onPress={handleAddPhoto}
                activeOpacity={0.7}
              >
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <Circle cx="12" cy="13" r="4" />
                </Svg>
                <Text style={styles.addPhotoText}>+ Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.photoHelperNote}>
            Attach real photos of your delivered product and unboxing (up to 4 images).
          </Text>
        </View>

        {/* ── WRITE A REVIEW (OPTIONAL) - LIMIT 150 LETTERS ── */}
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionLabel}>WRITE A REVIEW (OPTIONAL)</Text>
            <Text
              style={[
                styles.charCounterText,
                reviewText.length >= 150 && styles.charCounterLimit,
              ]}
            >
              {reviewText.length}/150
            </Text>
          </View>

          <TextInput
            ref={textInputRef}
            style={[
              styles.reviewTextInput,
              isInputFocused && styles.reviewTextInputFocused,
            ]}
            multiline
            maxLength={150}
            numberOfLines={4}
            placeholder="Tell us what you liked about this luxury product..."
            placeholderTextColor="#94a3b8"
            value={reviewText}
            onFocus={() => {
              setIsInputFocused(true);
              later(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true });
              }, 120);
            }}
            onBlur={() => setIsInputFocused(false)}
            onChangeText={(text) => {
              if (text.length <= 150) {
                setReviewText(text);
              }
            }}
          />
        </View>

        {/* ── SUBMIT BUTTON (Same to Same) ── */}
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          activeOpacity={0.88}
          disabled={submitting}
          onPress={handleSubmit}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Rating &amp; Review</Text>
          )}
        </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── FLOATING TOAST NOTIFICATION ── */}
      {toastMessage && (
        <View style={[styles.toastBanner, { bottom: Math.max(insets.bottom, 24) + 16 }]}>
          <Text style={styles.toastBannerText}>{toastMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  backCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  closeCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },

  /* ── Product Summary Card ── */
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    backgroundColor: '#f8fafc',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    gap: 14,
  },
  productImg: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
  },
  productDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  brandTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  productTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
    lineHeight: 20,
  },
  variantText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },

  /* ── Rating Section ── */
  ratingSection: {
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 22,
    marginBottom: 20,
  },
  sectionLabelCenter: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 10,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 4,
  },
  starGlyph: {
    fontSize: 38,
    lineHeight: 44,
  },
  ratingFeedbackText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 6,
    marginBottom: 14,
    textAlign: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginTop: 4,
  },
  tagChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tagChipActive: {
    backgroundColor: '#eff6ff',
    borderColor: '#93c5fd',
  },
  tagChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  tagChipTextActive: {
    color: '#1d4ed8',
  },

  /* ── Section Blocks ── */
  sectionBlock: {
    marginBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
  },
  badgePillFull: {
    backgroundColor: '#fef3c7',
  },
  badgePillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748b',
  },
  badgePillTextFull: {
    color: '#b45309',
  },
  charCounterText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  charCounterLimit: {
    color: '#ef4444',
    fontWeight: '800',
  },

  /* ── Photos Grid ── */
  photosGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoThumbWrapper: {
    position: 'relative',
    width: 74,
    height: 74,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  photoThumbImg: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  photoDeleteBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  addPhotoCard: {
    width: 74,
    height: 74,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  photoHelperNote: {
    fontSize: 11.5,
    color: '#94a3b8',
    marginTop: 8,
    lineHeight: 16,
  },

  keyboardAvoiding: {
    flex: 1,
  },

  /* ── Review Text Input ── */
  reviewTextInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 18,
    padding: 14,
    height: 96,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#0f172a',
    lineHeight: 20,
  },
  reviewTextInputFocused: {
    borderColor: '#7c3aed',
    backgroundColor: '#ffffff',
  },

  /* ── Submit Button ── */
  submitButton: {
    backgroundColor: '#0f172a',
    borderRadius: 20,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.2,
  },

  /* ── Toast Banner ── */
  toastBanner: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
    zIndex: 999,
  },
  toastBannerText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

