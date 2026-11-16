import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import BrandVoucherShareModal from '@/components/rewards/BrandVoucherShareModal';
import { copyToClipboard } from '@/utils/clipboard';
import { buildCouponBrandUrl } from '@/utils/shareLinks';

export interface CouponDetailScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function CouponDetailScreen({ onNavigate, onBack, data }: CouponDetailScreenProps) {
  const insets = useSafeAreaInsets();
  const [copiedKey, setCopiedKey] = useState<'code' | 'pin' | 'link' | null>(null);
  const [shareVisible, setShareVisible] = useState(false);

  const voucher = useMemo(() => {
    if (data?.voucher && typeof data.voucher === 'object') return data.voucher;
    if (data?.cardNumber || data?.code) {
      return {
        id: data?.voucherId || data?.id,
        cardNumber: data?.cardNumber || data?.code,
        cardPin: data?.cardPin || data?.pin,
        amount: data?.amount ? Number(data.amount) : undefined,
      };
    }
    return null;
  }, [data]);

  const brandId = String(
    data?.brandId ||
      data?.brand?.id ||
      voucher?.brandId ||
      data?.id ||
      'gift-card'
  );
  const brandName = String(
    data?.brandTitle ||
      data?.brand?.title ||
      data?.brand?.brandName ||
      data?.title ||
      'Brand Gift Card'
  );
  const voucherCode = String(voucher?.cardNumber || '');
  const voucherPin = String(voucher?.cardPin || '');
  const shareUrl = buildCouponBrandUrl(brandId);

  const handleCopy = async (value: string, key: 'code' | 'pin' | 'link') => {
    if (!value) return;
    await copyToClipboard(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#06060A', '#0D0B14', '#06060A']} style={StyleSheet.absoluteFill} />

      <View style={[styles.header, { paddingTop: insets.top > 0 ? insets.top + 8 : (Platform.OS === 'android' ? 44 : 52) }]}>
        {onBack ? (
          <TouchableOpacity onPress={onBack} style={styles.headerBtn} activeOpacity={0.8}>
            <CikkaIcon name="ArrowLeft" color="#FFFFFF" size={18} />
          </TouchableOpacity>
        ) : (
          <View style={styles.headerBtnSpacer} />
        )}
        <Text style={styles.headerTitle}>Gift Card Pass</Text>
        <TouchableOpacity
          onPress={() => setShareVisible(true)}
          style={styles.headerBtn}
          activeOpacity={0.8}
          accessibilityLabel="Share gift card"
        >
          <CikkaIcon name="Share2" color="#FFFFFF" size={17} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollBody,
          { paddingBottom: Math.max(insets.bottom + 24, Platform.OS === 'android' ? 44 : 32) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.passCard}>
          <Text style={styles.passEyebrow}>CIKKA REWARD STORE</Text>
          <Text style={styles.passBrand}>{brandName}</Text>
          {voucher?.amount ? (
            <Text style={styles.passAmount}>₹{Number(voucher.amount).toLocaleString('en-IN')}</Text>
          ) : null}
          <View style={styles.validityPill}>
            <CikkaIcon name="ShieldCheck" color="#A78BFA" size={14} />
            <Text style={styles.validityText}>Never Expires · Valid Forever</Text>
          </View>
        </View>

        {voucherCode ? (
          <View style={styles.credentialsCard}>
            <View style={styles.credRow}>
              <View style={styles.credMeta}>
                <Text style={styles.credLabel}>COUPON CODE</Text>
                <Text style={styles.credValue} selectable>{voucherCode}</Text>
              </View>
              <TouchableOpacity
                style={styles.copyChip}
                activeOpacity={0.8}
                onPress={() => handleCopy(voucherCode, 'code')}
              >
                <Text style={styles.copyChipText}>{copiedKey === 'code' ? 'Copied' : 'Copy'}</Text>
              </TouchableOpacity>
            </View>

            {voucherPin ? (
              <View style={[styles.credRow, styles.credRowBorder]}>
                <View style={styles.credMeta}>
                  <Text style={styles.credLabel}>VOUCHER PIN</Text>
                  <Text style={styles.credValue} selectable>{voucherPin}</Text>
                </View>
                <TouchableOpacity
                  style={styles.copyChip}
                  activeOpacity={0.8}
                  onPress={() => handleCopy(voucherPin, 'pin')}
                >
                  <Text style={styles.copyChipText}>{copiedKey === 'pin' ? 'Copied' : 'Copy'}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.credentialsCard}>
            <Text style={styles.credLabel}>DIRECT GIFT CARD LINK</Text>
            <Text style={styles.linkValue} numberOfLines={1}>{shareUrl}</Text>
            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.85}
              onPress={() => handleCopy(shareUrl, 'link')}
            >
              <CikkaIcon name="Copy" color="#FFFFFF" size={15} />
              <Text style={styles.secondaryBtnText}>
                {copiedKey === 'link' ? 'Copied Link' : 'Copy Share Link'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={styles.primaryBtn}
          activeOpacity={0.88}
          onPress={() => onNavigate?.('rewards', { tab: 'coupons', brandId })}
        >
          <Text style={styles.primaryBtnText}>
            {voucherCode ? 'Redeem Another Coupon' : 'Open in Reward Store'}
          </Text>
          <CikkaIcon name="ArrowRight" color="#09090B" size={16} />
        </TouchableOpacity>
      </ScrollView>

      <BrandVoucherShareModal
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        brand={{
          id: brandId,
          title: brandName,
          ...(data?.brand && typeof data.brand === 'object' ? data.brand : {}),
        }}
        voucher={voucher || undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#06060A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtnSpacer: {
    width: 40,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  scrollBody: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  passCard: {
    padding: 24,
    borderRadius: 24,
    backgroundColor: '#12101A',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'flex-start',
  },
  passEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  passBrand: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  passAmount: {
    fontSize: 22,
    fontWeight: '700',
    color: '#D8B4FE',
    marginTop: 6,
  },
  validityPill: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(167, 139, 250, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.25)',
  },
  validityText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E9D5FF',
  },
  credentialsCard: {
    padding: 20,
    borderRadius: 22,
    backgroundColor: '#100E17',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  credRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  credRowBorder: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
  },
  credMeta: {
    flex: 1,
  },
  credLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  credValue: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  linkValue: {
    fontSize: 13.5,
    color: 'rgba(255, 255, 255, 0.85)',
    marginBottom: 14,
  },
  copyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  copyChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  primaryBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#09090B',
  },
});
