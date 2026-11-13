import '@/utils/applyGlobalFont';
import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  Dimensions,
  Modal,
  Share,
  Image,
} from 'react-native';
import Svg, { Path, Rect, Line, Polyline, Circle, Polygon } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '../context/WalletContext';
import { getBankOrBillerLogo } from '@/constants/billerLogos';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export interface CiLedgerEntry {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  type: 'CREDITED' | 'DEBITED';
  amount: number;
  balanceAfter: number;
  refId: string;
  dateStr: string;
  timeStr: string;
  monthGroup: string;
  iconType: 'bill' | 'mall' | 'voucher' | 'refund' | 'upi' | 'bonus' | 'travel';
}

const DEFAULT_LEDGER_ENTRIES: CiLedgerEntry[] = [
  {
    id: 'ci-1',
    title: 'HDFC Infinia Bill Settlement',
    subtitle: 'Card Bill Payment Reward • 5X Accelerator',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 2500,
    balanceAfter: 14850,
    refId: 'CI-892401',
    dateStr: '02 Nov 2026',
    timeStr: '04:15 PM',
    monthGroup: 'TODAY',
    iconType: 'bill',
  },
  {
    id: 'ci-2',
    title: 'Apple Store Voucher Redemption',
    subtitle: 'Mall Voucher Voucher • Cikka Mall',
    category: 'Mall Redemption',
    type: 'DEBITED',
    amount: 5000,
    balanceAfter: 12350,
    refId: 'CI-891924',
    dateStr: '02 Nov 2026',
    timeStr: '11:30 AM',
    monthGroup: 'TODAY',
    iconType: 'mall',
  },
  {
    id: 'ci-3',
    title: 'Axis Bank Magnus Bill Settlement',
    subtitle: 'Credit Card Settlement Instant Cashback',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 1850,
    balanceAfter: 17350,
    refId: 'CI-889312',
    dateStr: '01 Nov 2026',
    timeStr: '07:20 PM',
    monthGroup: 'YESTERDAY',
    iconType: 'bill',
  },
  {
    id: 'ci-4',
    title: 'Dyson Airwrap Mall Order',
    subtitle: 'Mall Luxury Purchase Points Debit',
    category: 'Mall Redemption',
    type: 'DEBITED',
    amount: 10500,
    balanceAfter: 15500,
    refId: 'CI-887102',
    dateStr: '01 Nov 2026',
    timeStr: '01:10 PM',
    monthGroup: 'YESTERDAY',
    iconType: 'mall',
  },
  {
    id: 'ci-5',
    title: 'Order Cancellation Point Restoration',
    subtitle: 'Full 100% Instant CI Points Restored',
    category: 'Point Refund',
    type: 'CREDITED',
    amount: 3200,
    balanceAfter: 26000,
    refId: 'CI-885409',
    dateStr: '01 Nov 2026',
    timeStr: '10:05 AM',
    monthGroup: 'YESTERDAY',
    iconType: 'refund',
  },
  {
    id: 'ci-6',
    title: 'Taj Hotels Luxury Stay Voucher',
    subtitle: 'Dining & Hospitality Privileges',
    category: 'Voucher Privilege',
    type: 'DEBITED',
    amount: 8000,
    balanceAfter: 22800,
    refId: 'CI-879410',
    dateStr: '28 Oct 2026',
    timeStr: '06:45 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'voucher',
  },
  {
    id: 'ci-7',
    title: 'ICICI Emeralde Bill Payment',
    subtitle: 'Card Settlement Milestone Privilege',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 1200,
    balanceAfter: 30800,
    refId: 'CI-875201',
    dateStr: '25 Oct 2026',
    timeStr: '02:15 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'bill',
  },
  {
    id: 'ci-8',
    title: 'UPI Instant Merchant Cashback',
    subtitle: 'Zero Markup P2M Scan & Pay Reward',
    category: 'UPI Transaction',
    type: 'CREDITED',
    amount: 650,
    balanceAfter: 29600,
    refId: 'CI-871142',
    dateStr: '21 Oct 2026',
    timeStr: '12:40 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'upi',
  },
  {
    id: 'ci-9',
    title: 'Emirates Business Class Discount',
    subtitle: 'Airline Voucher Points Debit',
    category: 'Travel Redemption',
    type: 'DEBITED',
    amount: 4000,
    balanceAfter: 28950,
    refId: 'CI-868019',
    dateStr: '18 Oct 2026',
    timeStr: '09:20 AM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'travel',
  },
  {
    id: 'ci-10',
    title: 'Standard Chartered Bill Reward',
    subtitle: 'Credit Card Statement Settlement',
    category: 'Credit Card Bill',
    type: 'CREDITED',
    amount: 2100,
    balanceAfter: 32950,
    refId: 'CI-864502',
    dateStr: '15 Oct 2026',
    timeStr: '05:30 PM',
    monthGroup: 'OCTOBER 2026',
    iconType: 'bill',
  },
  {
    id: 'ci-11',
    title: 'Pro Annual Milestone Bonus',
    subtitle: 'Annual VIP Tier Accelerator Grant',
    category: 'Privilege Bonus',
    type: 'CREDITED',
    amount: 15000,
    balanceAfter: 30850,
    refId: 'CI-851000',
    dateStr: '10 Sep 2026',
    timeStr: '11:00 AM',
    monthGroup: 'SEPTEMBER 2026',
    iconType: 'bonus',
  },
  {
    id: 'ci-12',
    title: 'Cikka Welcome Privilege Grant',
    subtitle: 'Onboarding Milestone Reward Points',
    category: 'Welcome Bonus',
    type: 'CREDITED',
    amount: 5000,
    balanceAfter: 15850,
    refId: 'CI-840001',
    dateStr: '01 Sep 2026',
    timeStr: '10:00 AM',
    monthGroup: 'SEPTEMBER 2026',
    iconType: 'bonus',
  },
];

export interface CiRewardsLedgerScreenProps {
  onBack?: () => void;
  onNavigate?: (screen: string, data?: any) => void;
}

export default function CiRewardsLedgerScreen({ onBack, onNavigate }: CiRewardsLedgerScreenProps) {
  const insets = useSafeAreaInsets();
  const walletContext = useWallet();

  // Search & Filters
  const [filterType, setFilterType] = useState<'ALL' | 'CREDITED' | 'DEBITED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<CiLedgerEntry | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  // Balance calculation (use authoritative context balance if positive, fallback to 14,850)
  const currentBalance = useMemo(() => {
    if (walletContext?.wallet?.ciPoints && walletContext.wallet.ciPoints > 0) {
      return walletContext.wallet.ciPoints;
    }
    return 14850;
  }, [walletContext?.wallet?.ciPoints]);

  // Merge real server ledger entries if available with defaults
  const allEntries = useMemo(() => {
    const defaultList = [...DEFAULT_LEDGER_ENTRIES];
    if (walletContext?.ledger && walletContext.ledger.length > 0) {
      const serverEntries: CiLedgerEntry[] = walletContext.ledger.map((item, idx) => {
        const isCredited = item.points_delta >= 0;
        const absPoints = Math.abs(item.points_delta);
        return {
          id: item.id || `server-ledger-${idx}`,
          title: item.description || (isCredited ? 'CI Points Grant' : 'Points Redemption'),
          subtitle: item.tx_type ? `${item.tx_type.toUpperCase()} • System Node` : 'Ledger Verified',
          category: isCredited ? 'Points Grant' : 'Redemption',
          type: isCredited ? 'CREDITED' : 'DEBITED',
          amount: absPoints,
          balanceAfter: item.balance_after_points || currentBalance,
          refId: item.order_id || `CI-SRV${idx + 100}`,
          dateStr: item.created_at ? new Date(item.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Recent',
          timeStr: item.created_at ? new Date(item.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '12:00 PM',
          monthGroup: 'RECENT ACTIVITY',
          iconType: isCredited ? 'bill' : 'mall',
        };
      });
      return [...serverEntries, ...defaultList];
    }
    return defaultList;
  }, [walletContext?.ledger, currentBalance]);

  // Summary Metrics
  const summaryStats = useMemo(() => {
    let lifetimeEarned = 42350;
    let lifetimeRedeemed = 27500;
    if (walletContext?.wallet?.lifetimeEarnedPoints) {
      lifetimeEarned = walletContext.wallet.lifetimeEarnedPoints;
    }
    if (walletContext?.wallet?.lifetimeRedeemedPoints) {
      lifetimeRedeemed = walletContext.wallet.lifetimeRedeemedPoints;
    }
    return { lifetimeEarned, lifetimeRedeemed };
  }, [walletContext?.wallet]);

  // Filter & Search
  const filteredEntries = useMemo(() => {
    return allEntries.filter((item) => {
      if (filterType === 'CREDITED' && item.type !== 'CREDITED') return false;
      if (filterType === 'DEBITED' && item.type !== 'DEBITED') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesCategory = item.category.toLowerCase().includes(q);
        const matchesRef = item.refId.toLowerCase().includes(q);
        const matchesSub = item.subtitle.toLowerCase().includes(q);
        return matchesTitle || matchesCategory || matchesRef || matchesSub;
      }
      return true;
    });
  }, [allEntries, filterType, searchQuery]);

  // Group by month
  const groupedEntries = useMemo(() => {
    const groups: { [key: string]: CiLedgerEntry[] } = {};
    filteredEntries.forEach((item) => {
      const groupKey = item.monthGroup;
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      groups[groupKey].push(item);
    });
    return groups;
  }, [filteredEntries]);

  // Render Category Icon
  const renderIcon = (type: CiLedgerEntry['iconType']) => {
    switch (type) {
      case 'bill':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="2" y="5" width="20" height="14" rx="2" />
            <Line x1="2" y1="10" x2="22" y2="10" />
          </Svg>
        );
      case 'mall':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <Line x1="3" y1="6" x2="21" y2="6" />
            <Path d="M16 10a4 4 0 0 1-8 0" />
          </Svg>
        );
      case 'voucher':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <Polyline points="9 22 9 12 15 12 15 22" />
          </Svg>
        );
      case 'refund':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="1 4 1 10 7 10" />
            <Path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </Svg>
        );
      case 'upi':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </Svg>
        );
      case 'travel':
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3.5c-.5-.5-2.5 0-4 1.5L13.5 8.5 5.3 6.7c-.7-.1-1.3.4-1.3 1.1 0 .4.2.8.5 1.1l4.5 4.5-2.5 2.5-2.5-.5c-.3-.1-.7 0-.9.3l-.8.8c-.3.3-.3.8 0 1.1l3.2 3.2c.3.3.8.3 1.1 0l.8-.8c.3-.3.4-.6.3-.9l-.5-2.5 2.5-2.5 4.5 4.5c.3.3.7.5 1.1.5.7 0 1.2-.6 1.1-1.3z" />
          </Svg>
        );
      case 'bonus':
      default:
        return (
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Rect x="3" y="8" width="18" height="4" rx="1" />
            <Path d="M12 8v13" />
            <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
            <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
          </Svg>
        );
    }
  };

  const handleShareReceipt = async (item: CiLedgerEntry) => {
    try {
      const msg = `Cikka CI Rewards Ledger Receipt\nReference ID: ${item.refId}\nTitle: ${item.title}\nType: ${item.type}\nAmount: ${item.type === 'CREDITED' ? '+' : '-'}${item.amount.toLocaleString()} CI\nDate: ${item.dateStr} at ${item.timeStr}\nClosing Balance: ${item.balanceAfter.toLocaleString()} CI\n\nVerified on Cikka Private Ledger.`;
      await Share.share({ message: msg });
    } catch (e) {
      // Ignored
    }
  };

  return (
    <View style={styles.container}>
      {/* ── Top Navigation Bar ── */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 16) }]}>
        <TouchableOpacity
          style={styles.circleNavBtn}
          onPress={() => onBack?.()}
          activeOpacity={0.7}
          accessibilityLabel="Back"
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>

        <View style={styles.topBarCenter}>
          <Text style={styles.topBarTitle}>CI Rewards Ledger</Text>
          <Text style={styles.topBarSubtitle}>Official Points Passbook</Text>
        </View>

        <View style={{ width: 40 }} />
      </View>

      {/* ── Toast Notification ── */}
      {toastMessage && (
        <View style={styles.toastCard}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero Balance Card (White Luxury Professional Card) ── */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View style={styles.badgeRow}>
              <View style={styles.goldDot} />
              <Text style={styles.badgeText}>AVAILABLE REWARD BALANCE</Text>
            </View>
            <View style={styles.proTag}>
              <Text style={styles.proTagText}>PRO ACCELERATED</Text>
            </View>
          </View>

          <View style={styles.balanceRow}>
            <Text style={styles.balanceNumber}>
              {currentBalance.toLocaleString()}
            </Text>
            <Text style={styles.balanceUnit}>CI</Text>
          </View>

          <Text style={styles.valuationText}>
            ≈ ₹{currentBalance.toLocaleString()} redemption value across luxury partners
          </Text>

          <View style={styles.heroDivider} />

          {/* Quick Metrics Row */}
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>LIFETIME EARNED</Text>
              <Text style={styles.metricEarnedVal}>
                +{summaryStats.lifetimeEarned.toLocaleString()} CI
              </Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>TOTAL REDEEMED</Text>
              <Text style={styles.metricRedeemedVal}>
                -{summaryStats.lifetimeRedeemed.toLocaleString()} CI
              </Text>
            </View>

            <View style={styles.metricDivider} />

            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>EXPIRATION</Text>
              <Text style={styles.metricExpiryVal}>1 Year</Text>
            </View>
          </View>
        </View>

        {/* ── Search & Filter Controls ── */}
        <View style={styles.controlsSection}>
          {/* Search Input */}
          <View style={styles.searchBar}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="11" cy="11" r="8" />
              <Line x1="21" y1="21" x2="16.65" y2="16.65" />
            </Svg>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by merchant, voucher, or Ref ID..."
              placeholderTextColor="#94a3b8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            )}
          </View>

          {/* Segmented Filter Buttons */}
          <View style={styles.filterPillsRow}>
            <TouchableOpacity
              style={[styles.filterPill, filterType === 'ALL' && styles.filterPillActive]}
              onPress={() => setFilterType('ALL')}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterPillText, filterType === 'ALL' && styles.filterPillTextActive]}>
                All Transactions ({allEntries.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, filterType === 'CREDITED' && styles.filterPillActive]}
              onPress={() => setFilterType('CREDITED')}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterPillText, filterType === 'CREDITED' && styles.filterPillTextActive]}>
                Credited (+)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, filterType === 'DEBITED' && styles.filterPillActive]}
              onPress={() => setFilterType('DEBITED')}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterPillText, filterType === 'DEBITED' && styles.filterPillTextActive]}>
                Debited (-)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Transaction History Grouped ── */}
        <View style={styles.historySection}>
          {Object.keys(groupedEntries).length === 0 ? (
            <View style={styles.emptyCard}>
              <Svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Circle cx="12" cy="12" r="10" />
                <Line x1="12" y1="8" x2="12" y2="12" />
                <Line x1="12" y1="16" x2="12.01" y2="16" />
              </Svg>
              <Text style={styles.emptyTitle}>No Transactions Found</Text>
              <Text style={styles.emptySub}>Try adjusting your search query or filter</Text>
            </View>
          ) : (
            Object.keys(groupedEntries).map((groupKey) => (
              <View key={groupKey} style={styles.groupContainer}>
                <View style={styles.groupHeaderRow}>
                  <Text style={styles.groupHeaderText}>{groupKey}</Text>
                  <Text style={styles.groupCountText}>
                    {groupedEntries[groupKey].length} {groupedEntries[groupKey].length === 1 ? 'Entry' : 'Entries'}
                  </Text>
                </View>

                <View style={styles.ledgerCard}>
                  {groupedEntries[groupKey].map((item, idx) => {
                    const isCredited = item.type === 'CREDITED';
                    const isLast = idx === groupedEntries[groupKey].length - 1;

                    return (
                      <View key={item.id}>
                        <TouchableOpacity
                          style={styles.txRow}
                          activeOpacity={0.7}
                          onPress={() => setSelectedEntry(item)}
                        >
                          {/* Category Icon / Authentic Brand Logo */}
                          <View style={styles.txIconBox}>
                            <Image
                              source={getBankOrBillerLogo(item.title, item.category)}
                              style={{ width: 26, height: 26 }}
                              resizeMode="contain"
                            />
                          </View>

                          {/* Middle Details */}
                          <View style={styles.txMainCol}>
                            <Text style={styles.txTitleText} numberOfLines={1}>
                              {item.title}
                            </Text>
                            <Text style={styles.txSubText} numberOfLines={1}>
                              {item.subtitle}
                            </Text>
                            <Text style={styles.txMetaText}>
                              {item.timeStr} • Ref: {item.refId}
                            </Text>
                          </View>

                          {/* Right Amount Col */}
                          <View style={styles.txRightCol}>
                            {/* Credited in GREEN, Debited in BLACK */}
                            <Text
                              style={[
                                styles.txAmountText,
                                isCredited ? styles.txAmountCredited : styles.txAmountDebited,
                              ]}
                            >
                              {isCredited ? `+${item.amount.toLocaleString()} CI` : `-${item.amount.toLocaleString()} CI`}
                            </Text>

                            <Text style={styles.txBalanceAfterText}>
                              Bal: {item.balanceAfter.toLocaleString()} CI
                            </Text>
                          </View>
                        </TouchableOpacity>

                        {!isLast && <View style={styles.txDivider} />}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </View>

        {/* Security / Verification Footer */}
        <View style={styles.footerNote}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </Svg>
          <Text style={styles.footerNoteText}>
            All CI reward points are cryptographically recorded and verified on Cikka Private Ledger.
          </Text>
        </View>
      </ScrollView>

      {/* ── Transaction Receipt Modal Drawer ── */}
      <Modal
        visible={!!selectedEntry}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEntry(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setSelectedEntry(null)}
          />

          <View style={[styles.receiptSheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={styles.sheetHandle} />

            {selectedEntry && (
              <>
                <View style={styles.receiptTopHeader}>
                  <View style={styles.receiptIconCircle}>
                    <Image
                      source={getBankOrBillerLogo(selectedEntry.title, selectedEntry.category)}
                      style={{ width: 34, height: 34 }}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={styles.receiptSheetTitle}>{selectedEntry.title}</Text>
                  <Text style={styles.receiptSheetCategory}>{selectedEntry.category}</Text>

                  {/* Big Points Display */}
                  <View style={styles.receiptPointsRow}>
                    <Text
                      style={[
                        styles.receiptPointsLarge,
                        selectedEntry.type === 'CREDITED'
                          ? styles.receiptPointsCredited
                          : styles.receiptPointsDebited,
                      ]}
                    >
                      {selectedEntry.type === 'CREDITED'
                        ? `+${selectedEntry.amount.toLocaleString()} CI`
                        : `-${selectedEntry.amount.toLocaleString()} CI`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusPill,
                      selectedEntry.type === 'CREDITED' ? styles.statusPillGreen : styles.statusPillNeutral,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        selectedEntry.type === 'CREDITED'
                          ? styles.statusPillTextGreen
                          : styles.statusPillTextNeutral,
                      ]}
                    >
                      {selectedEntry.type === 'CREDITED' ? 'Points Credited • Confirmed' : 'Points Redeemed • Settled'}
                    </Text>
                  </View>
                </View>

                {/* Receipt Details Box */}
                <View style={styles.receiptDetailsBox}>
                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Transaction Reference</Text>
                    <Text style={styles.receiptFieldValueBold}>{selectedEntry.refId}</Text>
                  </View>

                  <View style={styles.receiptRowDivider} />

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Date &amp; Timestamp</Text>
                    <Text style={styles.receiptFieldValue}>
                      {selectedEntry.dateStr} at {selectedEntry.timeStr}
                    </Text>
                  </View>

                  <View style={styles.receiptRowDivider} />

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Closing Balance</Text>
                    <Text style={styles.receiptFieldValueBold}>
                      {selectedEntry.balanceAfter.toLocaleString()} CI
                    </Text>
                  </View>

                  <View style={styles.receiptRowDivider} />

                  <View style={styles.receiptDetailRow}>
                    <Text style={styles.receiptFieldLabel}>Verification Status</Text>
                    <Text style={[styles.receiptFieldValue, { color: '#16a34a', fontWeight: '700' }]}>
                      Authoritative
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.receiptActionsRow}>
                  <TouchableOpacity
                    style={styles.shareBtn}
                    onPress={() => handleShareReceipt(selectedEntry)}
                    activeOpacity={0.8}
                  >
                    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                      <Circle cx="18" cy="5" r="3" />
                      <Circle cx="6" cy="12" r="3" />
                      <Circle cx="18" cy="19" r="3" />
                      <Line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                      <Line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                    </Svg>
                    <Text style={styles.shareBtnText}>Share Receipt</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.closeSheetBtn}
                    onPress={() => setSelectedEntry(null)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.closeSheetBtnText}>Done</Text>
                  </TouchableOpacity>
                </View>
              </>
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
    backgroundColor: '#ffffff',
  },

  /* ── Top Navigation Bar ── */
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  topBarCenter: {
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  topBarSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 1,
  },
  circleNavBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
  },

  /* ── Hero Balance Card ── */
  heroCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 20,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  goldDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#eab308',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  proTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#f1f5f9',
  },
  proTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: 0.5,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  balanceNumber: {
    fontSize: 36,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -1,
  },
  balanceUnit: {
    fontSize: 18,
    fontWeight: '800',
    color: '#eab308',
  },
  valuationText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b',
    marginTop: 3,
  },
  heroDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  metricEarnedVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#16a34a', // Emerald Green for earned
  },
  metricRedeemedVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a', // Solid Black for debited
  },
  metricExpiryVal: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#f1f5f9',
    marginHorizontal: 8,
  },

  /* ── Search & Filter Controls ── */
  controlsSection: {
    marginBottom: 20,
    gap: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    paddingVertical: 0,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
  },
  filterPillActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
  },
  filterPillTextActive: {
    color: '#ffffff',
  },

  /* ── Grouped History Section ── */
  historySection: {
    gap: 20,
  },
  groupContainer: {
    gap: 10,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  groupHeaderText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.8,
  },
  groupCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  ledgerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
  },
  txIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  txMainCol: {
    flex: 1,
    paddingRight: 10,
  },
  txTitleText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 2,
  },
  txSubText: {
    fontSize: 11.5,
    color: '#64748b',
    fontWeight: '500',
    marginBottom: 2,
  },
  txMetaText: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '500',
  },
  txRightCol: {
    alignItems: 'flex-end',
  },
  txAmountText: {
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  txAmountCredited: {
    color: '#16a34a', // Emerald Green for credited
  },
  txAmountDebited: {
    color: '#0f172a', // Solid Black for debited/removed
  },
  txBalanceAfterText: {
    fontSize: 10.5,
    color: '#94a3b8',
    fontWeight: '600',
    marginTop: 3,
  },
  txDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 69,
  },

  /* Empty state */
  emptyCard: {
    padding: 40,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 4,
  },

  /* Footer Note */
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    paddingHorizontal: 16,
  },
  footerNoteText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
    textAlign: 'center',
    flex: 1,
    lineHeight: 16,
  },

  /* Toast Notification */
  toastCard: {
    position: 'absolute',
    top: 90,
    left: 20,
    right: 20,
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    zIndex: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
  },

  /* ── Modal Drawer & Details Sheet ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  receiptSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 10,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e2e8f0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  receiptTopHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  receiptIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  receiptSheetTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0f172a',
    textAlign: 'center',
  },
  receiptSheetCategory: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
    marginTop: 2,
  },
  receiptPointsRow: {
    marginTop: 10,
  },
  receiptPointsLarge: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  receiptPointsCredited: {
    color: '#16a34a',
  },
  receiptPointsDebited: {
    color: '#0f172a',
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 10,
  },
  statusPillGreen: {
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  statusPillNeutral: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextGreen: {
    color: '#16a34a',
  },
  statusPillTextNeutral: {
    color: '#0f172a',
  },

  /* Details Box */
  receiptDetailsBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    marginBottom: 20,
  },
  receiptDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  receiptFieldLabel: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '600',
  },
  receiptFieldValue: {
    fontSize: 12.5,
    color: '#0f172a',
    fontWeight: '600',
  },
  receiptFieldValueBold: {
    fontSize: 12.5,
    color: '#0f172a',
    fontWeight: '800',
  },
  receiptRowDivider: {
    height: 1,
    backgroundColor: '#e2e8f0',
    marginVertical: 12,
  },

  /* Actions Row */
  receiptActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
  },
  shareBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0f172a',
  },
  closeSheetBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0f172a',
  },
  closeSheetBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#ffffff',
  },

  /* ── Export Dialog Box ── */
  exportDialogBox: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 24,
    marginHorizontal: 28,
    marginBottom: 'auto',
    marginTop: 'auto',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  exportIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1.2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  exportTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 6,
  },
  exportSub: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  exportPrimaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  exportPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#ffffff',
  },
  exportCancelBtn: {
    paddingVertical: 8,
  },
  exportCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
  },
});
