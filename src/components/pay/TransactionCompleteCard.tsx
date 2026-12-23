import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  Share,
  Pressable,
} from 'react-native';
import { ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Polyline, Line, Circle } from 'react-native-svg';
import { copyToClipboard } from '@/utils/clipboard';
import { useSafeTimeout } from '@/hooks/useSafeTimeout';

import { runTryAsync } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';
export interface TransactionCompleteCardProps {
  amount?: string;
  paymentMethod?: string;
  bank?: string;
  category?: string;
  paymentId?: string;
  partnerTxnId?: string;
  timestamp?: string;
  onRevealRewards?: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

/**
 * Normalizes input bank names into clean official bank titles
 */
export function resolveBankName(input?: string): string {
  if (!input) return 'HDFC Bank';
  const clean = input.replace(/Netbanking/gi, '').trim();
  if (/hdfc/i.test(clean)) return 'HDFC Bank';
  if (/icici/i.test(clean)) return 'ICICI Bank';
  if (/sbi|state bank/i.test(clean)) return 'State Bank of India';
  if (/axis/i.test(clean)) return 'Axis Bank';
  if (/kotak/i.test(clean)) return 'Kotak Mahindra Bank';
  if (/punjab|pnb/i.test(clean)) return 'Punjab National Bank';
  if (/baroda|bob/i.test(clean)) return 'Bank of Baroda';
  if (/idfc/i.test(clean)) return 'IDFC FIRST Bank';
  if (/canara/i.test(clean)) return 'Canara Bank';
  if (/indusind/i.test(clean)) return 'IndusInd Bank';
  if (/union/i.test(clean)) return 'Union Bank of India';
  if (/rbl/i.test(clean)) return 'RBL Bank';
  if (/federal/i.test(clean)) return 'Federal Bank';
  if (/yes bank/i.test(clean)) return 'Yes Bank';
  if (clean.toLowerCase().includes('bank')) return clean;
  const stripped = clean.replace(/credit card|debit card|bill/gi, '').trim();
  if (stripped) return stripped.includes('Bank') ? stripped : `${stripped} Bank`;
  return 'HDFC Bank';
}

const DIGIT_HEIGHT = 44;
const DIGIT_WIDTH = 22;

/**
 * Single Digit Slot Reel
 * Decelerates and stops on target digit with 2-loop spin (exact tranx.html slot-machine motion)
 */
const CasinoDigitReel = React.memo(({
  target,
  index,
  triggerSeq,
}: {
  target: number;
  index: number;
  triggerSeq: number;
}) => {
  const stripY = useState(() => new Animated.Value(0))[0];

  const numbers = useMemo(() => {
    const list: number[] = [];
    for (let loop = 0; loop < 2; loop++) {
      for (let d = 0; d <= 9; d++) list.push(d);
    }
    for (let d = 0; d <= target; d++) list.push(d);
    return list;
  }, [target]);

  const targetIndex = numbers.length - 1;
  const targetOffset = -targetIndex * DIGIT_HEIGHT;

  useEffect(() => {
    stripY.setValue(0);

    const delay = 1300 + index * 120; // Starts at 1.3s with 120ms left-to-right stagger
    const duration = 1250 + index * 120; // Staggered deceleration

    const anim = Animated.timing(stripY, {
      toValue: targetOffset,
      duration,
      delay,
      easing: Easing.bezier(0.12, 0.85, 0.22, 1),
      useNativeDriver: true,
    });

    anim.start();

    return () => {
      anim.stop();
    };
  }, [triggerSeq, targetOffset, index, stripY]);

  return (
    <View style={styles.slotReelContainer}>
      <Animated.View style={{ transform: [{ translateY: stripY }] }}>
        {numbers.map((num, i) => (
          <View key={i} style={styles.slotDigitBox}>
            <Text style={styles.slotDigitText}>{num}</Text>
          </View>
        ))}
      </Animated.View>
    </View>
  );
});

/**
 * Generates an ultra-sharp, high-DPI receipt card image of the upper dark section
 */
function generateReceiptCanvasBlob(data: {
  amount: string;
  paymentId: string;
  bank: string;
  category: string;
  method: string;
  timestamp: string;
}): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      const width = 800;
      const height = 1040;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      // 1. Dark Card Background (#121214) with rounded bottom
      ctx.fillStyle = '#121214';
      drawRoundRect(0, 0, width, height, 54);
      ctx.fill();

      // Subtle ambient top violet glow
      const grad = ctx.createRadialGradient(width / 2, 0, 10, width / 2, 0, 420);
      grad.addColorStop(0, 'rgba(139, 92, 246, 0.12)');
      grad.addColorStop(1, 'rgba(18, 18, 20, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // 2. Inner Summary Card Box (#1a1a1d)
      ctx.fillStyle = '#1a1a1d';
      drawRoundRect(40, 60, width - 80, 460, 40);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3. White Circle with Checkmark
      const cx = width / 2;
      const cy = 150;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy + 2);
      ctx.lineTo(cx - 5, cy + 14);
      ctx.lineTo(cx + 17, cy - 10);
      ctx.stroke();

      // 4. "TRANSACTION COMPLETE" Status
      ctx.font = '700 19px Inter, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.textAlign = 'center';
      ctx.fillText('TRANSACTION COMPLETE', cx, cy + 82);

      // 5. Amount "₹2,845.00"
      ctx.font = '800 66px Inter, -apple-system, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`₹${data.amount}`, cx, cy + 168);

      // 6. Settlement description (Includes Transacting Bank)
      ctx.font = '400 23px Inter, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      const settlementSubtitle = data.method.toLowerCase().includes(data.bank.toLowerCase())
        ? `Settled via ${data.method}`
        : `Settled via ${data.method} • ${data.bank}`;
      ctx.fillText(settlementSubtitle, cx, cy + 224);

      // 7. Key-Value Details Rows (Includes dedicated Bank row)
      const rows = [
        ['Payment ID (Cikka)', data.paymentId],
        ['Bank', data.bank],
        ['Category', data.category],
        ['Payment Method', data.method],
        ['Date & Time', data.timestamp],
      ];

      let rowY = 586;
      ctx.textAlign = 'left';
      for (const [label, val] of rows) {
        ctx.font = '400 22px Inter, -apple-system, sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillText(label, 60, rowY);

        ctx.font = '600 22px Inter, -apple-system, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'right';
        ctx.fillText(val, width - 60, rowY);
        ctx.textAlign = 'left';

        rowY += 60;
      }

      // 8. Divider Line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(60, rowY + 12);
      ctx.lineTo(width - 60, rowY + 12);
      ctx.stroke();

      // 9. Cikka Verified Brand Badge
      ctx.font = '700 18px Inter, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.textAlign = 'center';
      ctx.fillText('CIKKA VERIFIED BBPS TRANSACTION RECEIPT', cx, rowY + 68);

      canvas.toBlob((blob) => {
        resolve(blob);
      }, 'image/png');
    } catch {
      resolve(null);
    }
  });
}

export const TransactionCompleteCard: React.FC<TransactionCompleteCardProps> = ({
  amount = '2,845.00',
  paymentMethod = 'Google Pay',
  bank,
  category = 'Credit Card Bill',
  paymentId = 'CKA029CP1000123',
  partnerTxnId = 'CKK-BBPS-1794822274028',
  timestamp,
  onRevealRewards,
  onNavigate,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.select({ ios: 48, android: 28, default: 28 })
  );
  const topPadding = Platform.select({
    ios: topInset + 14,
    android: topInset + 26,
    default: 56, // Exact 56px matching reference tranx.html on web
  });

  const cleanAmount = (amount || '2,845.00').replace('₹', '').trim() || '2,845.00';

  // Format current timestamp if not supplied
  const displayTimestamp = useMemo(() => {
    if (timestamp) return timestamp;
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `${dateStr}, ${timeStr}`;
  }, [timestamp]);

  // Animation values matching tranx.html
  const [triggerSeq, setTriggerSeq] = useState(0);
  const circleScale = useState(() => new Animated.Value(0))[0];
  const checkOpacity = useState(() => new Animated.Value(0))[0];
  const checkScale = useState(() => new Animated.Value(0.4))[0];
  const lowerDetailsOpacity = useState(() => new Animated.Value(0))[0];
  const lowerDetailsY = useState(() => new Animated.Value(22))[0];

  // Normalized payment method display to prevent duplicate 'UPI UPI'
  const formattedMethod = useMemo(() => {
    if (!paymentMethod) return 'Google Pay UPI';
    return paymentMethod.toLowerCase().includes('upi')
      ? paymentMethod
      : `${paymentMethod} UPI`;
  }, [paymentMethod]);

  // Derive clean transacting bank name
  const displayBank = useMemo(() => {
    if (bank && bank.trim()) return resolveBankName(bank);
    if (category && /hdfc|icici|sbi|axis|kotak|pnb|bob|idfc|canara|union|rbl|federal/i.test(category)) {
      return resolveBankName(category);
    }
    return 'HDFC Bank';
  }, [bank, category]);

  // Dynamic settlement subtitle showing both payment rail and transacting bank
  const settlementSubtitle = useMemo(() => {
    if (!formattedMethod) return `Settled via ${displayBank}`;
    if (formattedMethod.toLowerCase().includes(displayBank.toLowerCase())) {
      return `Settled via ${formattedMethod}`;
    }
    return `Settled via ${formattedMethod} • ${displayBank}`;
  }, [formattedMethod, displayBank]);

  // Feedback states
  const [copiedId, setCopiedId] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [shareToastMsg, setShareToastMsg] = useState<string | null>(null);
  const later = useSafeTimeout();
  const [isHelpDrawerOpen, setIsHelpDrawerOpen] = useState(false);
  const darkCardRef = useRef<View>(null);
  const receiptShotRef = useRef<View>(null);

  // Parse amount characters for slot reels
  const amountTokens = useMemo(() => {
    let digitCount = 0;
    return cleanAmount.split('').map((char) => {
      if (char >= '0' && char <= '9') {
        const digitIdx = digitCount++;
        return { isDigit: true, value: parseInt(char, 10), digitIndex: digitIdx, char };
      }
      return { isDigit: false, value: 0, digitIndex: -1, char };
    });
  }, [cleanAmount]);

  // Master Orchestration Sequence (Matching tranx.html runMasterSequence)
  const runSequence = useCallback(() => {
    // 1. Reset all values
    circleScale.setValue(0);
    checkOpacity.setValue(0);
    checkScale.setValue(0.4);
    lowerDetailsOpacity.setValue(0);
    lowerDetailsY.setValue(22);
    setTriggerSeq((prev) => prev + 1);

    // 2. Circle Pop (at 200ms)
    setTimeout(() => {
      Animated.spring(circleScale, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }).start();
    }, 200);

    // 3. Checkmark Draw/Reveal (at 850ms)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(checkOpacity, {
          toValue: 1,
          duration: 350,
          easing: Easing.bezier(0.2, 0.9, 0.35, 1),
          useNativeDriver: true,
        }),
        Animated.spring(checkScale, {
          toValue: 1,
          friction: 6,
          tension: 120,
          useNativeDriver: true,
        }),
      ]).start();
    }, 850);

    // 4. Staged Entrance for Lower Details & Actions (at 3200ms)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(lowerDetailsOpacity, {
          toValue: 1,
          duration: 750,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
        Animated.timing(lowerDetailsY, {
          toValue: 0,
          duration: 750,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
          useNativeDriver: true,
        }),
      ]).start();
    }, 3200);
  }, [circleScale, checkOpacity, checkScale, lowerDetailsOpacity, lowerDetailsY]);

  useEffect(() => {
    runSequence();
  }, [runSequence]);

  // Copy Payment ID
  const handleCopyPaymentId = async () => {
    await copyToClipboard(paymentId);
    setCopiedId(true);
    later(() => setCopiedId(false), 1400);
  };

  // Share Receipt (Generates High-DPI Upper Dark Card Image, Native Share, or Image Download)
  const handleShare = async () => {
    if (copiedShare) return;
    setCopiedShare(true);

    const receiptSummary = `Cikka Payment Receipt\n\nAmount: ₹${cleanAmount}\nStatus: Transaction Complete\nPayment ID: ${paymentId}\nBank: ${displayBank}\nCategory: ${category}\nPayment Method: ${formattedMethod}\nDate & Time: ${displayTimestamp}\n\nVerified by Cikka`;

    return await runTryAsync(async () => {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        // 1. Generate high-resolution receipt PNG of that upper dark part
        const blob = await generateReceiptCanvasBlob({
          amount: cleanAmount,
          paymentId,
          bank: displayBank,
          category,
          method: formattedMethod,
          timestamp: displayTimestamp,
        });

        let sharedSuccessfully = false;

        if (blob && typeof navigator !== 'undefined') {
          const file = new File([blob], `cikka-receipt-${paymentId}.png`, { type: 'image/png' });
          if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) {
            try {
              await navigator.share({
                title: 'Cikka Payment Receipt',
                text: receiptSummary,
                files: [file],
              });
              sharedSuccessfully = true;
            } catch (err: any) {
              if (err?.name === 'AbortError') {
                later(() => setCopiedShare(false), 1400);
                return;
              }
            }
          } else if (navigator.share) {
            try {
              await navigator.share({
                title: 'Cikka Payment Receipt',
                text: receiptSummary,
              });
              sharedSuccessfully = true;
            } catch (err: any) {
              if (err?.name === 'AbortError') {
                later(() => setCopiedShare(false), 1400);
                return;
              }
            }
          }
        }

        // If not shared via Web Share API or if desktop browser: download the receipt image and copy text
        if (!sharedSuccessfully && blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `cikka-receipt-${paymentId}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 2000);
          await copyToClipboard(receiptSummary);
          setShareToastMsg('✓ Receipt image downloaded & details copied');
          later(() => setShareToastMsg(null), 3000);
        } else if (!sharedSuccessfully) {
          await copyToClipboard(receiptSummary);
          setShareToastMsg('✓ Receipt details copied to clipboard');
          later(() => setShareToastMsg(null), 3000);
        }
      } else {
        // 2. Native iOS & Android: capture dedicated clean receipt card (curved corners, no 'Having an issue?')
        let sharedNativeImage = false;
        const targetRef = receiptShotRef.current ? receiptShotRef : darkCardRef;
        if (targetRef.current) {
          try {
            const { captureRef } = require('react-native-view-shot');
            const Sharing = require('expo-sharing');
            const uri = await captureRef(targetRef, {
              format: 'png',
              quality: 1.0,
            });
            if (await Sharing.isAvailableAsync()) {
              await Sharing.shareAsync(uri, {
                mimeType: 'image/png',
                dialogTitle: `Cikka Receipt - ₹${cleanAmount}`,
                UTI: 'public.png',
              });
              sharedNativeImage = true;
            }
          } catch (e) {
            console.warn('[Receipt] captureRef failed:', e);
          }
        }

        if (!sharedNativeImage) {
          await Share.share({
            title: 'Cikka Payment Receipt',
            message: receiptSummary,
          });
        }
      }
    }, async () => {
      await copyToClipboard(receiptSummary);
    }, async () => {
      later(() => setCopiedShare(false), 2000);
    });
  };

  // Rewards press handler with safe fallback to onNavigate
  const handleRewardsPress = () => {
    if (onRevealRewards) {
      onRevealRewards();
    } else if (onNavigate) {
      onNavigate('rewards');
    }
  };

  return (
    <View style={styles.screenRoot}>
      {/* Toast banner feedback for Receipt Download / Copy */}
      {shareToastMsg && (
        <View style={styles.shareToast} pointerEvents="none">
          <Text style={styles.shareToastText}>{shareToastMsg}</Text>
        </View>
      )}

      {/* ── DEDICATED RECEIPT CARD VIEW (Purpose-built for clean, curved-corner PNG sharing) ── */}
      <View style={styles.offscreenCaptureWrapper} pointerEvents="none">
        <View ref={receiptShotRef} style={styles.sharedReceiptCard} collapsable={false}>
          {/* Inner Transaction Summary Box */}
          <View style={styles.sharedMiddleBox}>
            {/* White Circle with Black Checkmark */}
            <View style={styles.sharedCheckCircle}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Polyline
                  points="4 12 9 17 20 6"
                  stroke="#000000"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>

            {/* Status Label */}
            <Text style={styles.sharedStatusLabel}>TRANSACTION COMPLETE</Text>

            {/* Amount */}
            <View style={styles.sharedAmountContainer}>
              <Text style={styles.sharedAmountCurrency}>₹</Text>
              <Text style={styles.sharedAmountText}>{cleanAmount}</Text>
            </View>

            {/* Settlement Description */}
            <Text style={styles.sharedSettlementText}>
              {settlementSubtitle}
            </Text>
          </View>

          {/* Metadata Rows (No 'Having an issue?' link) */}
          <View style={styles.sharedMetaContainer}>
            <View style={styles.sharedDetailRow}>
              <Text style={styles.detailLabel}>Payment ID (Cikka)</Text>
              <Text style={styles.detailValueText}>{paymentId}</Text>
            </View>

            <View style={styles.sharedDetailRow}>
              <Text style={styles.detailLabel}>Bank</Text>
              <Text style={styles.detailValueText}>{displayBank}</Text>
            </View>

            <View style={styles.sharedDetailRow}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValueText}>{category}</Text>
            </View>

            <View style={styles.sharedDetailRow}>
              <Text style={styles.detailLabel}>Payment Method</Text>
              <Text style={styles.detailValueText}>{formattedMethod}</Text>
            </View>

            <View style={styles.sharedDetailRow}>
              <Text style={styles.detailLabel}>Date & Time</Text>
              <Text style={styles.detailValueText}>{displayTimestamp}</Text>
            </View>
          </View>

          {/* Verified Receipt Branding Badge at bottom */}
          <View style={styles.sharedReceiptFooter}>
            <Text style={styles.sharedFooterText}>CIKKA VERIFIED BBPS TRANSACTION RECEIPT</Text>
          </View>
        </View>
      </View>

      {/* ── TOP DARK CARD CONTAINER (Snug, tight & zero void) ── */}
      <View ref={darkCardRef} style={[styles.topDarkCard, { paddingTop: topPadding }]}>
        {/* Top Header: Share Action */}
        <View style={styles.topHeaderBar}>
          <Pressable
            style={({ pressed }) => [
              styles.shareBtn,
              pressed && styles.shareBtnPressed,
            ]}
            onPress={handleShare}
            {...Platform.select({
              web: {
                onClick: handleShare,
              } as any,
            })}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Share Receipt"
            accessibilityRole="button"
          >
            {copiedShare ? (
              <Text style={styles.shareCopiedCheck}>✓</Text>
            ) : (
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
                <Polyline points="8 8 12 4 16 8" />
                <Line x1="12" y1="4" x2="12" y2="14" />
              </Svg>
            )}
          </Pressable>
        </View>

        {/* ── INNER TRANSACTION SUMMARY CARD (Middle Box: Pure, Symmetric) ── */}
        <View style={styles.middleBox}>
          {/* White Circle with Black Checkmark (Spring pop & vector draw motion) */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={runSequence}
            style={styles.checkCircleTouch}
            accessibilityLabel="Replay transaction animation"
          >
            <Animated.View style={[styles.checkCircle, { transform: [{ scale: circleScale }] }]}>
              <Animated.View style={{ opacity: checkOpacity, transform: [{ scale: checkScale }] }}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                  <Polyline
                    points="4 12 9 17 20 6"
                    stroke="#000000"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Animated.View>
            </Animated.View>
          </TouchableOpacity>

          {/* Status Label */}
          <Text style={styles.statusLabel}>TRANSACTION COMPLETE</Text>

          {/* Transaction Amount (Casino Slot Machine Numbers) */}
          <View style={styles.amountContainer}>
            <Text style={styles.amountCurrency}>₹</Text>
            {amountTokens.map((token, i) =>
              token.isDigit ? (
                <CasinoDigitReel
                  key={`${i}-${token.digitIndex}`}
                  target={token.value}
                  index={token.digitIndex}
                  triggerSeq={triggerSeq}
                />
              ) : (
                <Text key={i} style={styles.amountSeparator}>
                  {token.char}
                </Text>
              )
            )}
          </View>

          {/* Settlement Description */}
          <Text style={styles.settlementText}>
            {settlementSubtitle}
          </Text>
        </View>

        {/* ── LOWER DETAILS WRAPPER (Staged entrance after casino roll) ── */}
        <Animated.View
          style={[
            styles.lowerDetailsWrap,
            {
              opacity: lowerDetailsOpacity,
              transform: [{ translateY: lowerDetailsY }],
            },
          ]}
        >
          {/* Key-Value Metadata Rows */}
          <View style={styles.metaRowsContainer}>
            {/* Row 1: Payment ID (Cikka) */}
            <TouchableOpacity
              style={styles.detailRow}
              activeOpacity={0.7}
              onPress={handleCopyPaymentId}
            >
              <Text style={styles.detailLabel}>Payment ID (Cikka)</Text>
              <View style={styles.detailValueRow}>
                <Text style={styles.detailValueText}>{paymentId}</Text>
                {copiedId && <Text style={styles.copiedCheckText}>✓</Text>}
              </View>
            </TouchableOpacity>

            {/* Row 2: Bank */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Bank</Text>
              <Text style={styles.detailValueText}>{displayBank}</Text>
            </View>

            {/* Row 3: Category */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValueText}>{category}</Text>
            </View>

            {/* Row 4: Payment Method */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Payment Method</Text>
              <Text style={styles.detailValueText}>{formattedMethod}</Text>
            </View>

            {/* Row 5: Date & Time */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date & Time</Text>
              <Text style={styles.detailValueText}>{displayTimestamp}</Text>
            </View>
          </View>

          {/* Having an issue link */}
          <View style={styles.issueRow}>
            <TouchableOpacity
              style={styles.issueBtn}
              activeOpacity={0.75}
              onPress={() => {
                // Setu's own "Report an issue" (Dispute Center), pre-filled with this payment's reference.
                const ref = String(partnerTxnId || '').replace(/\s/g, '');
                onNavigate?.('bill-pay', { redirectTo: 'disputes', title: 'Dispute Center', ...(ref ? { transactionRef: ref } : {}) });
              }}
            >
              <Text style={styles.issueBtnText}>Having an issue?</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>

      {/* ── BOTTOM WHITE CONTAINER ── */}
      <View style={styles.bottomWhiteContainer} pointerEvents="box-none">
        {/* Get Rewards Button */}
        <Pressable
          style={({ pressed }) => [
            styles.getRewardsBtn,
            pressed && styles.getRewardsBtnPressed,
          ]}
          onPress={handleRewardsPress}
          {...Platform.select({
            web: {
              onClick: handleRewardsPress,
            } as any,
          })}
          hitSlop={{ top: 15, bottom: 15, left: 20, right: 20 }}
          accessibilityRole="button"
          accessibilityLabel="Get Rewards"
        >
          <Text style={styles.getRewardsBtnText}>Get Rewards</Text>
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="9 18 15 12 9 6" />
          </Svg>
        </Pressable>
      </View>

      {/* ── SUPPORT / ISSUE DRAWER (Modal Bottom Sheet) ── */}
      {isHelpDrawerOpen && (
        <Modal
          visible={isHelpDrawerOpen}
          transparent
          animationType="none"
          onRequestClose={() => setIsHelpDrawerOpen(false)}
        >
          <Pressable
            style={styles.drawerOverlay}
            onPress={() => setIsHelpDrawerOpen(false)}
          >
            <Pressable style={styles.drawerContent} onPress={(e) => e.stopPropagation()}>
              <View style={styles.drawerHeader}>
                <Text style={styles.drawerTitle}>Need Help?</Text>
                <TouchableOpacity hitSlop={hitSlopFor(28)}
                  style={styles.drawerCloseBtn}
                  activeOpacity={0.7}
                  onPress={() => setIsHelpDrawerOpen(false)}
                >
                  <Text style={styles.drawerCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.drawerOptionsList}>
                <TouchableOpacity
                  style={styles.drawerOptionItem}
                  activeOpacity={0.75}
                  onPress={() => {
                    setIsHelpDrawerOpen(false);
                    onNavigate?.('help-support', { issueType: 'statement_reflection' });
                  }}
                >
                  <Text style={styles.drawerOptionText}>Payment not reflected on card statement</Text>
                  <Text style={styles.drawerChevron}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerOptionItem}
                  activeOpacity={0.75}
                  onPress={() => {
                    setIsHelpDrawerOpen(false);
                    onNavigate?.('help-support', { issueType: 'duplicate_charge' });
                  }}
                >
                  <Text style={styles.drawerOptionText}>Incorrect amount or duplicate charge</Text>
                  <Text style={styles.drawerChevron}>›</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.drawerOptionItem}
                  activeOpacity={0.75}
                  onPress={() => {
                    setIsHelpDrawerOpen(false);
                    onNavigate?.('help-support', { issueType: 'priority_support' });
                  }}
                >
                  <Text style={styles.drawerOptionText}>Contact Cikka 24/7 Priority Support</Text>
                  <Text style={styles.drawerChevron}>›</Text>
                </TouchableOpacity>
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },

  /* ── Dedicated Shared Receipt Card (Clean PNG Export with all 4 curved corners) ── */
  offscreenCaptureWrapper: {
    position: 'absolute',
    left: -2000,
    top: 0,
    zIndex: -999,
  },
  sharedReceiptCard: {
    width: 360,
    backgroundColor: '#121214',
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 22,
    overflow: 'hidden',
  },
  sharedMiddleBox: {
    backgroundColor: '#1a1a1d',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 28,
    paddingVertical: 36,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  sharedCheckCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  sharedStatusLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: 'rgba(255, 255, 255, 0.95)',
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  sharedAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    marginBottom: 8,
  },
  sharedAmountCurrency: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
    lineHeight: 44,
    marginRight: 2,
    letterSpacing: -0.5,
    includeFontPadding: false,
  },
  sharedAmountText: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
    lineHeight: 44,
    letterSpacing: -0.5,
    includeFontPadding: false,
  },
  sharedSettlementText: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },
  sharedMetaContainer: {
    paddingHorizontal: 4,
    gap: 10,
  },
  sharedDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  sharedReceiptFooter: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sharedFooterText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: 'rgba(255, 255, 255, 0.35)',
    textTransform: 'uppercase',
  },

  /* Top Dark Card Container */
  topDarkCard: {
    backgroundColor: '#121214',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    paddingHorizontal: 20,
    paddingBottom: 26,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    zIndex: 10,
    ...Platform.select({
      web: {
        boxShadow: '0 16px 32px -10px rgba(0, 0, 0, 0.18), 0 6px 14px -6px rgba(0, 0, 0, 0.1)',
      } as any,
    }),
  },

  topHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  shareBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: {
        cursor: 'pointer',
        userSelect: 'none',
        transition: 'all 0.15s ease',
      } as any,
    }),
  },
  shareBtnPressed: {
    transform: [{ scale: 0.92 }],
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  shareCopiedCheck: {
    color: '#ddd6fe',
    fontSize: 14,
    fontWeight: '800',
  },

  /* Floating Toast Feedback for Receipt Download / Share */
  shareToast: {
    position: 'absolute',
    top: 24,
    alignSelf: 'center',
    backgroundColor: 'rgba(18, 18, 20, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 99999,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
    ...Platform.select({
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
      } as any,
    }),
  },
  shareToastText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.2,
  },

  /* Middle Box: Pure, Symmetric Transaction Summary */
  middleBox: {
    backgroundColor: '#1a1a1d',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 28,
    paddingVertical: 42,
    paddingHorizontal: 22,
    minHeight: 252,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    ...Platform.select({
      web: {
        boxShadow: 'inset 0 0 0 1px rgba(255, 255, 255, 0.04), 0 8px 24px rgba(0, 0, 0, 0.3)',
      } as any,
    }),
  },

  checkCircleTouch: {
    marginBottom: 16,
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  statusLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: 'rgba(255, 255, 255, 0.95)',
    textTransform: 'uppercase',
    marginBottom: 8,
  },

  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: DIGIT_HEIGHT,
    marginBottom: 10,
  },
  amountCurrency: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
    lineHeight: DIGIT_HEIGHT,
    marginRight: 2,
    letterSpacing: -0.5,
    includeFontPadding: false,
  },
  amountSeparator: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
    lineHeight: DIGIT_HEIGHT,
    marginHorizontal: 1,
    letterSpacing: -0.5,
    includeFontPadding: false,
  },

  /* Casino Digit Reel */
  slotReelContainer: {
    height: DIGIT_HEIGHT,
    width: DIGIT_WIDTH,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  slotDigitBox: {
    height: DIGIT_HEIGHT,
    width: DIGIT_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotDigitText: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '800',
    lineHeight: DIGIT_HEIGHT,
    textAlign: 'center',
    letterSpacing: -0.5,
    includeFontPadding: false,
  },

  settlementText: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.6)',
  },

  /* Lower Details */
  lowerDetailsWrap: {
    width: '100%',
  },
  metaRowsContainer: {
    paddingHorizontal: 4,
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  detailLabel: {
    fontSize: 13,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.55)',
  },
  detailValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailValueText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  copiedCheckText: {
    fontSize: 11,
    color: '#ddd6fe',
    fontWeight: '700',
  },

  /* Having an Issue */
  issueRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  issueBtn: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  issueBtnText: {
    fontSize: 12,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.4)',
  },

  /* Bottom White Container */
  bottomWhiteContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: '#ffffff',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 10,
    paddingHorizontal: 20,
    zIndex: 5,
  },
  getRewardsBtn: {
    width: '88%',
    maxWidth: 340,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#0f0f11',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
    ...Platform.select({
      web: {
        cursor: 'pointer',
        userSelect: 'none',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)',
        transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
      } as any,
    }),
  },
  getRewardsBtnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  getRewardsBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  homeIndicator: {
    width: 134,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#d4d4d8',
    marginBottom: 8,
  },

  /* Drawer / Modal */
  drawerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  drawerContent: {
    backgroundColor: '#141417',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    padding: 24,
    paddingBottom: 36,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  drawerCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerCloseText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '600',
  },
  drawerOptionsList: {
    gap: 8,
  },
  drawerOptionItem: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawerOptionText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#ffffff',
    flex: 1,
  },
  drawerChevron: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.4)',
    marginLeft: 8,
  },
});

export default TransactionCompleteCard;
