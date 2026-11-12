import '@/utils/applyGlobalFont';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  Vibration,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon } from '@/components/CikkaComponents';
import { NotificationItem, useNotifications } from '@/context/NotificationContext';
import { resolveNotificationTarget } from '@/utils/notificationRouting';

export interface NotificationsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type CategoryFilter = 'all' | 'rewards' | 'bills' | 'security';
type TimeBucket = 'TODAY' | 'THIS WEEK' | 'EARLIER';

const BANK_LOGOS: Record<string, any> = {
  hdfc: require('../../assets/images/banks/hdfc.png'),
  sbi: require('../../assets/images/banks/sbi.png'),
  icici: require('../../assets/images/banks/icici.png'),
  axis: require('../../assets/images/banks/axis.png'),
  amex: require('../../assets/images/banks/amex.png'),
  kotak: require('../../assets/images/banks/kotak.png'),
};

const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');

/* ── Crisp Monochromatic Switch ── */
const MinimalSwitch: React.FC<{ value: boolean; onValueChange: (v: boolean) => void }> = ({
  value,
  onValueChange,
}) => {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 180,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start();
  }, [value, anim]);

  const thumbTranslateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 18],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onValueChange(!value)}
      style={styles.switchTouchWrap}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
    >
      <View style={styles.switchTrack}>
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: '#09090B', borderRadius: 12, opacity: anim },
          ]}
        />
        <Animated.View
          style={[
            styles.switchThumb,
            {
              transform: [{ translateX: thumbTranslateX }],
            },
          ]}
        />
      </View>
    </TouchableOpacity>
  );
};

function normalizeCategory(item: NotificationItem): Exclude<CategoryFilter, 'all'> {
  const blob = `${item.category || ''} ${item.type || ''} ${item.title || ''} ${item.desc || ''}`.toLowerCase();
  if (item.category === 'bills' || blob.includes('bill') || blob.includes('bbps') || blob.includes('payment')) {
    return 'bills';
  }
  if (item.category === 'security' || blob.includes('security') || blob.includes('lock') || blob.includes('pin')) {
    return 'security';
  }
  return 'rewards';
}

function getTimeBucket(item: NotificationItem): TimeBucket {
  if (item.createdAt) {
    const ts = Date.parse(item.createdAt);
    if (Number.isFinite(ts)) {
      const diffHours = (Date.now() - ts) / (1000 * 60 * 60);
      if (diffHours <= 24) return 'TODAY';
      if (diffHours <= 24 * 7) return 'THIS WEEK';
      return 'EARLIER';
    }
  }
  const t = (item.time || '').toLowerCase().trim();
  if (
    !t ||
    t.includes('just now') ||
    /\bm\b/.test(t) ||
    t.includes('m ago') ||
    t.includes('h ago') ||
    t.includes('today')
  ) {
    return 'TODAY';
  }
  if (t.includes('yesterday') || /\b[1-6]d\b/.test(t) || /\b[1-6]d ago\b/.test(t)) {
    return 'THIS WEEK';
  }
  return 'EARLIER';
}

function matchBankLogo(text: string): any | null {
  const lower = text.toLowerCase();
  for (const key of Object.keys(BANK_LOGOS)) {
    if (lower.includes(key)) {
      return BANK_LOGOS[key];
    }
  }
  return null;
}

function getCategoryLabel(cat: Exclude<CategoryFilter, 'all'>): string {
  switch (cat) {
    case 'bills':
      return 'BILL PAY';
    case 'security':
      return 'SECURITY';
    default:
      return 'DEALS';
  }
}

function getCategoryIconName(item: NotificationItem): string {
  const cat = normalizeCategory(item);
  const blob = `${item.type || ''} ${item.title || ''} ${item.desc || ''}`.toLowerCase();
  if (cat === 'bills') return 'Receipt';
  if (cat === 'security') return 'ShieldCheck';
  if (blob.includes('voucher') || blob.includes('coupon') || blob.includes('gift')) return 'Ticket';
  return 'Sparkles';
}

export default function NotificationsScreen({ onNavigate, onBack }: NotificationsScreenProps) {
  const insets = useSafeAreaInsets();
  const {
    notifications,
    unreadCount,
    preferences,
    markAllRead: contextMarkAllRead,
    markAsRead: contextMarkAsRead,
    updatePreferences,
    markNotificationsViewed,
    refreshNotifications,
  } = useNotifications();

  const [selectedFilter, setSelectedFilter] = useState<CategoryFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);

  const handleBack = useCallback(() => {
    if (onBack) {
      onBack();
    } else {
      onNavigate?.('home');
    }
  }, [onBack, onNavigate]);

  useEffect(() => {
    markNotificationsViewed();
  }, [markNotificationsViewed]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => backHandler.remove();
  }, [handleBack]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshNotifications?.();
    } catch {
      // Ignore silent refresh error
    } finally {
      setRefreshing(false);
    }
  }, [refreshNotifications]);

  const handleMarkAllRead = useCallback(() => {
    try {
      Vibration.vibrate(12);
    } catch {}
    contextMarkAllRead();
  }, [contextMarkAllRead]);

  const handleNotificationPress = useCallback(
    (item: NotificationItem) => {
      if (!item.read) {
        contextMarkAsRead(item.id);
      }
      const target = resolveNotificationTarget(item);
      onNavigate?.(target.screen, target.params);
    },
    [contextMarkAsRead, onNavigate]
  );

  const visibleNotifications = useMemo(() => {
    return notifications.filter((item) => item.category !== 'orders');
  }, [notifications]);

  const filterCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: visibleNotifications.length,
      rewards: 0,
      bills: 0,
      security: 0,
    };
    for (const item of visibleNotifications) {
      counts[normalizeCategory(item)] += 1;
    }
    return counts;
  }, [visibleNotifications]);

  const filteredNotifications = useMemo(() => {
    if (selectedFilter === 'all') return visibleNotifications;
    return visibleNotifications.filter((item) => normalizeCategory(item) === selectedFilter);
  }, [visibleNotifications, selectedFilter]);

  const spotlightItem = useMemo(() => {
    return filteredNotifications.find((item) => !item.read) || null;
  }, [filteredNotifications]);

  const groupedSections = useMemo(() => {
    const listWithoutSpotlight = spotlightItem
      ? filteredNotifications.filter((item) => item.id !== spotlightItem.id)
      : filteredNotifications;

    const buckets: Record<TimeBucket, NotificationItem[]> = {
      TODAY: [],
      'THIS WEEK': [],
      EARLIER: [],
    };
    for (const item of listWithoutSpotlight) {
      buckets[getTimeBucket(item)].push(item);
    }

    return (['TODAY', 'THIS WEEK', 'EARLIER'] as const)
      .map((label) => ({ label, items: buckets[label] }))
      .filter((section) => section.items.length > 0);
  }, [filteredNotifications, spotlightItem]);

  const renderMedallion = (item: NotificationItem, isSpotlight = false) => {
    const cat = normalizeCategory(item);
    const bankLogo = matchBankLogo(`${item.title} ${item.desc}`);
    const isCoin =
      cat === 'rewards' &&
      (`${item.title} ${item.desc}`.toLowerCase().includes('ci ') ||
        `${item.title} ${item.desc}`.toLowerCase().includes('point') ||
        `${item.title} ${item.desc}`.toLowerCase().includes('coin') ||
        `${item.title} ${item.desc}`.toLowerCase().includes('bonus'));

    if (bankLogo) {
      return (
        <View style={[styles.medallion, isSpotlight && styles.medallionSpotlight]}>
          <Image
            source={bankLogo}
            style={isSpotlight ? styles.bankImgSpotlight : styles.bankImg}
            resizeMode="contain"
          />
        </View>
      );
    }
    if (isCoin) {
      return (
        <View style={[styles.medallion, isSpotlight && styles.medallionSpotlight]}>
          <Image
            source={CI_COIN_IMAGE}
            style={isSpotlight ? styles.coinImgSpotlight : styles.coinImg}
            resizeMode="contain"
          />
        </View>
      );
    }
    return (
      <View style={[styles.medallion, isSpotlight && styles.medallionSpotlight]}>
        <CikkaIcon
          name={getCategoryIconName(item)}
          size={isSpotlight ? 22 : 20}
          color={item.read ? '#64748B' : '#09090B'}
        />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Crisp Porcelain Top Header ── */}
      <View
        style={[
          styles.headerBar,
          { paddingTop: Math.max(insets.top + 8, Platform.OS === 'android' ? 28 : 18) },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={handleBack}
              activeOpacity={0.75}
              accessibilityLabel="Back"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <CikkaIcon name="ArrowLeft" size={18} color="#09090B" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.unreadPill}>
                <Text style={styles.unreadPillText}>{unreadCount}</Text>
              </View>
            )}
          </View>

          <View style={styles.headerActions}>
            {unreadCount > 0 && (
              <TouchableOpacity
                style={styles.markReadBtn}
                onPress={handleMarkAllRead}
                activeOpacity={0.75}
              >
                <Text style={styles.markReadText}>Mark read</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.prefBtn}
              onPress={() => setShowPreferences(true)}
              activeOpacity={0.75}
              accessibilityLabel="Notification Preferences"
            >
              <CikkaIcon name="SlidersHorizontal" size={16} color="#0F172A" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Category Filter Strip ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterStrip}
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'rewards', label: 'Deals' },
              { id: 'bills', label: 'Bills' },
              { id: 'security', label: 'Security' },
            ] as const
          ).map((tab) => {
            const active = selectedFilter === tab.id;
            const count = filterCounts[tab.id];
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedFilter(tab.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {tab.label}
                  {tab.id !== 'all' && count > 0 ? ` · ${count}` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 48) },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#09090B"
            colors={['#09090B']}
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        {/* ── Featured Unread Spotlight Card ── */}
        {spotlightItem && (
          <TouchableOpacity
            activeOpacity={0.86}
            onPress={() => handleNotificationPress(spotlightItem)}
            style={styles.spotlightCard}
          >
            <View style={styles.spotlightTopRow}>
              <View style={styles.spotlightTag}>
                <View style={styles.spotlightDot} />
                <Text style={styles.spotlightTagText}>
                  NEW · {getCategoryLabel(normalizeCategory(spotlightItem))}
                </Text>
              </View>
              <Text style={styles.spotlightTime}>{spotlightItem.time}</Text>
            </View>

            <View style={styles.spotlightBody}>
              {renderMedallion(spotlightItem, true)}
              <View style={styles.spotlightTextCol}>
                <Text style={styles.spotlightTitle} numberOfLines={2}>
                  {spotlightItem.title}
                </Text>
                <Text style={styles.spotlightDesc} numberOfLines={3}>
                  {spotlightItem.desc}
                </Text>
              </View>
            </View>

            <View style={styles.spotlightFooter}>
              <Text style={styles.spotlightActionText}>
                {resolveNotificationTarget(spotlightItem).actionLabel}
              </Text>
              <View style={styles.spotlightArrowCircle}>
                <CikkaIcon name="ArrowUpRight" size={14} color="#FFFFFF" />
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* ── Empty State ── */}
        {filteredNotifications.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <CikkaIcon name="BellOff" size={22} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>All caught up</Text>
            <Text style={styles.emptySubtitle}>
              {selectedFilter === 'all'
                ? 'No new notifications right now.'
                : `No ${selectedFilter} notifications right now.`}
            </Text>
            {selectedFilter !== 'all' && (
              <TouchableOpacity
                style={styles.emptyResetBtn}
                onPress={() => setSelectedFilter('all')}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyResetText}>View all notifications</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          groupedSections.map((section) => (
            <View key={section.label} style={styles.sectionWrap}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{section.label}</Text>
                <Text style={styles.sectionCount}>{section.items.length}</Text>
              </View>

              <View style={styles.groupCard}>
                {section.items.map((item, idx) => {
                  const target = resolveNotificationTarget(item);
                  const isLast = idx === section.items.length - 1;
                  return (
                    <React.Fragment key={item.id}>
                      <TouchableOpacity
                        style={[styles.rowCard, !item.read && styles.rowCardUnread]}
                        activeOpacity={0.75}
                        onPress={() => handleNotificationPress(item)}
                      >
                        <View style={styles.rowTimelineCol}>
                          {renderMedallion(item)}
                        </View>

                        <View style={styles.rowMainCol}>
                          <View style={styles.rowTopLine}>
                            <View style={styles.rowTitleWrap}>
                              {!item.read && <View style={styles.rowUnreadDot} />}
                              <Text
                                style={[
                                  styles.rowTitle,
                                  !item.read && styles.rowTitleUnread,
                                ]}
                                numberOfLines={1}
                              >
                                {item.title}
                              </Text>
                            </View>
                            <Text style={styles.rowTime}>{item.time}</Text>
                          </View>

                          {Boolean(item.desc) && (
                            <Text style={styles.rowDesc} numberOfLines={2}>
                              {item.desc}
                            </Text>
                          )}

                          <View style={styles.rowActionLine}>
                            <Text style={styles.rowCatText}>
                              {getCategoryLabel(normalizeCategory(item))}
                            </Text>
                            <View style={styles.rowRoutePill}>
                              <Text style={styles.rowRouteText}>{target.actionLabel}</Text>
                              <CikkaIcon name="ChevronRight" size={12} color="#0F172A" />
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>

                      {!isLast && <View style={styles.rowDivider} />}
                    </React.Fragment>
                  );
                })}
              </View>
            </View>
          ))
        )}

        {/* ── Minimal Preferences Footer ── */}
        <TouchableOpacity
          style={styles.footerPrefs}
          onPress={() => setShowPreferences(true)}
          activeOpacity={0.75}
        >
          <CikkaIcon name="SlidersHorizontal" size={13} color="#64748B" />
          <Text style={styles.footerPrefsText}>Notification preferences</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ── Crisp White Preferences Sheet ── */}
      <Modal
        visible={showPreferences}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowPreferences(false)}
      >
        <View style={styles.prefOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowPreferences(false)}
          >
            <View style={styles.prefBackdrop} />
          </TouchableOpacity>

          <View
            style={[
              styles.prefSheet,
              { paddingBottom: Math.max(insets.bottom + 18, 28) },
            ]}
          >
            <View style={styles.prefHandle} />
            <View style={styles.prefHeader}>
              <View>
                <Text style={styles.prefTitle}>Alert Preferences</Text>
                <Text style={styles.prefSubtitle}>Choose which updates appear here</Text>
              </View>
              <TouchableOpacity
                style={styles.prefCloseBtn}
                onPress={() => setShowPreferences(false)}
                activeOpacity={0.75}
              >
                <CikkaIcon name="X" size={15} color="#09090B" />
              </TouchableOpacity>
            </View>

            <View style={styles.prefList}>
              <View style={styles.prefItem}>
                <View style={styles.prefTextCol}>
                  <Text style={styles.prefItemTitle}>Bill & BBPS Updates</Text>
                  <Text style={styles.prefItemDesc}>Payment receipts and settlement status</Text>
                </View>
                <MinimalSwitch
                  value={preferences.billReminders}
                  onValueChange={(v) => updatePreferences({ billReminders: v })}
                />
              </View>

              <View style={styles.prefDivider} />

              <View style={styles.prefItem}>
                <View style={styles.prefTextCol}>
                  <Text style={styles.prefItemTitle}>Deals &amp; Drops</Text>
                  <Text style={styles.prefItemDesc}>Exclusive Cikka Mall deals &amp; vouchers</Text>
                </View>
                <MinimalSwitch
                  value={preferences.campaignOffers}
                  onValueChange={(v) => updatePreferences({ campaignOffers: v })}
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.prefDoneBtn}
              onPress={() => setShowPreferences(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.prefDoneText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    zIndex: 10,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.4,
  },
  unreadPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: '#09090B',
  },
  unreadPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  markReadBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  prefBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterStrip: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#09090B',
    borderColor: '#09090B',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: -0.1,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  spotlightCard: {
    marginBottom: 22,
    borderRadius: 22,
    padding: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
  },
  spotlightTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  spotlightTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  spotlightDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#09090B',
  },
  spotlightTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.7,
  },
  spotlightTime: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  spotlightBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  spotlightTextCol: {
    flex: 1,
  },
  spotlightTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.3,
    marginBottom: 5,
  },
  spotlightDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
  },
  spotlightFooter: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  spotlightActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#09090B',
    letterSpacing: -0.1,
  },
  spotlightArrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionWrap: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.9,
  },
  sectionCount: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#E8EDF6',
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 15,
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  rowCardUnread: {
    backgroundColor: '#FAFBFD',
  },
  rowTimelineCol: {
    paddingTop: 2,
  },
  medallion: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medallionSpotlight: {
    width: 44,
    height: 44,
  },
  bankImg: {
    width: 28,
    height: 28,
  },
  bankImgSpotlight: {
    width: 32,
    height: 32,
  },
  coinImg: {
    width: 28,
    height: 28,
  },
  coinImgSpotlight: {
    width: 32,
    height: 32,
  },
  rowMainCol: {
    flex: 1,
  },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  rowTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowUnreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#09090B',
  },
  rowTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    letterSpacing: -0.2,
  },
  rowTitleUnread: {
    color: '#09090B',
    fontWeight: '800',
  },
  rowTime: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
  },
  rowDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#475569',
    marginBottom: 10,
  },
  rowActionLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowCatText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.7,
  },
  rowRoutePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  rowRouteText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginLeft: 66,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 72,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090B',
    marginBottom: 5,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  emptyResetBtn: {
    marginTop: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#09090B',
  },
  emptyResetText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footerPrefs: {
    marginTop: 6,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  footerPrefsText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  /* ── White Preferences Sheet ── */
  prefOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  prefBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.36)',
  },
  prefSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  prefHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    marginBottom: 16,
  },
  prefHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  prefTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.3,
  },
  prefSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  prefCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefList: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
  },
  prefItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    gap: 12,
  },
  prefTextCol: {
    flex: 1,
  },
  prefItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  prefItemDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  prefDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  prefDoneBtn: {
    marginTop: 18,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#09090B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefDoneText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  switchTouchWrap: {
    justifyContent: 'center',
  },
  switchTrack: {
    width: 40,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.14,
    shadowRadius: 2,
    elevation: 2,
  },
});
