import { Image } from 'expo-image';
import React, { useMemo, useState } from 'react';
import {
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Polyline } from 'react-native-svg';
import { BILLER_IMAGE_MAP } from '../constants/billerLogos';
import {
  CATEGORY_NAMES,
  PAY_CATEGORIES,
  PAY_SERVICES_CATALOG,
  PayServiceItem,
} from '../constants/payServicesCatalog';
import { PayServiceTile } from '../components/pay/PayServiceTile';

export interface PaySeeAllScreenProps {
  initialCategory?: string;
  onBack: () => void;
  onSelectService: (service: PayServiceItem) => void;
}

export default function PaySeeAllScreen({
  initialCategory = 'ott-subscriptions',
  onBack,
  onSelectService,
}: PaySeeAllScreenProps) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20);

  const [activeCategory, setActiveCategory] = useState<string>(initialCategory || 'ott-subscriptions');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter items based on active category & search query
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PAY_SERVICES_CATALOG.filter((item) => {
      const matchesCategory =
        activeCategory === 'all' ? true : item.category === activeCategory;
      if (!q) return matchesCategory;

      const matchesSearch =
        item.name.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.some((kw) => kw.toLowerCase().includes(q)));

      return (activeCategory === 'all' || matchesCategory) && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  const activeCategoryTitle =
    searchQuery.trim().length > 0
      ? `Search Results (${filteredItems.length})`
      : CATEGORY_NAMES[activeCategory] || 'OTT & Subscriptions';

  return (
    <View style={styles.container}>
      {/* ── 1. Top Header Bar ── */}
      <View style={[styles.headerBar, { paddingTop: topPadding + 6 }]}>
        <TouchableOpacity accessibilityLabel="Go back"
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#0f172a" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="19" y1="12" x2="5" y2="12" />
            <Polyline points="12 19 5 12 12 5" />
          </Svg>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {CATEGORY_NAMES[activeCategory] || 'OTT & Subscriptions'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 24 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── 2. Upper Search Bar ── */}
        <View style={styles.searchBarWrap}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={styles.searchIcon}>
            <Circle cx={11} cy={11} r={8} />
            <Line x1={21} y1={21} x2={16.65} y2={16.65} />
          </Svg>
          <TextInput
            style={styles.searchInput}
            placeholder="Search subscriptions, billers, or services..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearSearchBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.clearSearchText}>×</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── 3. Subtitle / Results count ── */}
        <View style={styles.resultsHeaderRow}>
          <Text style={styles.resultsSectionTitle}>
            {activeCategoryTitle.toUpperCase()}
          </Text>
          <Text style={styles.resultsCountTag}>Tap any to pay</Text>
        </View>

        {/* ── 4. 4-Column Grid of Services ── */}
        {filteredItems.length > 0 ? (
          <View style={styles.servicesGrid}>
            {filteredItems.map((item) => (
              <PayServiceTile
                key={item.id}
                item={item}
                onPress={() => onSelectService(item)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateTitle}>No services found</Text>
            <Text style={styles.emptyStateSubtitle}>
              Try searching for &quot;Amazon&quot;, &quot;Hotstar&quot;, &quot;Sony&quot;, or &quot;Zee&quot;
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ── 5. Bottom Bharat Connect / BBPS Watermark Footer (Positioned at bottom of screen) ── */}
      <View style={[styles.bbpsFooterWrap, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
        <View style={styles.bbpsLogoBox}>
          <Image
            source={BILLER_IMAGE_MAP.bharatconnect}
            style={styles.bbpsLogoImg}
            contentFit="contain"
          />
        </View>
        <View style={styles.bbpsNoticeRow}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </Svg>
          <Text style={styles.bbpsNoticeText}>
            Official Bharat BillPay (BBPS) Central Clearance Network
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  headerBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#ffffff',
    zIndex: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  searchBarWrap: {
    position: 'relative',
    width: '100%',
    height: 46,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
    paddingVertical: 0,
  },
  clearSearchBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  clearSearchText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#94a3b8',
    lineHeight: 22,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  resultsSectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#54667d',
    letterSpacing: 0.6,
  },
  resultsCountTag: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  servicesGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 14,
    marginBottom: 32,
  },
  emptyStateContainer: {
    width: '100%',
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  emptyStateSubtitle: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
    maxWidth: 240,
  },
  bbpsFooterWrap: {
    width: '100%',
    paddingTop: 14,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    backgroundColor: '#ffffff',
    alignItems: 'flex-start',
  },
  bbpsLogoBox: {
    height: 28,
    marginBottom: 4,
  },
  bbpsLogoImg: {
    height: 26,
    width: 130,
    opacity: 0.6,
  },
  bbpsNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  bbpsNoticeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94a3b8',
    letterSpacing: -0.1,
  },
});

