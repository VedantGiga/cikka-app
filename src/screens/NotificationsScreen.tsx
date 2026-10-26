import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  Modal,
  Platform,
  StatusBar,
  Image,
  BackHandler,
  Vibration,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon } from '@/components/CikkaComponents';
import { useNotifications } from '@/context/NotificationContext';

export interface NotificationsScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

const BANK_LOGOS: Record<string, any> = {
  hdfc: require('../../assets/images/banks/hdfc.png'),
  sbi: require('../../assets/images/banks/sbi.png'),
  icici: require('../../assets/images/banks/icici.png'),
  axis: require('../../assets/images/banks/axis.png'),
  amex: require('../../assets/images/banks/amex.png'),
  kotak: require('../../assets/images/banks/kotak.png'),
};

const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');

interface NotificationItem {
  id: string;
  category: 'bills' | 'rewards' | 'security';
  title: string;
  time: string;
  desc: string;
  read: boolean;
  actionText?: string;
  actionScreen?: string;
  image?: any;
  imageFit?: 'contain' | 'cover';
  imageType?: 'bank' | 'coin' | 'product';
}


const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    category: 'bills',
    title: 'Upcoming Bill Due',
    time: '10m ago',
    desc: 'HDFC Regalia bill of ₹45,230.50 is due in 4 days. Pay today to unlock 450 CI coins.',
    read: false,
    actionText: 'Pay bill',
    actionScreen: 'pay',
    image: BANK_LOGOS.hdfc,
    imageFit: 'contain',
    imageType: 'bank',
  },
  {
    id: 'n2',
    category: 'rewards',
    title: '1,250 CI Points Credited',
    time: '2h ago',
    desc: 'Your rewards from recent luxury dining transaction have been credited to your wallet.',
    read: false,
    actionText: 'View wallet',
    actionScreen: 'rewards',
    image: CI_COIN_IMAGE,
    imageType: 'coin',
  },
  {
    id: 'n3',
    category: 'security',
    title: 'Bank Verification Channel Active',
    time: 'Yesterday',
    desc: '256-bit bank encrypted card verification channel is active and protected.',
    read: true,
  },
  {
    id: 'n4',
    category: 'rewards',
    title: 'Exclusive Access: iPhone 16 Pro',
    time: '1d ago',
    desc: 'Pre-reserve on Cikka Mall with 0% EMI and 5X CI coin multipliers.',
    read: true,
    actionText: 'Explore',
    actionScreen: 'mall',
    image: { uri: 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800&q=80' },
    imageFit: 'cover',
    imageType: 'product',
  },
  {
    id: 'n5',
    category: 'bills',
    title: 'Payment Received: SBI Card',
    time: '2d ago',
    desc: '₹19,800.00 bill settlement successfully processed via UPI.',
    read: true,
    image: BANK_LOGOS.sbi,
    imageFit: 'contain',
    imageType: 'bank',
  },
  {
    id: 'n6',
    category: 'bills',
    title: 'ICICI Coral Statement Ready',
    time: '3d ago',
    desc: 'Statement of ₹14,250.00 for billing cycle ending Oct 20 is ready for review.',
    read: true,
    actionText: 'Pay bill',
    actionScreen: 'pay',
    image: BANK_LOGOS.icici,
    imageFit: 'contain',
    imageType: 'bank',
  },
  {
    id: 'n7',
    category: 'rewards',
    title: 'Bonus 500 CI Points Unlocked',
    time: '4d ago',
    desc: 'Weekly milestone achieved! 500 CI coins added to your reward balance.',
    read: true,
    actionText: 'View wallet',
    actionScreen: 'rewards',
    image: CI_COIN_IMAGE,
    imageType: 'coin',
  },
  {
    id: 'n8',
    category: 'rewards',
    title: 'Early Access: Sony WH-1000XM5',
    time: '5d ago',
    desc: 'Members get 12X CI points on premium audio gear this weekend.',
    read: true,
    actionText: 'Explore',
    actionScreen: 'mall',
    image: { uri: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80' },
    imageFit: 'cover',
    imageType: 'product',
  },
];

/* ── Minimalist Monochromatic Switch ── */
interface MinimalSwitchProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
}

const MinimalSwitch: React.FC<MinimalSwitchProps> = ({ value, onValueChange }) => {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 180,
      easing: Easing.bezier(0.2, 0, 0, 1),
      useNativeDriver: true,
    }).start();
  }, [value]);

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
      <View style={[styles.switchTrack, { backgroundColor: '#E2E8F0', position: 'relative', overflow: 'hidden' }]}>
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            { backgroundColor: '#0F172A', borderRadius: 11, opacity: anim },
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

export default function NotificationsScreen({
  onNavigate,
  onBack,
}: NotificationsScreenProps) {
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'bills' | 'rewards' | 'security'>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [billReminders, setBillReminders] = useState(true);
  const [mallUpdates, setMallUpdates] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);
  const [showPreferences, setShowPreferences] = useState(false);

  const { markAllRead: contextMarkAllRead, markAsRead: contextMarkAsRead, markNotificationsViewed } = useNotifications();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      onNavigate?.('home');
    }
  };

  // Clear unread purple dot when entering notifications page
  useEffect(() => {
    markNotificationsViewed();
  }, [markNotificationsViewed]);

  // Hardware back button routing back to Home
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => backHandler.remove();
  }, [onBack, onNavigate]);

  const markAllRead = () => {
    try {
      Vibration.vibrate(12);
    } catch (_) {}
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      contextMarkAllRead?.();
    } catch (_) {}
  };

  const handleNotificationClick = (item: NotificationItem) => {
    try {
      contextMarkAsRead?.(item.id);
    } catch (_) {}
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );
    if (item.actionScreen) {
      onNavigate?.(item.actionScreen);
    }
  };

  const filteredNotifications = notifications.filter((item) => {
    if (selectedFilter === 'all') return true;
    return item.category === selectedFilter;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'bills':
        return 'Receipt';
      case 'rewards':
        return 'Sparkles';
      case 'security':
        return 'ShieldCheck';
      default:
        return 'Bell';
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* ── Fixed Clean Top Navigation Bar ── */}
      <View
        style={[
          styles.headerBar,
          { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 14) },
        ]}
      >
        <View style={styles.headerInner}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={handleBack}
              activeOpacity={0.7}
              accessibilityLabel="Back"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <CikkaIcon name="ArrowLeft" size={20} color="#0F172A" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.unreadCountPill}>
                <Text style={styles.unreadCountText}>{unreadCount}</Text>
              </View>
            )}
          </View>

          <View style={styles.headerRight}>
            {unreadCount > 0 && (
              <TouchableOpacity
                onPress={markAllRead}
                activeOpacity={0.7}
                style={styles.markReadBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.markReadText}>Mark all read</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.prefIconBtn}
              onPress={() => setShowPreferences(true)}
              activeOpacity={0.7}
              accessibilityLabel="Settings"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <CikkaIcon name="Sliders" size={17} color="#475569" />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Monochromatic Filter Tabs (No Loud Colors) ── */}
        <View style={styles.filterBar}>
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'bills', label: 'Bills' },
              { id: 'rewards', label: 'Rewards' },
              { id: 'security', label: 'Security' },
            ] as const
          ).map((tab) => {
            const isActive = selectedFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                activeOpacity={0.8}
                onPress={() => setSelectedFilter(tab.id)}
              >
                <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ── Minimalist Clean List (Zero Boxes) ── */}
      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {filteredNotifications.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <CikkaIcon name="Inbox" size={24} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>No notifications</Text>
            <Text style={styles.emptySubtitle}>
              {selectedFilter === 'all'
                ? "You're all caught up with your updates."
                : `No ${selectedFilter} notifications right now.`}
            </Text>
            {selectedFilter !== 'all' && (
              <TouchableOpacity
                style={styles.emptyResetBtn}
                onPress={() => setSelectedFilter('all')}
                activeOpacity={0.8}
              >
                <Text style={styles.emptyResetText}>View all</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.feedList}>
            {filteredNotifications.map((item, index) => (
              <React.Fragment key={item.id}>
                <TouchableOpacity
                  style={[styles.notifRow, !item.read && styles.notifRowUnread]}
                  activeOpacity={0.65}
                  onPress={() => handleNotificationClick(item)}
                >
                  {/* Clean Monochromatic Avatar / Logo / Photo Badge */}
                  <View style={styles.avatarWrap}>
                    {item.image ? (
                      <Image
                        source={item.image}
                        style={
                          item.imageType === 'coin'
                            ? styles.coinLogoImg
                            : item.imageType === 'bank' || item.imageFit === 'contain'
                            ? styles.bankLogoImg
                            : styles.avatarCoverImg
                        }
                        resizeMode={
                          item.imageType === 'coin' || item.imageType === 'bank' || item.imageFit === 'contain'
                            ? 'contain'
                            : 'cover'
                        }
                      />
                    ) : (
                      <View style={styles.neutralIconCircle}>
                        <CikkaIcon
                          name={getCategoryIcon(item.category)}
                          size={16}
                          color="#0F172A"
                        />
                      </View>
                    )}
                  </View>

                  {/* Notification Content */}
                  <View style={styles.notifContent}>
                    <View style={styles.notifTopRow}>
                      <View style={styles.titleGroup}>
                        <Text
                          style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        {!item.read && <View style={styles.unreadDot} />}
                      </View>
                      <Text style={styles.notifTime}>{item.time}</Text>
                    </View>

                    <Text style={styles.notifDesc} numberOfLines={2}>
                      {item.desc}
                    </Text>

                    {item.actionText ? (
                      <View style={styles.actionRow}>
                        <Text style={styles.actionText}>{item.actionText}</Text>
                        <CikkaIcon name="ChevronRight" size={13} color="#0F172A" />
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>

                {index < filteredNotifications.length - 1 && <View style={styles.rowDivider} />}
              </React.Fragment>
            ))}
          </View>
        )}

        {/* Minimal Footer Preferences Link */}
        <View style={styles.footerWrap}>
          <TouchableOpacity
            style={styles.footerLink}
            onPress={() => setShowPreferences(true)}
            activeOpacity={0.7}
          >
            <CikkaIcon name="Sliders" size={13} color="#94A3B8" />
            <Text style={styles.footerLinkText}>Notification preferences</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ── Discreet Preferences Sheet ── */}
      <Modal
        visible={showPreferences}
        transparent
        animationType="fade"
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

          <View style={styles.prefSheet}>
            <View style={styles.prefHeader}>
              <View>
                <Text style={styles.prefTitle}>Preferences</Text>
                <Text style={styles.prefSubtitle}>Manage your notifications</Text>
              </View>
              <TouchableOpacity
                style={styles.prefCloseBtn}
                onPress={() => setShowPreferences(false)}
                activeOpacity={0.7}
              >
                <CikkaIcon name="X" size={16} color="#0F172A" />
              </TouchableOpacity>
            </View>

            <View style={styles.prefList}>
              <View style={styles.prefItem}>
                <View style={styles.prefTextCol}>
                  <Text style={styles.prefItemTitle}>Bill Due Reminders</Text>
                  <Text style={styles.prefItemDesc}>Settlement deadlines and payment updates</Text>
                </View>
                <MinimalSwitch value={billReminders} onValueChange={setBillReminders} />
              </View>

              <View style={styles.prefDivider} />

              <View style={styles.prefItem}>
                <View style={styles.prefTextCol}>
                  <Text style={styles.prefItemTitle}>Rewards & Offers</Text>
                  <Text style={styles.prefItemDesc}>Points multipliers and exclusive drops</Text>
                </View>
                <MinimalSwitch value={mallUpdates} onValueChange={setMallUpdates} />
              </View>

              <View style={styles.prefDivider} />

              <View style={styles.prefItem}>
                <View style={styles.prefTextCol}>
                  <Text style={styles.prefItemTitle}>Security Alerts</Text>
                  <Text style={styles.prefItemDesc}>Login verifications and account protections</Text>
                </View>
                <MinimalSwitch value={securityAlerts} onValueChange={setSecurityAlerts} />
              </View>
            </View>

            <TouchableOpacity
              style={styles.prefSaveBtn}
              onPress={() => setShowPreferences(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.prefSaveBtnText}>Done</Text>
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
    backgroundColor: '#FFFFFF',
  },

  /* ── Header ── */
  headerBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    zIndex: 10,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  unreadCountPill: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  unreadCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  markReadBtn: {
    paddingVertical: 4,
  },
  markReadText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  prefIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Monochromatic Filter Bar ── */
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  /* ── Body ── */
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },
  feedList: {},

  /* ── Minimalist List Row (Zero Boxes) ── */
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    gap: 14,
  },
  notifRowUnread: {
    backgroundColor: '#FAFAFA',
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  avatarWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  bankLogoImg: {
    width: 28,
    height: 28,
  },
  coinLogoImg: {
    width: 28,
    height: 28,
  },
  avatarCoverImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  neutralIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifContent: {
    flex: 1,
    gap: 3,
  },
  notifTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notifTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  notifTitleUnread: {
    fontWeight: '700',
    color: '#0F172A',
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0F172A',
  },
  notifTime: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
  },
  notifDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    fontWeight: '400',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 6,
  },
  actionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },

  /* ── Empty State ── */
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 90,
    gap: 8,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    maxWidth: 240,
    lineHeight: 18,
  },
  emptyResetBtn: {
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  emptyResetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },

  /* ── Footer ── */
  footerWrap: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  footerLinkText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
  },

  /* ── Preferences Modal ── */
  prefOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  prefBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
  },
  prefSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  prefHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  prefTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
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
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefList: {
    marginBottom: 24,
  },
  prefItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 16,
  },
  prefTextCol: {
    flex: 1,
  },
  prefItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  prefItemDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  prefDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  prefSaveBtn: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prefSaveBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  /* ── Minimal Switch ── */
  switchTouchWrap: {
    padding: 2,
  },
  switchTrack: {
    width: 38,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
});
