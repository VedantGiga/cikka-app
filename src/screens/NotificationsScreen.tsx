import { CikkaIcon } from '@/components/CikkaComponents';
import { BottomSlideSheet } from '@/components/common/BottomSlideSheet';
import { getBankOrBillerLogo } from '@/constants/billerLogos';
import {
  formatRelativeTimeFromIso,
  getTimeBucket,
  isNotificationExpired,
  NotificationItem,
  useNotifications
} from '@/context/NotificationContext';
import '@/utils/applyGlobalFont';
import { useAdaptiveAndroidNavBar } from '@/utils/navigationBar';
import { resolveNotificationTarget } from '@/utils/notificationRouting';
import { routeNotificationData, trackNotificationOpened } from '@/utils/notificationNavigation';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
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
import { useScaledWindowDimensions as useWindowDimensions, ScaledModal as Modal } from '@/components/common/PhoneViewportScaler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { runTryAsync } from '@/utils/tryFlow';
import { hitSlopFor } from '@/constants/touch';
export interface NotificationsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

type CategoryFilter = 'all' | 'bills' | 'rewards' | 'orders';

/* ── Crisp Monochromatic Switch ── */
const MinimalSwitch: React.FC<{ value: boolean; onValueChange: (v: boolean) => void }> = ({
  value,
  onValueChange,
}) => {
  const anim = useState(() => new Animated.Value(value ? 1 : 0))[0];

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
    <TouchableOpacity accessibilityRole="switch" accessibilityState={{ checked: !!value }} accessibilityLabel="Notification setting"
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
  const cat = (item.category || '').toLowerCase();
  const blob = `${item.category || ''} ${item.type || ''} ${item.title || ''} ${item.desc || ''}`.toLowerCase();
  if (cat === 'orders' || blob.includes('order') || blob.includes('dispatched') || blob.includes('shipped') || blob.includes('delivery')) {
    return 'orders';
  }
  if (cat === 'bills' || blob.includes('bill') || blob.includes('bbps') || blob.includes('payment') || blob.includes('premium')) {
    return 'bills';
  }
  return 'rewards';
}

function getCategoryLabel(cat: Exclude<CategoryFilter, 'all'>): string {
  switch (cat) {
    case 'bills':
      return 'BILL PAY';
    case 'orders':
      return 'ORDERS';
    default:
      return 'DEALS';
  }
}

function isCreditCardReminder(item: NotificationItem): boolean {
  if (item.category !== 'bills') return false;
  const blob = `${item.type || ''} ${item.title || ''} ${item.desc || ''} ${item.metadata?.cardType || ''}`.toLowerCase();
  const isDue = blob.includes('due') || blob.includes('reminder') || item.type === 'BILL_DUE';
  const isCard = blob.includes('card') || blob.includes('regalia') || blob.includes('coral') || blob.includes('simplyclick') || blob.includes('infinia') || blob.includes('magnus') || blob.includes('credit');
  return isDue && isCard;
}

export default function NotificationsScreen({ onNavigate, onBack }: NotificationsScreenProps) {
  const router = useRouter();
  useAdaptiveAndroidNavBar('light');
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

  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.max(windowWidth - 36, 280);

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
    refreshNotifications?.();
  }, [markNotificationsViewed, refreshNotifications]);

  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => backHandler.remove();
  }, [handleBack]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    return await runTryAsync(async () => {
      await refreshNotifications?.();
    }, async () => {
      // Ignore silent refresh error
    }, async () => {
      setRefreshing(false);
    });
  }, [refreshNotifications]);

  const handleMarkAllRead = useCallback(() => {
    try {
      Vibration.vibrate(12);
    } catch { }
    contextMarkAllRead();
  }, [contextMarkAllRead]);

  const handleNotificationPress = useCallback(
    (item: NotificationItem) => {
      if (!item.read) {
        contextMarkAsRead(item.id);
      }
      trackNotificationOpened(item.id);
      const url = item.url || (typeof item.metadata?.url === 'string' ? item.metadata.url : '');
      if (url) {
        routeNotificationData(router as any, { url });
        return;
      }
      const target = resolveNotificationTarget(item);
      onNavigate?.(target.screen, target.params);
    },
    [contextMarkAsRead, onNavigate, router]
  );

  const visibleNotifications = useMemo(() => {
    return notifications.filter((item) => !isNotificationExpired(item));
  }, [notifications]);

  const creditCardReminders = useMemo(() => {
    return visibleNotifications.filter((item) => isCreditCardReminder(item));
  }, [visibleNotifications]);

  const filterCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: visibleNotifications.length,
      bills: 0,
      rewards: 0,
      orders: 0,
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

  const groupedSections = useMemo(() => {
    const ccReminderIds = new Set(creditCardReminders.map((item) => item.id));
    const listNotifications = filteredNotifications.filter((item) => !ccReminderIds.has(item.id));

    const buckets: Record<'TODAY' | 'THIS WEEK' | 'LAST WEEK', NotificationItem[]> = {
      TODAY: [],
      'THIS WEEK': [],
      'LAST WEEK': [],
    };
    for (const item of listNotifications) {
      const bucket = getTimeBucket(item);
      if (bucket === 'TODAY' || bucket === 'THIS WEEK' || bucket === 'LAST WEEK') {
        buckets[bucket].push(item);
      }
    }

    return (['TODAY', 'THIS WEEK', 'LAST WEEK'] as const)
      .map((label) => ({ label, items: buckets[label] }))
      .filter((section) => section.items.length > 0);
  }, [filteredNotifications, creditCardReminders]);

  // ── Auto-Slide Carousel Logic for Multiple Credit Card Reminders ──
  const [activeCcIndex, setActiveCcIndex] = useState(0);
  const activeCcIndexRef = useRef(0);
  const ccScrollRef = useRef<ScrollView>(null);
  const ccTimerRef = useRef<any>(null);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticScrollTimeoutRef = useRef<any>(null);

  const snapOffsets = useMemo(
    () => creditCardReminders.map((_, i) => i * cardWidth),
    [creditCardReminders.length, cardWidth]
  );

  const clearProgrammaticScroll = useCallback(() => {
    isProgrammaticScrollRef.current = false;
    if (programmaticScrollTimeoutRef.current) {
      clearTimeout(programmaticScrollTimeoutRef.current);
      programmaticScrollTimeoutRef.current = null;
    }
  }, []);

  const scrollToOffset = useCallback(
    (index: number) => {
      isProgrammaticScrollRef.current = true;
      if (programmaticScrollTimeoutRef.current) {
        clearTimeout(programmaticScrollTimeoutRef.current);
      }
      programmaticScrollTimeoutRef.current = setTimeout(() => {
        isProgrammaticScrollRef.current = false;
        programmaticScrollTimeoutRef.current = null;
      }, 450);

      activeCcIndexRef.current = index;
      setActiveCcIndex(index);
      ccScrollRef.current?.scrollTo({
        x: index * cardWidth,
        animated: true,
      });
    },
    [cardWidth]
  );

  const stopAutoSlideTimer = useCallback(() => {
    if (ccTimerRef.current) {
      clearInterval(ccTimerRef.current);
      ccTimerRef.current = null;
    }
  }, []);

  const restartAutoSlideTimer = useCallback(() => {
    stopAutoSlideTimer();
    if (creditCardReminders.length <= 1) return;

    ccTimerRef.current = setInterval(() => {
      const next = (activeCcIndexRef.current + 1) % creditCardReminders.length;
      scrollToOffset(next);
    }, 4500);
  }, [creditCardReminders.length, scrollToOffset, stopAutoSlideTimer]);

  useEffect(() => {
    restartAutoSlideTimer();
    return () => {
      stopAutoSlideTimer();
      clearProgrammaticScroll();
    };
  }, [restartAutoSlideTimer, stopAutoSlideTimer, clearProgrammaticScroll]);

  const scrollToCard = useCallback(
    (index: number) => {
      if (index < 0 || index >= creditCardReminders.length) return;
      scrollToOffset(index);
      restartAutoSlideTimer();
    },
    [creditCardReminders.length, scrollToOffset, restartAutoSlideTimer]
  );

  const handleCcScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (isProgrammaticScrollRef.current) return;
      const x = e.nativeEvent.contentOffset.x;
      if (!cardWidth || cardWidth <= 0) return;
      const rawIdx = Math.round(x / cardWidth);
      const clamped = Math.max(0, Math.min(rawIdx, creditCardReminders.length - 1));
      if (clamped !== activeCcIndexRef.current) {
        activeCcIndexRef.current = clamped;
        // PERF: low-priority so the re-render never blocks the swipe gesture mid-flight
        React.startTransition(() => setActiveCcIndex(clamped));
      }
    },
    [cardWidth, creditCardReminders.length]
  );

  const handleCcScrollBeginDrag = useCallback(() => {
    clearProgrammaticScroll();
    stopAutoSlideTimer();
  }, [clearProgrammaticScroll, stopAutoSlideTimer]);

  const handleCcScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      clearProgrammaticScroll();
      const x = e.nativeEvent.contentOffset.x;
      if (cardWidth > 0) {
        const rawIdx = Math.round(x / cardWidth);
        const clamped = Math.max(0, Math.min(rawIdx, creditCardReminders.length - 1));
        if (clamped !== activeCcIndexRef.current) {
          activeCcIndexRef.current = clamped;
          setActiveCcIndex(clamped);
        }
      }
      restartAutoSlideTimer();
    },
    [cardWidth, creditCardReminders.length, clearProgrammaticScroll, restartAutoSlideTimer]
  );

  const handleCcScrollEndDrag = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const velocity = Math.abs(e.nativeEvent.velocity?.x ?? 0);
      if (velocity < 0.1) {
        handleCcScrollEnd(e);
      }
    },
    [handleCcScrollEnd]
  );

  const renderMedallion = (item: NotificationItem) => {
    let imgSrc: any = null;
    const itemAny = item as any;
    if (itemAny.image) {
      imgSrc = itemAny.image;
    } else if (item.metadata?.imageUrl) {
      imgSrc = { uri: item.metadata.imageUrl };
    } else {
      imgSrc = getBankOrBillerLogo(
        `${item.title} ${item.desc || ''} ${item.metadata?.bank || ''} ${item.metadata?.biller || ''} ${item.metadata?.brand || ''}`,
        item.category
      );
    }

    return (
      <View style={styles.medallion}>
        <Image source={imgSrc} style={styles.bankImg} resizeMode="contain" />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Full-bleed soft lavender-to-mist backdrop matching PaymentHistoryScreen */}
      <LinearGradient
        colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
        locations={[0, 0.2, 0.42, 0.72]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* ── Crisp Porcelain Top Header ── */}
      <View
        style={[
          styles.headerBar,
          { paddingTop: Math.max(insets.top + 8, Platform.OS === 'android' ? 28 : 18) },
        ]}
      >
        <View style={styles.headerTopRow}>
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
          <View style={styles.headerSpacer} />
        </View>

        {/* ── Category Filter Strip (Matches My Orders Segmented Tab Design) ── */}
        <View style={styles.filterStrip}>
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'bills', label: 'Bills' },
              { id: 'rewards', label: 'Deals & Drops' },
              { id: 'orders', label: 'Orders' },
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
                <Text
                  style={[styles.filterChipText, active && styles.filterChipTextActive]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {tab.label}
                  {tab.id !== 'all' && count > 0 ? ` (${count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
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
        {/* ── Credit Card Bill Reminders Row Carousel (Bigger Boxes with Auto Slide) ── */}
        {creditCardReminders.length > 0 &&
          (selectedFilter === 'all' || selectedFilter === 'bills') && (
            <View style={styles.ccCarouselSection}>
              <View style={styles.ccSectionHeader}>
                <View style={styles.ccTitleGroup}>
                  <Text style={styles.ccSectionTitle}>CREDIT CARD BILL REMINDERS</Text>
                </View>
                <Text style={styles.sectionCount}>{creditCardReminders.length}</Text>
              </View>

              <ScrollView
                ref={ccScrollRef}
                horizontal
                snapToOffsets={snapOffsets}
                snapToAlignment="start"
                decelerationRate="fast"
                disableIntervalMomentum={true}
                showsHorizontalScrollIndicator={false}
                scrollEventThrottle={32}
                onScroll={handleCcScroll}
                onScrollBeginDrag={handleCcScrollBeginDrag}
                onScrollEndDrag={handleCcScrollEndDrag}
                onMomentumScrollEnd={handleCcScrollEnd}
                contentContainerStyle={styles.ccCarouselContent}
              >
                {creditCardReminders.map((cardItem) => {
                  const bankPhoto = getBankOrBillerLogo(
                    `${cardItem.title} ${cardItem.desc} ${cardItem.metadata?.bank || ''}`,
                    'bills'
                  );
                  return (
                    <View key={cardItem.id} style={[styles.ccPageSlide, { width: cardWidth }]}>
                      <View style={styles.ccBiggerBox}>
                        <View style={styles.ccBoxTopRow}>
                          <View style={styles.ccBankTagGroup}>
                            <View style={styles.ccBankMedallion}>
                              <Image source={bankPhoto} style={styles.ccBankImg} resizeMode="contain" />
                            </View>
                            <View style={styles.ccTagPill}>
                              <View style={styles.ccTagDot} />
                              <Text style={styles.ccTagText}>BILL DUE</Text>
                            </View>
                          </View>
                          <Text style={styles.ccTimeText}>
                            {cardItem.createdAt ? formatRelativeTimeFromIso(cardItem.createdAt) : cardItem.time}
                          </Text>
                        </View>

                        <Text style={styles.ccBoxTitle} numberOfLines={1}>
                          {cardItem.title}
                        </Text>
                        <Text style={styles.ccBoxDesc} numberOfLines={2}>
                          {cardItem.desc}
                        </Text>

                        <View style={styles.ccBoxFooter}>
                          <TouchableOpacity
                            style={styles.ccPayBtn}
                            activeOpacity={0.85}
                            onPress={() => handleNotificationPress(cardItem)}
                          >
                            <Text style={styles.ccPayBtnText}>Pay Bill Now</Text>
                            <CikkaIcon name="ArrowRight" size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              {creditCardReminders.length > 1 && (
                <View style={styles.ccDotsWrap}>
                  {creditCardReminders.map((_, i) => (
                    <TouchableOpacity
                      key={i}
                      hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
                      activeOpacity={0.7}
                      onPress={() => scrollToCard(i)}
                      style={[styles.ccDot, i === activeCcIndex && styles.ccDotActive]}
                    />
                  ))}
                </View>
              )}
            </View>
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
                        style={styles.rowCard}
                        activeOpacity={0.75}
                        onPress={() => handleNotificationPress(item)}
                      >
                        <View style={styles.rowTimelineCol}>
                          {renderMedallion(item)}
                        </View>

                        <View style={styles.rowMainCol}>
                          <View style={styles.rowTopLine}>
                            <View style={styles.rowTitleWrap}>
                              <Text
                                style={styles.rowTitle}
                                numberOfLines={1}
                              >
                                {item.title}
                              </Text>
                            </View>
                            <Text style={styles.rowTime}>
                              {item.createdAt ? formatRelativeTimeFromIso(item.createdAt) : item.time}
                            </Text>
                          </View>

                          {Boolean(item.desc) && (
                            <Text style={styles.rowDesc} numberOfLines={2}>
                              {item.desc}
                            </Text>
                          )}

                          <View style={styles.rowActionLine}>
                            <View style={styles.rowTagRow}>
                              <Text style={styles.rowCatText}>
                                {getCategoryLabel(normalizeCategory(item))}
                              </Text>
                            </View>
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
          <TouchableOpacity accessibilityLabel="Close"
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowPreferences(false)}
          >
            <View style={styles.prefBackdrop} />
          </TouchableOpacity>

          <BottomSlideSheet
            visible={showPreferences}
            style={[
              styles.prefSheet,
              { paddingBottom: Math.max(insets.bottom + 18, Platform.OS === 'android' ? 36 : 28) },
            ]}
          >
            <View style={styles.prefHandle} />
            <View style={styles.prefHeader}>
              <View>
                <Text style={styles.prefTitle}>Alert Preferences</Text>
                <Text style={styles.prefSubtitle}>Choose which updates appear here</Text>
              </View>
              <TouchableOpacity accessibilityLabel="Close" hitSlop={hitSlopFor(32)}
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
          </BottomSlideSheet>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F3F6',
  },
  headerBar: {
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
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
    textAlign: 'center',
  },
  headerSpacer: {
    width: 36,
    height: 36,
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
  filterStrip: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 3,
    marginHorizontal: 18,
    marginBottom: 14,
  },
  filterChip: {
    flexGrow: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 9.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: '#ffffff',
  },
  filterChipText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748b',
    letterSpacing: -0.1,
  },
  filterChipTextActive: {
    fontWeight: '600',
    color: '#0f172a',
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  /* ── Credit Card Bill Reminders Row Carousel ── */
  ccCarouselSection: {
    marginBottom: 24,
  },
  ccSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  ccTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ccSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.9,
  },
  ccCarouselContent: {
    alignItems: 'center',
  },
  ccPageSlide: {
    paddingHorizontal: 4,
  },
  ccBiggerBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  ccBoxTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  ccBankTagGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ccBankMedallion: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ccBankImg: {
    width: 24,
    height: 24,
  },
  ccTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  ccTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#09090B',
  },
  ccTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  ccTimeText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  ccBoxTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#09090B',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  ccBoxDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
    marginBottom: 16,
  },
  ccBoxFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  ccPayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    backgroundColor: '#09090B',
  },
  ccPayBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  ccDotsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  ccDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
  },
  ccDotActive: {
    width: 18,
    backgroundColor: '#09090B',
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
  bankImg: {
    width: 28,
    height: 28,
  },
  coinImg: {
    width: 28,
    height: 28,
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
  rowTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  newTagBadge: {
    backgroundColor: '#09090B',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  newTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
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
