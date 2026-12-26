import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import '@/utils/applyGlobalFont';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Keyboard,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ScaledKeyboardAvoidingView as KeyboardAvoidingView } from '@/components/common/PhoneViewportScaler';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';
import { useAddress } from '@/context/AddressContext';
import { lookupPincode } from '@/services/pincodeLookup';
import { setPendingAddressReturn } from '@/utils/addressScreenEvents';

import { runTryAsync } from '@/utils/tryFlow';
export type AddressTagType = 'HOME' | 'OFFICE' | 'OTHER';

export interface AddAddressScreenData {
  mode?: 'add' | 'edit' | string;
  addressId?: string;
  tag?: string;
  name?: string;
  phone?: string;
  flatNo?: string;
  street?: string;
  city?: string;
  state?: string;
  pincode?: string;
  isDefault?: string | boolean;
  returnToDrawer?: string;
  from?: string;
}

export interface AddAddressScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  onSaveSuccess?: (message?: string) => void;
  data?: AddAddressScreenData;
}

const normalizeTag = (raw?: string): AddressTagType => {
  const upper = String(raw || 'HOME').toUpperCase();
  if (upper === 'OFFICE') return 'OFFICE';
  if (upper === 'OTHER') return 'OTHER';
  return 'HOME';
};

const renderTagSvg = (tag: AddressTagType, color: string) => {
  if (tag === 'HOME') {
    return (
      <Svg
        width={15}
        height={15}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <Polyline points="9 22 9 12 15 12 15 22" />
      </Svg>
    );
  }
  if (tag === 'OFFICE') {
    return (
      <Svg
        width={15}
        height={15}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Rect x="4" y="2" width="16" height="20" rx="2" />
        <Path d="M9 22v-4h6v4" />
        <Line x1="8" y1="6" x2="10" y2="6" />
        <Line x1="14" y1="6" x2="16" y2="6" />
        <Line x1="8" y1="10" x2="10" y2="10" />
        <Line x1="14" y1="10" x2="16" y2="10" />
        <Line x1="8" y1="14" x2="10" y2="14" />
        <Line x1="14" y1="14" x2="16" y2="14" />
      </Svg>
    );
  }
  return (
    <Svg
      width={15}
      height={15}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <Circle cx="12" cy="10" r="3" />
    </Svg>
  );
};

export default function AddAddressScreen({ onBack, onSaveSuccess, data }: AddAddressScreenProps) {
  useAdaptiveAndroidNavBar('light');
  const insets = useSafeAreaInsets();
  const { addresses, saveAddress } = useAddress();

  const editingAddressId = data?.addressId ? String(data.addressId) : null;
  const isEditMode = Boolean(editingAddressId) || data?.mode === 'edit';
  const shouldReopenAddresses = data?.returnToDrawer === 'addresses';

  const existingAddress = useMemo(() => {
    if (!editingAddressId) return null;
    return addresses.find((a) => a.id === editingAddressId) || null;
  }, [addresses, editingAddressId]);

  const parseBool = (val: unknown, fallback: boolean): boolean => {
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') return val.toLowerCase() === 'true';
    return fallback;
  };

  const [tag, setTag] = useState<AddressTagType>(() =>
    normalizeTag(existingAddress?.tag || data?.tag)
  );
  const [tagBarWidth, setTagBarWidth] = useState(0);
  const tagSlideAnim = useRef(
    new Animated.Value(tag === 'OFFICE' ? 1 : tag === 'OTHER' ? 2 : 0)
  ).current;

  useEffect(() => {
    const idx = tag === 'OFFICE' ? 1 : tag === 'OTHER' ? 2 : 0;
    Animated.spring(tagSlideAnim, {
      toValue: idx,
      damping: 22,
      stiffness: 260,
      mass: 0.78,
      useNativeDriver: true,
    }).start();
  }, [tag, tagSlideAnim]);
  const [name, setName] = useState<string>(() =>
    existingAddress?.name ?? (isEditMode ? data?.name || '' : '')
  );
  const [phone, setPhone] = useState<string>(() =>
    existingAddress?.phone ?? (isEditMode ? data?.phone || '' : '')
  );
  const [flatNo, setFlatNo] = useState<string>(() =>
    existingAddress?.flatNo || existingAddress?.houseNo || (isEditMode ? data?.flatNo || '' : '')
  );
  const [street, setStreet] = useState<string>(() =>
    existingAddress?.street ?? (isEditMode ? data?.street || '' : '')
  );
  const [city, setCity] = useState<string>(() =>
    existingAddress?.city ?? (isEditMode ? data?.city || '' : '')
  );
  const [stateVal, setStateVal] = useState<string>(() =>
    existingAddress?.state ?? (isEditMode ? data?.state || '' : '')
  );
  const [pincode, setPincode] = useState<string>(() =>
    existingAddress?.pincode ?? (isEditMode ? data?.pincode || '' : '')
  );
  const [isDefault, setIsDefault] = useState<boolean>(() =>
    existingAddress
      ? existingAddress.isDefault
      : parseBool(data?.isDefault, addresses.length === 0)
  );
  const [saving, setSaving] = useState(false);
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeError, setPincodeError] = useState<string | null>(null);
  const lastResolvedPincodeRef = useRef<string>(
    existingAddress?.pincode ?? (isEditMode ? data?.pincode || '' : '')
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const hydratedEditRef = useRef<string | null>(existingAddress?.id || null);

  const scrollViewRef = useRef<ScrollView>(null);
  const nameRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const flatRef = useRef<TextInput>(null);
  const streetRef = useRef<TextInput>(null);
  const cityRef = useRef<TextInput>(null);
  const stateRef = useRef<TextInput>(null);
  const pincodeRef = useRef<TextInput>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  type FocusFieldKey = 'name' | 'phone' | 'flatNo' | 'street' | 'city' | 'stateVal' | 'pincode';
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const vpScaleRef = useViewportScaleRef();
  const keyboardHeightRef = useRef(0);
  const animatedKbPad = useState(() => new Animated.Value(0))[0];
  const focusedFieldRef = useRef<FocusFieldKey | null>(null);
  const lastKbNumericRef = useRef(false);
  const lastTextKbHeightRef = useRef(0);
  const fieldLayoutsRef = useRef<Partial<Record<FocusFieldKey, { y: number; height: number }>>>({});
  const defaultCheckboxLayoutRef = useRef<{ y: number; height: number } | null>(null);
  const formOffsetYRef = useRef(18);
  const scrollYRef = useRef(0);
  const dragStartScrollYRef = useRef(0);
  const touchStartPosRef = useRef({ x: 0, y: 0 });
  const scrollViewHeightRef = useRef(0);
  const baseScrollViewHeightRef = useRef(0);
  const scrollContentHeightRef = useRef(0);
  const baseRootHeightRef = useRef(0);
  const rootHeightRef = useRef(0);
  const insetsBottomRef = useRef(insets.bottom);
  insetsBottomRef.current = insets.bottom;

  const isNumericField = (key: FocusFieldKey | null) =>
    key === 'pincode' || key === 'phone';

  const checkOsResized = useCallback((kbHeight: number) => {
    return (
      Platform.OS === 'ios' ||
      (kbHeight > 0 &&
        baseRootHeightRef.current > 0 &&
        rootHeightRef.current > 0 &&
        baseRootHeightRef.current - rootHeightRef.current > kbHeight * 0.45)
    );
  }, []);

  const animateKeyboardPad = useCallback(
    (toValue: number, onComplete?: () => void) => {
      Animated.timing(animatedKbPad, {
        toValue,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished && onComplete) {
          onComplete();
        }
      });
    },
    [animatedKbPad]
  );

  const dismissKeyboardSmoothly = useCallback(() => {
    if (keyboardHeightRef.current > 0) {
      Keyboard.dismiss();
    }
  }, []);

  useEffect(() => {
    const clean = pincode.replace(/\D/g, '');
    if (clean.length !== 6) {
      setPincodeLoading(false);
      return;
    }
    if (clean === lastResolvedPincodeRef.current) {
      return;
    }

    const controller = new AbortController();
    let active = true;
    setPincodeLoading(true);
    setPincodeError(null);

    lookupPincode(clean, controller.signal)
      .then((res) => {
        if (!active) return;
        if (res.valid) {
          lastResolvedPincodeRef.current = clean;
          if (res.city) setCity(res.city);
          if (res.state) setStateVal(res.state);
          setPincodeError(null);
        } else {
          setPincodeError(res.message || 'Pincode not found. Please enter a valid 6-digit pincode.');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setPincodeLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [pincode]);

  const scrollFieldIntoView = useCallback(
    (fieldKey: FocusFieldKey, kbHeight: number) => {
      const layout = fieldLayoutsRef.current[fieldKey];
      const scrollView = scrollViewRef.current;
      const currentScrollViewH = scrollViewHeightRef.current;
      if (!layout || !scrollView || currentScrollViewH <= 0) return;

      const osResized = checkOsResized(kbHeight);
      const restScrollH =
        baseScrollViewHeightRef.current > 0
          ? baseScrollViewHeightRef.current
          : currentScrollViewH;
      const visibleHeight =
        osResized || kbHeight <= 0
          ? currentScrollViewH
          : Math.max(150, restScrollH - kbHeight);

      const currentY = scrollYRef.current;
      const formOffset = formOffsetYRef.current;
      const fieldTop = formOffset + layout.y;
      const checkboxLayout = defaultCheckboxLayoutRef.current;
      const fieldBottom =
        formOffset +
        (fieldKey === 'pincode' && checkboxLayout
          ? Math.max(layout.y + layout.height, checkboxLayout.y + checkboxLayout.height)
          : layout.y + layout.height);
      const topSafeMargin = 14;
      const bottomSafeMargin = 18;

      if (fieldBottom - currentY > visibleHeight - bottomSafeMargin) {
        const targetY = Math.max(0, fieldBottom - (visibleHeight - bottomSafeMargin));
        scrollView.scrollTo({ y: targetY, animated: true });
      } else if (fieldTop - currentY < topSafeMargin) {
        const targetY = Math.max(0, fieldTop - topSafeMargin);
        scrollView.scrollTo({ y: targetY, animated: true });
      }
    },
    [checkOsResized]
  );

  const handleFieldLayout = (fieldKey: FocusFieldKey) => (e: LayoutChangeEvent) => {
    fieldLayoutsRef.current[fieldKey] = {
      y: e.nativeEvent.layout.y,
      height: e.nativeEvent.layout.height,
    };
  };

  const handleRowLayout = (e: LayoutChangeEvent) => {
    const layout = { y: e.nativeEvent.layout.y, height: e.nativeEvent.layout.height };
    fieldLayoutsRef.current.city = layout;
    fieldLayoutsRef.current.stateVal = layout;
  };

  const handleFieldFocus = (fieldKey: FocusFieldKey) => () => {
    focusedFieldRef.current = fieldKey;
    const currentKb = keyboardHeightRef.current;
    if (currentKb > 0) {
      let targetKb = currentKb;
      if (!isNumericField(fieldKey) && lastKbNumericRef.current) {
        targetKb = Math.max(currentKb + 48, lastTextKbHeightRef.current || 0);
        lastKbNumericRef.current = false;
        keyboardHeightRef.current = targetKb;
        setKeyboardHeight(targetKb);
        if (!checkOsResized(targetKb)) {
          animateKeyboardPad(targetKb, () => {
            if (focusedFieldRef.current === fieldKey) {
              scrollFieldIntoView(fieldKey, targetKb);
            }
          });
        }
      }
      requestAnimationFrame(() => {
        scrollFieldIntoView(fieldKey, targetKb);
      });
    }
  };

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const reportedHeight = (e.endCoordinates?.height || 0) / vpScaleRef.current;
      const numericActive = isNumericField(focusedFieldRef.current);
      const androidBottomAllowance =
        Platform.OS === 'android'
          ? Math.max(insetsBottomRef.current, 24) + (numericActive ? 14 : 20)
          : 0;
      const measuredHeight = Math.max(reportedHeight + androidBottomAllowance, 260);
      const nextKbHeight =
        keyboardHeightRef.current > 0
          ? Math.max(keyboardHeightRef.current, measuredHeight)
          : measuredHeight;

      lastKbNumericRef.current = numericActive;
      if (!numericActive) {
        lastTextKbHeightRef.current = Math.max(lastTextKbHeightRef.current, nextKbHeight);
      }

      keyboardHeightRef.current = nextKbHeight;
      setKeyboardHeight(nextKbHeight);

      const padTarget = checkOsResized(nextKbHeight) ? 0 : nextKbHeight;
      animateKeyboardPad(padTarget, () => {
        if (focusedFieldRef.current) {
          scrollFieldIntoView(focusedFieldRef.current, nextKbHeight);
        }
      });

      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        if (focusedFieldRef.current) {
          scrollFieldIntoView(focusedFieldRef.current, nextKbHeight);
        }
      }, 60);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      lastKbNumericRef.current = false;
      keyboardHeightRef.current = 0;
      setKeyboardHeight(0);
      focusedFieldRef.current = null;
      animateKeyboardPad(0, () => {
        const scrollView = scrollViewRef.current;
        const viewportH = scrollViewHeightRef.current;
        const contentH = scrollContentHeightRef.current;
        if (!scrollView || viewportH <= 0) return;
        const maxRestScroll = Math.max(0, contentH - viewportH);
        if (scrollYRef.current > maxRestScroll) {
          scrollView.scrollTo({ y: maxRestScroll, animated: true });
        }
      });
    });

    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      showSub.remove();
      hideSub.remove();
    };
  }, [animateKeyboardPad, checkOsResized, scrollFieldIntoView]);

  useEffect(() => {
    if (existingAddress && hydratedEditRef.current !== existingAddress.id) {
      hydratedEditRef.current = existingAddress.id;
      setTag(normalizeTag(existingAddress.tag));
      setName(existingAddress.name || '');
      setPhone(existingAddress.phone || '');
      setFlatNo(existingAddress.flatNo || existingAddress.houseNo || '');
      setStreet(existingAddress.street || '');
      setCity(existingAddress.city || '');
      setStateVal(existingAddress.state || '');
      setPincode(existingAddress.pincode || '');
      setIsDefault(Boolean(existingAddress.isDefault));
    }
  }, [existingAddress]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    if (!onSaveSuccess && shouldReopenAddresses) {
      setPendingAddressReturn({ reopenAddressesDrawer: true });
    }
    onBack?.();
  }, [onBack, onSaveSuccess, shouldReopenAddresses]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [handleBack]);

  const isFormComplete = useMemo(() => {
    const cleanName = name.trim();
    const phoneDigits = phone.trim().replace(/\D/g, '');
    const cleanFlat = flatNo.trim();
    const cleanStreet = street.trim();
    const cleanCity = city.trim();
    const cleanState = stateVal.trim();
    const cleanPin = pincode.replace(/\D/g, '');

    return (
      cleanName.length > 0 &&
      phoneDigits.length >= 10 &&
      cleanFlat.length > 0 &&
      cleanStreet.length > 0 &&
      cleanCity.length > 0 &&
      cleanState.length > 0 &&
      cleanPin.length === 6 &&
      /^[1-9]\d{5}$/.test(cleanPin)
    );
  }, [name, phone, flatNo, street, city, stateVal, pincode]);

  const handleSave = async () => {
    if (saving || !isFormComplete) return;
    Keyboard.dismiss();

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanFlat = flatNo.trim();
    const cleanStreet = street.trim();
    const cleanCity = city.trim();
    const cleanState = stateVal.trim();
    const cleanPin = pincode.replace(/\D/g, '');

    setSaving(true);
    return await runTryAsync(async () => {
      await saveAddress({
        id: editingAddressId || undefined,
        name: cleanName,
        phone: cleanPhone,
        flatNo: cleanFlat,
        houseNo: cleanFlat,
        street: cleanStreet,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPin,
        tag,
        isDefault,
      });

      if (onSaveSuccess) {
        onSaveSuccess();
      } else {
        setPendingAddressReturn({
          reopenAddressesDrawer: shouldReopenAddresses,
          toastMessage: undefined,
        });

        onBack?.();
      }
    }, async (e: any) => {
      showToast(e?.message || 'Unable to save address. Please try again.');
    }, async () => {
      setSaving(false);
    });
  };

  const topPadding = Math.max(insets.top, Platform.OS === 'android' ? 24 : 18);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      onLayout={(e) => {
        const nextH = e.nativeEvent.layout.height;
        rootHeightRef.current = nextH;
        if (keyboardHeight === 0 || baseRootHeightRef.current === 0) {
          baseRootHeightRef.current = Math.max(baseRootHeightRef.current, nextH);
        }
      }}
    >
      <Animated.View style={[styles.container, { paddingBottom: animatedKbPad }]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <LinearGradient
        colors={['#BAE6FD', '#DBEAFE', '#EFF6FF']}
        locations={[0, 0.4, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Top Header Bar */}
      <Pressable
        style={[styles.topBar, { paddingTop: topPadding }]}
        onPress={dismissKeyboardSmoothly}
        accessible={false}
      >
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleBack}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Back"
        >
          <Svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0f172a"
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          {isEditMode ? 'Edit Delivery Address' : 'Add New Delivery Address'}
        </Text>

        <View style={styles.headerSpacer} />
      </Pressable>

      {/* Validation / Error Toast Banner */}
      {toastMsg && (
        <View
          style={[
            styles.toastBanner,
            { top: topPadding + 58 },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      )}

      {/* Full-Screen Scrollable Address Form */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        scrollEventThrottle={32}
        onTouchStart={(e) => {
          touchStartPosRef.current = {
            x: e.nativeEvent.pageX,
            y: e.nativeEvent.pageY,
          };
        }}
        onTouchEnd={(e) => {
          if (keyboardHeightRef.current <= 0) return;
          const dx = e.nativeEvent.pageX - touchStartPosRef.current.x;
          const dy = e.nativeEvent.pageY - touchStartPosRef.current.y;
          if (scrollYRef.current <= 4 && dy > 42 && Math.abs(dx) < 30) {
            dismissKeyboardSmoothly();
          }
        }}
        onScrollBeginDrag={(e) => {
          dragStartScrollYRef.current = e.nativeEvent.contentOffset.y;
        }}
        onScrollEndDrag={(e) => {
          if (keyboardHeightRef.current <= 0) return;
          const scrolledUpDist =
            dragStartScrollYRef.current - e.nativeEvent.contentOffset.y;
          if (scrolledUpDist > 26) {
            dismissKeyboardSmoothly();
          }
        }}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          scrollYRef.current = e.nativeEvent.contentOffset.y;
        }}
        onLayout={(e) => {
          const nextH = e.nativeEvent.layout.height;
          scrollViewHeightRef.current = nextH;
          if (keyboardHeight === 0 || baseScrollViewHeightRef.current === 0) {
            baseScrollViewHeightRef.current = Math.max(baseScrollViewHeightRef.current, nextH);
          }
        }}
        onContentSizeChange={(_w, h) => {
          if (keyboardHeight === 0) {
            scrollContentHeightRef.current = h;
          }
        }}
      >
        <Pressable
          onPress={dismissKeyboardSmoothly}
          onLayout={(e) => {
            formOffsetYRef.current = e.nativeEvent.layout.y;
          }}
          accessible={false}
          style={{ gap: 16 }}
        >
        <Text style={styles.mandatoryNote}>
          All fields below are mandatory. Enter a valid 6-digit pincode to check delivery availability.
        </Text>

        {/* Save Address As */}
        <View style={styles.fieldGroup}>
          <Text style={styles.inputLabel}>SAVE ADDRESS AS *</Text>
          <View
            style={styles.tagPillsRow}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0) setTagBarWidth(w);
            }}
          >
            {tagBarWidth > 8 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.tagSegmentActivePill,
                  {
                    width: (tagBarWidth - 8) / 3,
                    transform: [
                      {
                        translateX: tagSlideAnim.interpolate({
                          inputRange: [0, 1, 2],
                          outputRange: [
                            0,
                            (tagBarWidth - 8) / 3,
                            ((tagBarWidth - 8) / 3) * 2,
                          ],
                        }),
                      },
                    ],
                  },
                ]}
              />
            )}
            {(['HOME', 'OFFICE', 'OTHER'] as const).map((item) => {
              const active = tag === item;
              const iconColor = active ? '#0F172A' : '#334155';
              const label = item === 'HOME' ? 'Home' : item === 'OFFICE' ? 'Office' : 'Other';
              return (
                <TouchableOpacity
                  key={item}
                  style={styles.tagPill}
                  activeOpacity={0.8}
                  onPress={() => setTag(item)}
                >
                  {renderTagSvg(item, iconColor)}
                  <Text style={[styles.tagPillText, active && styles.tagPillTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Full Name */}
        <View style={styles.fieldGroup} onLayout={handleFieldLayout('name')}>
          <Text style={styles.inputLabel}>FULL NAME *</Text>
          <TextInput
            ref={nameRef}
            style={styles.textInput}
            value={name}
            onChangeText={setName}
            onFocus={handleFieldFocus('name')}
            placeholder="Receiver Name"
            placeholderTextColor="#9ca3af"
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
          />
        </View>

        {/* Mobile Number */}
        <View style={styles.fieldGroup} onLayout={handleFieldLayout('phone')}>
          <Text style={styles.inputLabel}>MOBILE NUMBER *</Text>
          <TextInput
            ref={phoneRef}
            style={styles.textInput}
            value={phone}
            onChangeText={setPhone}
            onFocus={handleFieldFocus('phone')}
            placeholder="+91 98765 43210"
            placeholderTextColor="#9ca3af"
            keyboardType="phone-pad"
            returnKeyType="next"
            onSubmitEditing={() => flatRef.current?.focus()}
          />
        </View>

        {/* Flat / House / Building No. */}
        <View style={styles.fieldGroup} onLayout={handleFieldLayout('flatNo')}>
          <Text style={styles.inputLabel}>FLAT / HOUSE / BUILDING NO. *</Text>
          <TextInput
            ref={flatRef}
            style={styles.textInput}
            value={flatNo}
            onChangeText={setFlatNo}
            onFocus={handleFieldFocus('flatNo')}
            placeholder="e.g. Flat 402, B Wing, Sky Tower"
            placeholderTextColor="#9ca3af"
            returnKeyType="next"
            onSubmitEditing={() => streetRef.current?.focus()}
          />
        </View>

        {/* Street / Area / Locality */}
        <View style={styles.fieldGroup} onLayout={handleFieldLayout('street')}>
          <Text style={styles.inputLabel}>STREET / AREA / LOCALITY *</Text>
          <TextInput
            ref={streetRef}
            style={styles.textInput}
            value={street}
            onChangeText={setStreet}
            onFocus={handleFieldFocus('street')}
            placeholder="e.g. Bandra West, Near St. Andrews"
            placeholderTextColor="#9ca3af"
            returnKeyType="next"
            onSubmitEditing={() => pincodeRef.current?.focus()}
          />
        </View>

        {/* Pincode (above City & State so entering 6 digits auto-fills them) */}
        <View style={styles.fieldGroup} onLayout={handleFieldLayout('pincode')}>
          <Text style={styles.inputLabel}>PINCODE (REQUIRED) *</Text>
          <View style={styles.pincodeInputWrap}>
            <TextInput
              ref={pincodeRef}
              style={[styles.textInput, pincodeLoading && { paddingRight: 42 }]}
              value={pincode}
              onChangeText={(t) => {
                const clean = t.replace(/\D/g, '').slice(0, 6);
                setPincode(clean);
                if (clean.length < 6) {
                  setPincodeError(null);
                  lastResolvedPincodeRef.current = '';
                  setCity('');
                  setStateVal('');
                }
              }}
              onFocus={handleFieldFocus('pincode')}
              placeholder="400050"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              maxLength={6}
              returnKeyType="done"
              onSubmitEditing={() => {
                if (isFormComplete) {
                  handleSave();
                } else {
                  Keyboard.dismiss();
                }
              }}
            />
            {pincodeLoading && (
              <ActivityIndicator
                size="small"
                color="#7c3aed"
                style={styles.pincodeSpinner}
              />
            )}
          </View>
          {pincodeError ? (
            <Text style={styles.pincodeErrorText}>{pincodeError}</Text>
          ) : null}
        </View>

        {/* City & State (2 columns, locked to pincode lookup) */}
        <View style={styles.twoColRow} onLayout={handleRowLayout}>
          <View style={styles.twoColItem}>
            <Text style={styles.inputLabel}>CITY *</Text>
            <View style={[styles.textInput, styles.textInputLocked, { justifyContent: 'center' }]}>
              <Text
                numberOfLines={1}
                style={[styles.lockedValueText, !city && styles.lockedPlaceholderText]}
              >
                {city || 'Auto-filled from pincode'}
              </Text>
            </View>
          </View>
          <View style={styles.twoColItem}>
            <Text style={styles.inputLabel}>STATE *</Text>
            <View style={[styles.textInput, styles.textInputLocked, { justifyContent: 'center' }]}>
              <Text
                numberOfLines={1}
                style={[styles.lockedValueText, !stateVal && styles.lockedPlaceholderText]}
              >
                {stateVal || 'Auto-filled from pincode'}
              </Text>
            </View>
          </View>
        </View>

        {/* Default Address Checkbox */}
        <TouchableOpacity
          onLayout={(e) => {
            defaultCheckboxLayoutRef.current = {
              y: e.nativeEvent.layout.y,
              height: e.nativeEvent.layout.height,
            };
          }}
          style={styles.defaultCheckboxRow}
          activeOpacity={0.8}
          onPress={() => setIsDefault(!isDefault)}
        >
          <View style={[styles.defaultCheckbox, isDefault && styles.defaultCheckboxChecked]}>
            {isDefault && (
              <Svg
                width={12}
                height={12}
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth={3.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <Polyline points="20 6 9 17 4 12" />
              </Svg>
            )}
          </View>
          <Text style={styles.defaultCheckboxText}>Set as Default Delivery Address</Text>
        </TouchableOpacity>
        </Pressable>
      </ScrollView>

      {/* Bottom Sticky Save CTA */}
      <View
        style={[
          styles.footer,
          {
            paddingTop: keyboardHeight > 0 ? 10 : 12,
            paddingBottom: keyboardHeight > 0 ? 10 : Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24),
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.saveBtn,
            !isFormComplete && styles.saveBtnDisabled,
            saving && { opacity: 0.7 },
          ]}
          activeOpacity={isFormComplete ? 0.88 : 1}
          disabled={!isFormComplete || saving}
          onPress={handleSave}
        >
          <Text
            style={[
              styles.saveBtnText,
              !isFormComplete && styles.saveBtnTextDisabled,
            ]}
          >
            {saving
              ? 'Saving...'
              : isEditMode
                ? 'Update Delivery Address'
                : 'Save Delivery Address'}
          </Text>
        </TouchableOpacity>
      </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EFF6FF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: 'transparent',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 38,
  },
  toastBanner: {
    position: 'absolute',
    left: 20,
    right: 20,
    backgroundColor: '#0f172a',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 14,
    zIndex: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 16,
  },
  mandatoryNote: {
    fontSize: 12,
    fontWeight: '400',
    color: '#64748b',
    lineHeight: 17,
  },
  fieldGroup: {
    width: '100%',
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  tagPillsRow: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.10)',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.07)',
  },
  tagSegmentActivePill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },
  tagPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  tagPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  tagPillTextActive: {
    fontWeight: '700',
    color: '#0f172a',
  },
  textInput: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    paddingHorizontal: 15,
    fontSize: 14,
    fontWeight: '400',
    color: '#6b7280',
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', outlineWidth: 0, outlineColor: 'transparent' } as any)
      : {}),
  },
  pincodeInputWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  textInputLocked: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
  },
  lockedValueText: {
    fontSize: 14,
    fontWeight: '400',
    color: '#475569',
  },
  lockedPlaceholderText: {
    color: '#9ca3af',
  },
  pincodeSpinner: {
    position: 'absolute',
    right: 14,
  },
  pincodeErrorText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '500',
    color: '#dc2626',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  twoColItem: {
    flex: 1,
  },
  defaultCheckboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
    paddingBottom: 6,
  },
  defaultCheckbox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#94a3b8',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultCheckboxChecked: {
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
  },
  defaultCheckboxText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: 'rgba(239, 246, 255, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(191, 219, 254, 0.85)',
  },
  saveBtn: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  saveBtnDisabled: {
    backgroundColor: '#e2e8f0',
    shadowOpacity: 0,
    elevation: 0,
  },
  saveBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  saveBtnTextDisabled: {
    color: '#94a3b8',
  },
});

