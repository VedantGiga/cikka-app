import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  Keyboard,
  Animated,
  Easing,
} from 'react-native';
import {
  useScaledWindowDimensions as useWindowDimensions,
  ScaledModal as Modal,
  usePhoneViewport,
} from '@/components/common/PhoneViewportScaler';
import Svg, { Path, Circle, Polygon } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { apiRequest, getActiveBaseUrl, getAuthToken } from '@/api/client';
import { useAuth } from '@/context/AuthContext';

import { runTryAsync } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';

export interface AddReviewModalProps {
  visible: boolean;
  onClose: () => void;
  productId: string;
  productTitle: string;
  productBrand?: string;
  productImage?: string;
  onReviewSubmitted?: (newReview: any) => void;
}

interface LocalMediaAsset {
  uri: string;
  type: 'image' | 'video';
  mimeType?: string;
  fileName?: string;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Disappointing',
  2: 'Fair',
  3: 'Average',
  4: 'Very Good',
  5: 'Exceptional Luxury',
};

export const AddReviewModal: React.FC<AddReviewModalProps> = ({
  visible,
  onClose,
  productId,
  productTitle,
  productBrand,
  productImage,
  onReviewSubmitted,
}) => {
  const insets = useSafeAreaInsets();
  const { height: SCREEN_HEIGHT } = useWindowDimensions();
  const { user } = useAuth();
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [mediaList, setMediaList] = useState<LocalMediaAsset[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadProgressText, setUploadProgressText] = useState<string>('');

  // Animation drivers
  const [rendered, setRendered] = useState<boolean>(visible);
  const blurDropAnim = useState(() => new Animated.Value(-SCREEN_HEIGHT))[0];
  const blurOpacityAnim = useState(() => new Animated.Value(0))[0];
  const sheetAnim = useState(() => new Animated.Value(SCREEN_HEIGHT))[0];

  // Keyboard handling (same approach as the checkout "add new card" sheet): lift the whole sheet by the
  // keyboard height with a native-driven animation, and cap its height so the form stays reachable.
  const { scale: viewportScale } = usePhoneViewport();
  const [kbHeight, setKbHeight] = useState(0);
  const [overlayHeight, setOverlayHeight] = useState(0);
  const kbLiftAnim = useState(() => new Animated.Value(0))[0];
  const bodyScrollRef = useRef<ScrollView>(null);
  const kbVirtual = kbHeight / (viewportScale || 1);
  // If the OS already resized the window for the keyboard (adjustResize), don't lift a second time.
  const windowResized = kbVirtual > 0 && overlayHeight > 0 && overlayHeight < SCREEN_HEIGHT - kbVirtual / 2;
  const kbLift = kbVirtual > 0 && !windowResized ? kbVirtual : 0;

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvt, (e) => {
      setKbHeight(e?.endCoordinates?.height || 0);
      setTimeout(() => bodyScrollRef.current?.scrollToEnd({ animated: true }), 140);
    });
    const subHide = Keyboard.addListener(hideEvt, () => setKbHeight(0));
    return () => { subShow.remove(); subHide.remove(); };
  }, []);

  useEffect(() => {
    Animated.timing(kbLiftAnim, {
      toValue: -kbLift,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [kbLift, kbLiftAnim]);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      blurDropAnim.setValue(-SCREEN_HEIGHT);
      blurOpacityAnim.setValue(0);
      sheetAnim.setValue(SCREEN_HEIGHT);

      Animated.parallel([
        Animated.timing(blurDropAnim, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(blurOpacityAnim, {
          toValue: 1,
          duration: 260,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(sheetAnim, {
          toValue: 0,
          damping: 26,
          stiffness: 220,
          mass: 0.9,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(blurDropAnim, {
          toValue: -SCREEN_HEIGHT,
          duration: 250,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(blurOpacityAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
      });
    }
  }, [visible]);

  const resetForm = () => {
    setRating(5);
    setTitle('');
    setComment('');
    setMediaList([]);
    setSubmitting(false);
    setUploadProgressText('');
  };

  const handleClose = () => {
    if (!submitting) {
      Animated.parallel([
        Animated.timing(blurDropAnim, {
          toValue: -SCREEN_HEIGHT,
          duration: 250,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(blurOpacityAnim, {
          toValue: 0,
          duration: 220,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(sheetAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 240,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
        resetForm();
        onClose();
      });
    }
  };

  const handlePickMedia = async () => {
    if (mediaList.length >= 6) {
      Alert.alert('Limit Reached', 'You can upload up to 5 photos and 1 video.');
      return;
    }

    return await runTryAsync(async () => {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Required', 'Please enable photo & video access to attach unboxing media to your review.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsMultipleSelection: true,
        quality: 0.8,
        selectionLimit: 6 - mediaList.length,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const hasExistingVideo = mediaList.some((m) => m.type === 'video');
        const newItems: LocalMediaAsset[] = [];

        for (const asset of result.assets) {
          const isVideo = asset.type === 'video';
          if (isVideo && (hasExistingVideo || newItems.some((m) => m.type === 'video'))) {
            Alert.alert('Notice', 'Only 1 video clip can be attached per review.');
            continue;
          }
          newItems.push({
            uri: asset.uri,
            type: isVideo ? 'video' : 'image',
            mimeType: asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
            fileName: asset.fileName || `media_${Date.now()}.${isVideo ? 'mp4' : 'jpg'}`,
          });
        }

        setMediaList((prev) => [...prev, ...newItems].slice(0, 6));
      }
    }, async (err: any) => {
      Alert.alert('Selection Error', err.message || 'Unable to open media picker.');
    }, null);
  };

  const handleRemoveMedia = (index: number) => {
    setMediaList((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadSingleAsset = async (asset: LocalMediaAsset): Promise<string> => {
    const formData = new FormData();
    const uriParts = asset.uri.split('.');
    const fileType = uriParts[uriParts.length - 1] || (asset.type === 'video' ? 'mp4' : 'jpg');

    formData.append('file', {
      uri: Platform.OS === 'android' ? asset.uri : asset.uri.replace('file://', ''),
      name: asset.fileName || `review_upload_${Date.now()}.${fileType}`,
      type: asset.mimeType || (asset.type === 'video' ? `video/${fileType}` : `image/${fileType}`),
    } as any);

    const baseUrl = getActiveBaseUrl();
    const res = await fetch(`${baseUrl}/uploads/media?folder=reviews`, {
      method: 'POST',
      body: formData,
      headers: {
        Accept: 'application/json',
        ...(getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : {}),
      },
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `Upload failed with HTTP ${res.status}`);
    }

    const json = await res.json();
    return json.url || json.key || asset.uri;
  };

  const handleSubmit = async () => {
    if (!comment.trim() || comment.trim().length < 5) {
      Alert.alert('Required Field', 'Please share a brief review of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    return await runTryAsync(async () => {
      const uploadedPhotos: string[] = [];
      let uploadedVideoUrl: string | undefined = undefined;

      if (mediaList.length > 0) {
        setUploadProgressText(`Uploading ${mediaList.length} media file(s)...`);
        for (let i = 0; i < mediaList.length; i++) {
          const item = mediaList[i];
          setUploadProgressText(`Uploading media ${i + 1} of ${mediaList.length}...`);
          try {
            const uploadedUrl = await uploadSingleAsset(item);
            if (item.type === 'video') uploadedVideoUrl = uploadedUrl;
            else uploadedPhotos.push(uploadedUrl);
          } catch (_err) {
            if (item.type === 'video') uploadedVideoUrl = item.uri;
            else uploadedPhotos.push(item.uri);
          }
        }
      }

      setUploadProgressText('Publishing verified review...');

      const payload = {
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
        photos: uploadedPhotos,
        videoUrl: uploadedVideoUrl,
        name: user?.name || 'Verified Buyer',
      };

      const res = await apiRequest<{
        success: boolean;
        message?: string;
        review: any;
      }>(`/products/${productId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res && res.success && res.review) {
        Alert.alert('Review Published', 'Thank you! Your verified customer review is now live.');
        onReviewSubmitted?.(res.review);
        handleClose();
      } else {
        throw new Error(res?.message || 'Failed to submit review');
      }
    }, async (err: any) => {
      Alert.alert('Submission Error', err.message || 'Unable to submit review at this time. Please retry.');
    }, async () => {
      setSubmitting(false);
      setUploadProgressText('');
    });
  };

  if (!visible && !rendered) return null;

  return (
    <Modal
      visible={true}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay} onLayout={(e) => setOverlayHeight(e.nativeEvent.layout.height)}>
        {/* Top-Down Dropping Blur Backdrop */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateY: blurDropAnim }],
              opacity: blurOpacityAnim,
            },
          ]}
          pointerEvents="box-none"
        >
          <CikkaBlurBackdrop
            inModal
            blurIntensity={10}
            blurRadius={3}
            darkness="rgba(15, 23, 42, 0.18)"
            onPress={handleClose}
          />
        </Animated.View>

        {/* Luxury White Bottom Sheet */}
        <View style={styles.keyboardContainer}>
          <Animated.View
            style={[
              styles.sheetContainer,
              kbVirtual > 0 ? { maxHeight: Math.max(280, (windowResized ? overlayHeight : SCREEN_HEIGHT - kbLift) - Math.max(insets.top, 24) - 8) } : null,
              { transform: [{ translateY: Animated.add(sheetAnim, kbLiftAnim) }] },
            ]}
          >
            <View style={styles.dragHandle} />

            {/* Header */}
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>Write a Review</Text>
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {productBrand ? `${productBrand} • ` : ''}{productTitle}
                </Text>
              </View>
              <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(34)}
                onPress={handleClose}
                disabled={submitting}
                style={styles.closeBtn}
                activeOpacity={0.7}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth={2.5}>
                  <Path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </TouchableOpacity>
            </View>

            <ScrollView ref={bodyScrollRef} style={styles.scrollBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Product Snapshot */}
              <View style={styles.productSnapshotRow}>
                {productImage ? (
                  <Image source={{ uri: productImage }} style={styles.snapshotImg} />
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={styles.snapshotTitle} numberOfLines={2}>
                    {productTitle}
                  </Text>
                  <Text style={styles.verifiedBadgeText}>Verified Purchase Eligibility</Text>
                </View>
              </View>

              {/* Star Rating Picker */}
              <View style={styles.starSection}>
                <Text style={styles.sectionLabel}>Overall Rating</Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const isFilled = starVal <= rating;
                    return (
                      <TouchableOpacity accessibilityLabel={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                        key={starVal}
                        onPress={() => setRating(starVal)}
                        activeOpacity={0.7}
                        style={styles.starTouchBtn}
                      >
                        <Svg
                          width={36}
                          height={36}
                          viewBox="0 0 24 24"
                          fill={isFilled ? '#F59E0B' : 'none'}
                          stroke={isFilled ? '#F59E0B' : '#CBD5E1'}
                          strokeWidth={1.8}
                        >
                          <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </Svg>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={styles.ratingDescriptor}>{RATING_LABELS[rating]}</Text>
              </View>

              {/* Headline / Title Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Headline (Optional)</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Exceptional soundstage and finish"
                  placeholderTextColor="#94A3B8"
                  value={title}
                  onChangeText={setTitle}
                  maxLength={80}
                />
              </View>

              {/* Review Comment Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Your Experience (Required)</Text>
                <TextInput
                  style={[styles.textInput, styles.textAreaInput]}
                  placeholder="What did you like or dislike? How is the quality, fit, finish, or comfort?"
                  placeholderTextColor="#94A3B8"
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              {/* Media Upload (Photos & Video) */}
              <View style={styles.inputGroup}>
                <View style={styles.mediaHeaderRow}>
                  <Text style={styles.inputLabel}>Photos & Video (Optional)</Text>
                  <Text style={styles.mediaCountText}>{mediaList.length}/6</Text>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mediaScroll}>
                  {/* Upload Button */}
                  {mediaList.length < 6 && (
                    <TouchableOpacity
                      style={styles.addMediaBtn}
                      onPress={handlePickMedia}
                      activeOpacity={0.8}
                      disabled={submitting}
                    >
                      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth={2}>
                        <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                        <Circle cx="12" cy="13" r="4" />
                      </Svg>
                      <Text style={styles.addMediaText}>Add Media</Text>
                    </TouchableOpacity>
                  )}

                  {/* Previews */}
                  {mediaList.map((item, idx) => (
                    <View key={idx} style={styles.mediaPreviewThumb}>
                      <Image source={{ uri: item.uri }} style={styles.mediaImg} />
                      {item.type === 'video' && (
                        <View style={styles.videoBadge}>
                          <Svg width={12} height={12} viewBox="0 0 24 24" fill="#FFFFFF" stroke="none">
                            <Polygon points="5 3 19 12 5 21 5 3" />
                          </Svg>
                        </View>
                      )}
                      <TouchableOpacity accessibilityLabel="Remove" hitSlop={hitSlopFor(22)}
                        style={styles.removeMediaBtn}
                        onPress={() => handleRemoveMedia(idx)}
                        disabled={submitting}
                        activeOpacity={0.7}
                      >
                        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3}>
                          <Path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
                <Text style={styles.mediaHintText}>
                  Attach unboxing pictures or short video clips to help fellow luxury shoppers.
                </Text>
              </View>

              {/* Progress / Status feedback */}
              {uploadProgressText ? (
                <View style={styles.progressWrap}>
                  <ActivityIndicator size="small" color="#7C3AED" />
                  <Text style={styles.progressText}>{uploadProgressText}</Text>
                </View>
              ) : null}

              {/* Submit Button */}
              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                onPress={handleSubmit}
                disabled={submitting}
                activeOpacity={0.88}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Submit Verified Review</Text>
                )}
              </TouchableOpacity>

              <View style={{ height: Math.max(insets.bottom + 20, Platform.OS === 'android' ? 36 : 28) }} />
            </ScrollView>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  keyboardContainer: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: '90%',
    paddingHorizontal: 20,
    paddingTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 20,
  },
  dragHandle: {
    width: 44,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingTop: 14,
  },
  productSnapshotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  snapshotImg: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#EDF2F7',
  },
  snapshotTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 18,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
    marginTop: 3,
  },
  starSection: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  starTouchBtn: {
    padding: 4,
  },
  ratingDescriptor: {
    fontSize: 14,
    fontWeight: '800',
    color: '#D97706',
    marginTop: 8,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 13.5,
    color: '#0F172A',
  },
  textAreaInput: {
    height: 104,
    paddingTop: 12,
  },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  mediaCountText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  mediaScroll: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 4,
  },
  addMediaBtn: {
    width: 76,
    height: 76,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(124, 58, 237, 0.45)',
    backgroundColor: 'rgba(124, 58, 237, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addMediaText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  mediaPreviewThumb: {
    width: 76,
    height: 76,
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  mediaImg: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F1F5F9',
  },
  videoBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeMediaBtn: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaHintText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 8,
    lineHeight: 16,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  progressText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#7C3AED',
  },
  submitBtn: {
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
