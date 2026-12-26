import React, { useEffect, useState } from 'react';
import { useViewportScaleRef } from '@/components/common/PhoneViewportScaler';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path, Polyline, Rect } from 'react-native-svg';
import type { WalletMode } from './WalletHeroBanner';
import type { QuickPillItem } from './WalletQuickPills';

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);

const DashedDivider = () => (
  <Svg height={1} width="100%" style={styles.dashedDivider}>
    <Line
      x1="0"
      y1="0.5"
      x2="100%"
      y2="0.5"
      stroke="#e6e7ec"
      strokeWidth={1}
      strokeDasharray="4,4"
    />
  </Svg>
);

export interface WithdrawReceiptData {
  amountLabel: string;
  subLabel: string;
  reference: string;
  timestamp: string;
  remainingLabel: string;
}

export interface WalletWithdrawSheetProps {
  visible: boolean;
  mode: WalletMode;
  availableBalance: number;
  allowDecimals: boolean;
  amountText: string;
  presets: QuickPillItem[];
  accountLast4?: string;
  busy: boolean;
  errorMsg: string | null;
  receipt: WithdrawReceiptData | null;
  onChangeAmount: (text: string) => void;
  onSelectPreset: (val: number) => void;
  onConfirm: () => void;
  onClose: () => void;
  onOpenHistory: () => void;
}

export const WalletWithdrawSheet = React.memo(function WalletWithdrawSheet({
  visible,
  mode,
  availableBalance,
  allowDecimals,
  amountText,
  presets,
  accountLast4 = '4821',
  busy,
  errorMsg,
  receipt,
  onChangeAmount,
  onSelectPreset,
  onConfirm,
  onClose,
  onOpenHistory,
}: WalletWithdrawSheetProps) {
  const insets = useSafeAreaInsets();
  const [trackWidth, setTrackWidth] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  const slideY = useSharedValue(520);
  const keyboardHeight = useSharedValue(0);
  const vpScaleRef = useViewportScaleRef();
  const backdropOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.4);
  const ringOpacity = useSharedValue(0);
  const tickOffset = useSharedValue(24);

  useEffect(() => {
    if (!visible) {
      keyboardHeight.value = 0;
      return;
    }
    const openEase = Easing.bezier(0.22, 1, 0.36, 1);
    const show = (e: any) => {
      const h = Math.max(0, Math.round((e?.endCoordinates?.height || 0) / vpScaleRef.current));
      keyboardHeight.value = withTiming(h, {
        duration: Platform.OS === 'ios' ? Math.round(e?.duration || 250) : 200,
        easing: openEase,
      });
    };
    const hide = (e: any) => {
      keyboardHeight.value = withTiming(0, {
        duration: Platform.OS === 'ios' ? Math.round(e?.duration || 220) : 180,
        easing: openEase,
      });
    };
    const subs =
      Platform.OS === 'ios'
        ? [Keyboard.addListener('keyboardWillShow', show), Keyboard.addListener('keyboardWillHide', hide)]
        : [Keyboard.addListener('keyboardDidShow', show), Keyboard.addListener('keyboardDidHide', hide)];
    return () => subs.forEach((s) => s.remove());
  }, [visible, keyboardHeight]);

  useEffect(() => {
    if (visible) {
      backdropOpacity.value = withTiming(1, { duration: 240 });
      slideY.value = withTiming(0, { duration: 360, easing: Easing.bezier(0.22, 1, 0.36, 1) });
    } else {
      backdropOpacity.value = withTiming(0, { duration: 200 });
      slideY.value = withTiming(520, { duration: 220 });
      setIsFocused(false);
    }
  }, [visible, backdropOpacity, slideY]);

  useEffect(() => {
    if (receipt) {
      ringScale.value = 0.4;
      ringOpacity.value = 0;
      tickOffset.value = 24;
      ringScale.value = withTiming(1, { duration: 450, easing: Easing.bezier(0.22, 1, 0.36, 1) });
      ringOpacity.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.ease) });
      tickOffset.value = withDelay(250, withTiming(0, { duration: 450, easing: Easing.out(Easing.ease) }));
    }
  }, [receipt, ringScale, ringOpacity, tickOffset]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdropOpacity.value }));
  const modalRootStyle = useAnimatedStyle(() => ({ paddingBottom: keyboardHeight.value }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slideY.value }] }));
  const ringAnimStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));
  const tickAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: tickOffset.value,
  }));

  const isCashback = mode === 'cashback';
  const unit = isCashback ? '₹' : 'CI';
  const parsedVal = Number(amountText.trim());
  const hasVal = amountText.trim().length > 0 && !Number.isNaN(parsedVal) && parsedVal > 0;
  const exceeds = hasVal && parsedVal > availableBalance;
  const isEmptyWallet = availableBalance <= 0;
  const isInvalid = isEmptyWallet || exceeds || !!errorMsg;
  const canSubmit = !busy && !isEmptyWallet && hasVal && !exceeds;

  const formatAmt = (n: number) =>
    isCashback
      ? `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
      : `${Math.floor(n).toLocaleString('en-IN')} CI`;

  const fillRatio =
    availableBalance > 0 && hasVal ? Math.max(0, Math.min(1, parsedVal / availableBalance)) : 0;

  const updateFromRatio = (ratio: number) => {
    if (availableBalance <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const raw = availableBalance * clamped;
    const next = allowDecimals
      ? Math.round(raw * 100) / 100
      : Math.round(raw);
    onChangeAmount(next > 0 ? String(next) : '');
  };

  const panSlider = Gesture.Pan()
    .onUpdate((e) => {
      if (trackWidth <= 0) return;
      runOnJS(updateFromRatio)(e.x / trackWidth);
    });

  const tapSlider = Gesture.Tap()
    .onEnd((e) => {
      if (trackWidth <= 0) return;
      runOnJS(updateFromRatio)(e.x / trackWidth);
    });

  const sliderGesture = Gesture.Race(panSlider, tapSlider);

  let helperText = `Enter any amount up to ${formatAmt(availableBalance)}`;
  if (errorMsg) {
    helperText = errorMsg;
  } else if (isEmptyWallet) {
    helperText = `Your ${isCashback ? 'Cashback' : 'CI Points'} wallet is empty`;
  } else if (exceeds) {
    helperText = `Limit exceeded — max you can withdraw is ${formatAmt(availableBalance)}`;
  } else if (hasVal) {
    const remain = Math.max(0, availableBalance - parsedVal);
    helperText = `Remaining wallet balance after withdrawal: ${formatAmt(remain)}`;
  }

  let ctaLabel = 'Enter amount to withdraw';
  if (isEmptyWallet) ctaLabel = 'No balance available';
  else if (exceeds) ctaLabel = 'Amount exceeds limit';
  else if (hasVal) {
    ctaLabel = isCashback
      ? `Withdraw ${formatAmt(parsedVal)} to Main Account`
      : `Withdraw ${Math.floor(parsedVal).toLocaleString('en-IN')} CI Points`;
  }

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.gestureRoot}>
          <Animated.View style={[styles.modalRoot, modalRootStyle]}>
            <Animated.View style={[styles.backdrop, backdropStyle]} />
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => {
                Keyboard.dismiss();
                if (!busy) onClose();
              }}
            />

            <Animated.View
              style={[
                styles.sheet,
                sheetStyle,
                { paddingBottom: Math.max(26, insets.bottom + 14) },
              ]}
            >
              <View style={styles.handle} />
              <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >

                {receipt ? (
                  /* ── Receipt View ── */
                  <View style={styles.successWrap}>
                    <Animated.View style={[styles.successRing, ringAnimStyle]}>
                      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
                        <AnimatedPolyline
                          points="20 6 9 17 4 12"
                          stroke="#ffffff"
                          strokeWidth={2.6}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeDasharray={24}
                          animatedProps={tickAnimatedProps}
                        />
                      </Svg>
                    </Animated.View>
                    <Text style={styles.successKicker}>Withdrawal successful</Text>
                    <Text style={styles.successTitle}>{receipt.amountLabel}</Text>
                    <Text style={styles.successSub}>{receipt.subLabel}</Text>

                    <View style={styles.receiptBox}>
                      <View style={styles.rcRow}>
                        <Text style={styles.rcLabel}>To</Text>
                        <Text style={styles.rcValue}>Main Account •••• {accountLast4}</Text>
                      </View>
                      <DashedDivider />
                      <View style={styles.rcRow}>
                        <Text style={styles.rcLabel}>Reference</Text>
                        <Text style={styles.rcValue}>{receipt.reference}</Text>
                      </View>
                      <DashedDivider />
                      <View style={styles.rcRow}>
                        <Text style={styles.rcLabel}>Date &amp; time</Text>
                        <Text style={styles.rcValue}>{receipt.timestamp}</Text>
                      </View>
                      <DashedDivider />
                      <View style={styles.rcRow}>
                        <Text style={styles.rcLabel}>Wallet balance</Text>
                        <Text style={styles.rcValue}>{receipt.remainingLabel}</Text>
                      </View>
                    </View>

                    <View style={styles.successActions}>
                      <Pressable
                        onPress={() => {
                          onClose();
                          onOpenHistory();
                        }}
                        style={({ pressed }) => [styles.ghostBtn, pressed && styles.pressedFade]}
                      >
                        <Text style={styles.ghostBtnText}>History</Text>
                      </Pressable>
                      <Pressable
                        onPress={onClose}
                        style={({ pressed }) => [styles.confirmBtn, styles.doneBtn, pressed && styles.pressedFade]}
                      >
                        <Text style={styles.confirmBtnText}>Done</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  /* ── Form View ── */
                  <View>
                    <View style={styles.sheetHeader}>
                      <Text style={styles.sheetTitle}>
                        {isCashback ? 'Withdraw Cashback' : 'Withdraw CI Points'}
                      </Text>
                      <Pressable
                        onPress={busy ? undefined : onClose}
                        hitSlop={10}
                        style={styles.closeBtn}
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                      >
                        <Text style={styles.closeText}>×</Text>
                      </Pressable>
                    </View>

                    <Text style={styles.limitText}>
                      Available balance{' '}
                      <Text style={styles.limitBold}>{formatAmt(availableBalance)}</Text>
                    </Text>

                    <View
                      style={[
                        styles.inputBox,
                        (isFocused || hasVal) && !isInvalid && styles.inputBoxFocused,
                        isInvalid && styles.inputBoxError,
                      ]}
                    >
                      <Text style={styles.inputUnit}>{unit}</Text>
                      <TextInput
                        value={amountText}
                        onChangeText={onChangeAmount}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        keyboardType={allowDecimals ? 'decimal-pad' : 'number-pad'}
                        placeholder="0"
                        placeholderTextColor="#c2c6d4"
                        style={styles.amountInput}
                        editable={!busy}
                      />
                      <Pressable
                        onPress={() => onSelectPreset(availableBalance)}
                        disabled={availableBalance <= 0 || busy}
                        style={({ pressed }) => [styles.maxBtn, pressed && styles.pressedFade]}
                      >
                        <Text style={styles.maxBtnText}>MAX</Text>
                      </Pressable>
                    </View>

                    <Text style={[styles.helperText, isInvalid && styles.helperError]}>
                      {helperText}
                    </Text>

                    {/* Graphite Range Slider */}
                    <GestureDetector gesture={sliderGesture}>
                      <View
                        style={styles.sliderTouchArea}
                        onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
                      >
                        <View style={styles.sliderTrack}>
                          <View style={[styles.sliderFill, { width: `${fillRatio * 100}%` }]} />
                        </View>
                        <View
                          style={[
                            styles.sliderThumb,
                            { left: Math.max(0, Math.min(Math.max(0, trackWidth - 22), fillRatio * trackWidth - 11)) },
                          ]}
                        />
                      </View>
                    </GestureDetector>

                    {/* 4 Preset Chips */}
                    <View style={styles.presetsRow}>
                      {presets.map((p, idx) => {
                        const selected = hasVal && Math.abs(parsedVal - p.value) < (allowDecimals ? 0.01 : 1) && p.value > 0;
                        return (
                          <Pressable
                            key={`${idx}-${p.label}`}
                            disabled={p.disabled || busy}
                            onPress={() => onSelectPreset(p.value)}
                            style={[
                              styles.chip,
                              selected && styles.chipSelected,
                              (p.disabled || busy) && styles.chipDisabled,
                            ]}
                          >
                            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                              {p.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {/* Destination Account Card */}
                    <View style={styles.destBox}>
                      <View style={styles.destLeft}>
                        <View style={styles.destIcon}>
                          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                            <Path
                              d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"
                              stroke="#ffffff"
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </Svg>
                        </View>
                        <View>
                          <Text style={styles.destTitle}>Main Account •••• {accountLast4}</Text>
                          <Text style={styles.destSub}>Direct transfer from Rewards Wallet</Text>
                        </View>
                      </View>
                      <View style={styles.destPill}>
                        <View style={styles.destDot} />
                        <Text style={styles.destPillText}>Instant</Text>
                      </View>
                    </View>

                    <Pressable
                      disabled={!canSubmit}
                      onPress={onConfirm}
                      style={({ pressed }) => [
                        styles.confirmBtn,
                        !canSubmit && styles.confirmBtnDisabled,
                        pressed && canSubmit && styles.pressedFade,
                      ]}
                    >
                      {busy ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.confirmBtnText}>{ctaLabel}</Text>
                      )}
                    </Pressable>

                    <View style={styles.footRow}>
                      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none">
                        <Rect x="4" y="11" width="16" height="10" rx="2" stroke="#9a9ba6" strokeWidth={2.2} />
                        <Path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="#9a9ba6" strokeWidth={2.2} strokeLinecap="round" />
                      </Svg>
                      <Text style={styles.footText}>Secure withdrawal to your linked account</Text>
                    </View>
                  </View>
                )}
              </ScrollView>
            </Animated.View>
      </Animated.View>
    </GestureHandlerRootView>
    </Modal >
  );
});

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 12, 24, 0.52)',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: '92%',
    paddingTop: 12,
    paddingHorizontal: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 20,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: '#d8dbe4',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  sheetTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    fontWeight: '700',
    color: '#16161d',
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f1f1f4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 20,
    color: '#16161d',
    lineHeight: 22,
    includeFontPadding: false,
  },
  limitText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    color: '#80818d',
    marginBottom: 20,
  },
  limitBold: {
    fontFamily: 'Inter_600SemiBold',
    color: '#16161d',
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e6e7ec',
    paddingTop: 4,
    paddingHorizontal: 2,
    paddingBottom: 14,
    marginBottom: 10,
  },
  inputBoxFocused: {
    borderBottomColor: '#16161d',
  },
  inputBoxError: {
    borderBottomColor: '#dc2626',
  },
  inputUnit: {
    fontFamily: 'Inter_500Medium',
    fontSize: 26,
    fontWeight: '500',
    color: '#9a9ba6',
  },
  amountInput: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: -1.6,
    color: '#16161d',
    padding: 0,
    fontVariant: ['tabular-nums'],
  },
  maxBtn: {
    backgroundColor: '#f1f1f4',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  maxBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    fontWeight: '600',
    color: '#16161d',
  },
  helperText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: '#80818d',
    marginBottom: 16,
    minHeight: 16,
  },
  helperError: {
    fontFamily: 'Inter_600SemiBold',
    color: '#dc2626',
    fontWeight: '600',
  },
  sliderTouchArea: {
    height: 28,
    justifyContent: 'center',
    marginBottom: 18,
    position: 'relative',
  },
  sliderTrack: {
    height: 4,
    borderRadius: 99,
    backgroundColor: '#e6e7ec',
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: '#16161d',
  },
  sliderThumb: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e3e8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 3,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 16,
  },
  chip: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ececf0',
    borderRadius: 12,
    paddingVertical: 9,
    alignItems: 'center',
  },
  chipSelected: {
    backgroundColor: '#16161d',
    borderColor: '#16161d',
  },
  chipDisabled: {
    opacity: 0.4,
  },
  chipText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    fontWeight: '600',
    color: '#16161d',
    fontVariant: ['tabular-nums'],
  },
  chipTextSelected: {
    color: '#ffffff',
  },
  destBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#ececf0',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  destLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  destIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: '#16161d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    fontWeight: '600',
    color: '#16161d',
  },
  destSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: '#80818d',
    marginTop: 1,
  },
  destPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f1f1f4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  destDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16a34a',
  },
  destPillText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    fontWeight: '600',
    color: '#16161d',
  },
  confirmBtn: {
    backgroundColor: '#16161d',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 5,
  },
  confirmBtnDisabled: {
    opacity: 0.32,
    shadowOpacity: 0,
    elevation: 0,
  },
  confirmBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    fontWeight: '600',
    color: '#ffffff',
  },
  footRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  footText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11.5,
    color: '#9a9ba6',
  },
  successWrap: {
    alignItems: 'center',
    paddingTop: 14,
  },
  successRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#16161d',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  successKicker: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12.5,
    fontWeight: '500',
    color: '#80818d',
    marginBottom: 6,
  },
  successTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
    color: '#16161d',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  successSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#80818d',
    marginBottom: 18,
  },
  receiptBox: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#ececf0',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 2,
    marginBottom: 16,
  },
  rcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 11,
  },
  dashedDivider: {
    width: '100%',
    height: 1,
  },
  rcLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12.5,
    color: '#80818d',
  },
  rcValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12.5,
    fontWeight: '600',
    color: '#16161d',
    fontVariant: ['tabular-nums'],
  },
  successActions: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  ghostBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e3e8',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    fontWeight: '600',
    color: '#16161d',
  },
  doneBtn: {
    flex: 1.4,
  },
  pressedFade: {
    opacity: 0.78,
  },
});

