import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  Easing,
  Modal,
  Platform,
  StatusBar,
  Vibration,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle, Line, Polyline } from 'react-native-svg';
import { useNotifications, NotificationItem } from '@/context/NotificationContext';

export type { NotificationItem };

const { width: WIN_WIDTH } = Dimensions.get('window');
const SCREEN_WIDTH = Math.min(WIN_WIDTH || 390, 440);
const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface NotificationsScreenProps {
  visible?: boolean;
  onClose?: () => void;
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    category: 'bills',
    title: 'Upcoming Bill Due',
    time: '10m ago',
    desc: 'HDFC Regalia bill of ₹45,230.50 is due in 4 days (19 Sep). Pay today to unlock 450 CI coins.',
    read: false,
  },
  {
    id: 'n2',
    category: 'rewards',
    title: '1,250 CI Points Credited',
    time: '2h ago',
    desc: 'Your rewards from the recent luxury dining transaction have been credited to your wallet.',
    read: false,
  },
  {
    id: 'n3',
    category: 'security',
    title: 'Security Verified',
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
  },
  {
    id: 'n5',
    category: 'bills',
    title: 'Payment Received: SBI Card',
    time: '2d ago',
    desc: '₹19,800.00 bill settlement successfully processed via UPI.',
    read: true,
  },
];

/* ── Custom Animated Purple Toggle Switch matching exact Profile Menu design ── */
interface CustomPurpleSwitchProps {
  value: boolean;
  onValueChange: (v: boolean) => void;
}

const CustomPurpleSwitch: React.FC<CustomPurpleSwitchProps> = ({ value, onValueChange }) => {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: value ? 1 : 0,
      duration: 220,
      easing: CUBIC_BEZIER,
      useNativeDriver: false,
    }).start();
  }, [value]);

  const trackBg = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#e2e8f0', '#9333ea'],
  });

  const thumbTranslateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 22],
  });

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onValueChange(!value)}
      style={styles.switchTouchWrap}
    >
      <Animated.View style={[styles.switchTrack, { backgroundColor: trackBg }]}>
        <Animated.View
          style={[
            styles.switchThumb,
            {
              transform: [{ translateX: thumbTranslateX }],
            },
          ]}
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

export default function NotificationsScreen({
  visible = true,
  onClose,
  onNavigate,
  onBack,
}: NotificationsScreenProps) {
  const insets = useSafeAreaInsets();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'bills' | 'rewards' | 'security'>('all');
  
  const {
    notifications,
    unreadCount,
    hasUnread,
    preferences,
    markAllRead: contextMarkAllRead,
    markAsRead,
    updatePreferences,
  } = useNotifications();

  // Slide-in from Right Animation (0 immediately for standalone, animated for modal)
  const isModal = Boolean(onClose);
  const slideAnim = useRef(new Animated.Value(isModal ? SCREEN_WIDTH : 0)).current;
  const backdropAnim = useRef(new Animated.Value(isModal ? 0 : 1)).current;

  useEffect(() => {
    if (!isModal) {
      slideAnim.setValue(0);
      backdropAnim.setValue(1);
      return;
    }

    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 340,
          easing: CUBIC_BEZIER,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 300,
          easing: CUBIC_BEZIER,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_WIDTH,
          duration: 260,
          easing: Easing.bezier(0.25, 1, 0.5, 1),
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, isModal]);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_WIDTH,
        duration: 300,
        easing: Easing.bezier(0.25, 1, 0.5, 1),
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose?.();
      onBack?.();
    });
  };

  const handleMarkAllRead = () => {
    try {
      Vibration.vibrate(12);
    } catch (e) {}
    contextMarkAllRead();
  };

  const filteredNotifications = notifications.filter((item) => {
    if (selectedFilter === 'all') return true;
    return item.category === selectedFilter;
  });

  const renderIcon = (category: string) => {
    switch (category) {
      case 'bills':
        return (
          <View style={styles.itemIconBox}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </Svg>
          </View>
        );
      case 'rewards':
        return (
          <View style={styles.itemIconBox}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="12" cy="12" r="10" />
              <Polyline points="9 12 11 14 15 10" />
            </Svg>
          </View>
        );
      case 'security':
        return (
          <View style={styles.itemIconBox}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </Svg>
          </View>
        );
      default:
        return (
          <View style={styles.itemIconBox}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="12" cy="12" r="10" />
              <Polyline points="12 6 12 12 16 14" />
            </Svg>
          </View>
        );
    }
  };

  const content = (
    <Animated.View
      style={[
        styles.drawerContainer,
        {
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      {/* Ambient Soft Purple Radial Highlight */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 320,
        }}
      >
        <LinearGradient
          colors={['rgba(216, 180, 254, 0.22)', 'rgba(255, 255, 255, 0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* ── Fixed Top Navigation Bar (Clean White Theme) ── */}
      <View style={[styles.headerBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 18) }]}>
        <View style={styles.headerInner}>
          <Text style={styles.headerTitle}>Notifications</Text>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={handleDismiss}
            activeOpacity={0.75}
            accessibilityLabel="Close"
          >
            <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Line x1="18" y1="6" x2="6" y2="18" />
              <Line x1="6" y1="6" x2="18" y2="18" />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollBody}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Minimal Light Filter Tabs Row ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterTabsRow}
          contentContainerStyle={styles.filterTabsContent}
        >
          <TouchableOpacity
            style={[styles.filterTabBtn, selectedFilter === 'all' && styles.filterTabBtnActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedFilter('all')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'all' && styles.filterTabTextActive]}>
              All
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTabBtn, selectedFilter === 'bills' && styles.filterTabBtnActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedFilter('bills')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'bills' && styles.filterTabTextActive]}>
              Bills &amp; Due
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTabBtn, selectedFilter === 'rewards' && styles.filterTabBtnActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedFilter('rewards')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'rewards' && styles.filterTabTextActive]}>
              Rewards
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterTabBtn, selectedFilter === 'security' && styles.filterTabBtnActive]}
            activeOpacity={0.8}
            onPress={() => setSelectedFilter('security')}
          >
            <Text style={[styles.filterTabText, selectedFilter === 'security' && styles.filterTabTextActive]}>
              Security
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* ── SEGMENT 1: ALERT PREFERENCES (WHITE THEME) ── */}
        <View style={styles.alertPrefCard}>
          <View style={styles.alertPrefHeader}>
            <Text style={styles.alertPrefTitle}>ALERT PREFERENCES</Text>
            <View style={styles.liveControlsBadge}>
              <Text style={styles.liveControlsText}>Live Controls</Text>
            </View>
          </View>

          {/* Toggle 1: Bill Reminders */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleTextCol}>
              <Text style={styles.toggleMainTitle}>Bill Reminders</Text>
              <Text style={styles.toggleSubtitle}>
                Alerts for upcoming due dates &amp; payment receipts
              </Text>
            </View>
            <CustomPurpleSwitch
              value={preferences.billReminders}
              onValueChange={(val) => updatePreferences({ billReminders: val })}
            />
          </View>

          {/* Toggle 2: Cikka Mall Updates */}
          <View style={styles.toggleDivider} />
          <View style={styles.toggleRow}>
            <View style={styles.toggleTextCol}>
              <Text style={styles.toggleMainTitle}>Cikka Mall Product Updates</Text>
              <Text style={styles.toggleSubtitle}>
                New luxury boutique arrivals, drops &amp; flash deals
              </Text>
            </View>
            <CustomPurpleSwitch
              value={preferences.mallUpdates}
              onValueChange={(val) => updatePreferences({ mallUpdates: val })}
            />
          </View>

          {/* Toggle 3: Campaign Offers */}
          <View style={styles.toggleDivider} />
          <View style={styles.toggleRow}>
            <View style={styles.toggleTextCol}>
              <Text style={styles.toggleMainTitle}>Campaign Offers</Text>
              <Text style={styles.toggleSubtitle}>
                Points accelerators, cashback boosts &amp; partner perks
              </Text>
            </View>
            <CustomPurpleSwitch
              value={preferences.campaignOffers}
              onValueChange={(val) => updatePreferences({ campaignOffers: val })}
            />
          </View>
        </View>

        {/* ── SEGMENT 2: RECENT NOTIFICATIONS FEED ── */}
        <View style={styles.feedHeaderRow}>
          <View style={styles.feedHeaderLeft}>
            <Text style={styles.feedHeaderTitle}>RECENT NOTIFICATIONS</Text>
            {unreadCount > 0 ? (
              <View style={styles.unreadCountBadge}>
                <Text style={styles.unreadCountBadgeText}>{unreadCount} New</Text>
              </View>
            ) : (
              <View style={styles.allReadBadge}>
                <Text style={styles.allReadBadgeText}>0 New</Text>
              </View>
            )}
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleMarkAllRead}
            disabled={!hasUnread}
          >
            <Text
              style={[
                styles.markAllReadText,
                !hasUnread && styles.markAllReadTextDisabled,
              ]}
            >
              {hasUnread ? 'Mark all as read' : 'All read'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Feed List */}
        <View style={styles.feedList}>
          {filteredNotifications.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.feedCard, !item.read && styles.feedCardUnread]}
              activeOpacity={0.88}
              onPress={() => {
                if (!item.read) {
                  markAsRead(item.id);
                }
                if (item.category === 'bills') onNavigate?.('pay');
                else if (item.category === 'rewards') onNavigate?.('rewards');
              }}
            >
              <View style={styles.itemIconWrapper}>
                {renderIcon(item.category)}
                {!item.read && <View style={styles.itemUnreadDotOnIcon} />}
              </View>
              <View style={styles.feedContentCol}>
                <View style={styles.feedCardTop}>
                  <View style={styles.feedCardTitleRow}>
                    <Text
                      style={[
                        styles.feedCardTitle,
                        !item.read && styles.feedCardTitleUnread,
                      ]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    {!item.read && <View style={styles.itemUnreadPillDot} />}
                  </View>
                  <Text style={styles.feedCardTime}>{item.time}</Text>
                </View>
                <Text style={styles.feedCardDesc}>{item.desc}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </Animated.View>
  );

  // If used as modal (inside HomeScreen or tabs)
  if (onClose) {
    return (
      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={handleDismiss}
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <Animated.View
            style={[
              styles.backdrop,
              {
                opacity: backdropAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.45],
                }),
              },
            ]}
          >
            <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={handleDismiss} />
          </Animated.View>
          {content}
        </View>
      </Modal>
    );
  }

  // Standalone screen route
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  drawerContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: -8, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 25,
  },
  headerBar: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    zIndex: 20,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  filterTabsRow: {
    marginBottom: 14,
  },
  filterTabsContent: {
    gap: 6,
    paddingRight: 10,
  },
  filterTabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterTabBtnActive: {
    backgroundColor: '#09090b',
    borderColor: '#09090b',
  },
  filterTabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: -0.1,
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  alertPrefCard: {
    borderRadius: 24,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  alertPrefHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 6,
  },
  alertPrefTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  liveControlsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  liveControlsText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1e293b',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    gap: 12,
  },
  toggleDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 2,
  },
  toggleTextCol: {
    flex: 1,
  },
  toggleMainTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
    lineHeight: 18,
  },
  toggleSubtitle: {
    fontSize: 11.5,
    color: '#64748b',
    lineHeight: 16,
    marginTop: 2,
    fontWeight: '500',
  },
  /* ── Custom Switch Styles ── */
  switchTouchWrap: {
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  switchTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  feedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingTop: 4,
    paddingHorizontal: 2,
  },
  feedHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  unreadCountBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#f3e8ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  unreadCountBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#9333ea',
  },
  allReadBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  allReadBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94a3b8',
  },
  markAllReadText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7c3aed',
  },
  markAllReadTextDisabled: {
    color: '#94a3b8',
    opacity: 0.7,
  },
  feedList: {
    gap: 10,
  },
  feedCard: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  feedCardUnread: {
    borderColor: '#d8b4fe',
    shadowColor: '#9333ea',
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  itemIconWrapper: {
    position: 'relative',
    width: 24,
    height: 24,
  },
  itemUnreadDotOnIcon: {
    position: 'absolute',
    top: -1,
    right: -2,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#9333ea',
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  itemIconBox: {
    width: 24,
    height: 24,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedContentCol: {
    flex: 1,
  },
  feedCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 2,
  },
  feedCardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  feedCardTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
    flexShrink: 1,
  },
  feedCardTitleUnread: {
    fontWeight: '700',
    color: '#0f172a',
  },
  itemUnreadPillDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
    backgroundColor: '#9333ea',
    shadowColor: '#9333ea',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 3,
  },
  feedCardTime: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
  },
  feedCardDesc: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    fontWeight: '500',
  },
});
