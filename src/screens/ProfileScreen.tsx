import '@/utils/applyGlobalFont';
import React, { useState, useRef, useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
  Modal,
  Platform,
  Alert,
  Animated,
  Dimensions,
  Easing,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle, Line, Polyline, Polygon } from 'react-native-svg';
import { useAuth } from '@/context/AuthContext';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CUBIC_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

export interface ProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function ProfileScreen({ onNavigate, onBack }: ProfileScreenProps) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const userName = user?.name || 'Sujal P';
  const userPhone = user?.phone ? `+91 ${user.phone}` : '+91 98765 43210';

  // Profile photo state
  const [photoUri, setPhotoUri] = useState<string | null>(
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80'
  );
  const [photoSheetVisible, setPhotoSheetVisible] = useState(false);

  // Detail drawer modal state
  const [detailModal, setDetailModal] = useState<{
    visible: boolean;
    title: string;
    desc: string;
    ctaText: string;
    onCta?: () => void;
  }>({
    visible: false,
    title: '',
    desc: '',
    ctaText: '',
  });

  // Slide-in from right animation
  const slideAnim = useRef(new Animated.Value(SCREEN_WIDTH)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 380,
      easing: CUBIC_BEZIER,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleDismiss = () => {
    Animated.timing(slideAnim, {
      toValue: SCREEN_WIDTH,
      duration: 300,
      easing: Easing.bezier(0.25, 1, 0.5, 1),
      useNativeDriver: true,
    }).start(() => {
      onBack?.();
    });
  };

  const openDetail = (
    title: string,
    desc: string,
    ctaText = 'Continue',
    onCta?: () => void
  ) => {
    setDetailModal({
      visible: true,
      title,
      desc,
      ctaText,
      onCta,
    });
  };

  const closeDetail = () => {
    setDetailModal((prev) => ({ ...prev, visible: false }));
  };

  const handleProfileItem = (itemKey: string) => {
    if (itemKey === 'Upgrade') {
      openDetail(
        'Cikka Pro Membership',
        'Unlock zero-forex markup on international transactions, unlimited complimentary domestic & international airport lounge visits, and 5X CI coin point accelerators on all bill settlements.',
        'Activate Pro (Complimentary)',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '✓ Pro Membership Active!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'Cards') {
      handleDismiss();
      setTimeout(() => onNavigate?.('add-card'), 200);
    } else if (itemKey === 'Rewards') {
      handleDismiss();
      setTimeout(() => onNavigate?.('rewards'), 200);
    } else if (itemKey === 'Orders') {
      handleDismiss();
      setTimeout(() => onNavigate?.('mall'), 200);
    } else if (itemKey === 'Wishlist') {
      openDetail(
        'Luxury Wishlist',
        'Your saved privileges for Apple Store, Dyson, Emirates and Taj Hotels are bookmarked. When point multipliers or instant statement credits activate, you will receive real-time notifications.',
        'Browse Cikka Mall Deals',
        () => {
          closeDetail();
          handleDismiss();
          setTimeout(() => onNavigate?.('mall'), 200);
        }
      );
    } else if (itemKey === 'History') {
      openDetail(
        'Payment History',
        'Review your cleared credit card statements, settlement receipts, and reward redemption ledger. All records are securely archived with 256-bit encryption.',
        'View In Cikka Pay',
        () => {
          closeDetail();
          handleDismiss();
          setTimeout(() => onNavigate?.('pay'), 200);
        }
      );
    } else if (itemKey === 'BankAccounts') {
      openDetail(
        'Bank Accounts & AutoPay',
        'Your linked HDFC Bank and ICICI Bank accounts are verified for 1-click bill settlement. AutoPay is active with zero-penalty auto-debit protection on your scheduled dates.',
        'Manage Linked Accounts',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '✓ Bank Accounts Verified!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'Statements') {
      openDetail(
        'Statements & Tax Invoices',
        'Access your verified monthly billing summaries, transaction fee tax breakdowns, and official GST invoices certified for private wealth and corporate filings.',
        'Download Latest Statement (PDF)',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '✓ Statement Downloaded!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'Referrals') {
      openDetail(
        'Referrals & Earn',
        'Share your VIP invite code CIKKA-VIP with fellow credit card holders. Both of you receive 500 CI Coins (₹500 value) upon their first bill payment.',
        'Copy VIP Invite Link',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '✓ Copied to Clipboard!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'Notifications') {
      handleDismiss();
      setTimeout(() => onNavigate?.('notifications'), 200);
    } else if (itemKey === 'Security') {
      openDetail(
        'Security & App Lock',
        'Your Cikka profile is protected by hardware biometric authentication (Face ID / Touch ID), 4-digit numeric PIN, and end-to-end 256-bit institutional encryption.',
        'Configure Biometric Lock',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '✓ Biometrics Verified & Active!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'Addresses') {
      openDetail(
        'Delivery Addresses',
        'Default luxury shipping destinations for your Cikka Mall boutique orders and exclusive welcome metal card courier dispatches.',
        'Update Shipping Address',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '✓ Address Saved!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'RateUs') {
      openDetail(
        'Rate Cikka on App Store',
        'Your experience shapes our craftsmanship. If you enjoy seamless bill tracking and luxury reward redemption, please leave us a 5-star rating on the App Store.',
        'Submit 5-Star Rating ★★★★★',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: '★ Thank You For Your Support!',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'Support') {
      openDetail(
        '24/7 Luxury Concierge',
        'Our private client banking concierge is standing by around the clock. Whether you have billing inquiries, card linking verification, or miles transfers, we are here to assist.',
        'Start Encrypted Live Chat',
        () => {
          setDetailModal((prev) => ({
            ...prev,
            ctaText: 'Connecting to Private Concierge...',
          }));
          setTimeout(() => closeDetail(), 1200);
        }
      );
    } else if (itemKey === 'About') {
      openDetail(
        'About Cikka',
        'Cikka is India’s premier luxury credit card bill payment platform. Designed with obsidian minimalism, institutional-grade security, and 1:1 air miles redemption partners including Singapore Airlines and Air India.',
        'Back to Profile',
        () => closeDetail()
      );
    } else if (itemKey === 'Terms') {
      openDetail(
        'Privacy Policy & Terms',
        'All credit card bill payments and tokenized account data are governed in strict accordance with Reserve Bank of India (RBI) directions. Sensitive data is protected via 256-bit AES encryption with zero storage of CVVs or banking PINs.',
        'I Understand',
        () => closeDetail()
      );
    } else if (itemKey === 'Logout') {
      Alert.alert(
        'Sign Out of Cikka',
        'Are you sure you want to sign out of your account?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Sign Out',
            style: 'destructive',
            onPress: async () => {
              await logout();
              onNavigate?.('auth');
            },
          },
        ]
      );
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* ── Fixed Top Navigation Bar (Clean White Theme) ── */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? 24 : 18) }]}>
        <Text style={styles.brandLogo}>cikka</Text>
        <TouchableOpacity
          onPress={handleDismiss}
          style={styles.closeCircleBtn}
          activeOpacity={0.7}
          accessibilityLabel="Close Profile"
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#334155" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="18" y1="6" x2="6" y2="18" />
            <Line x1="6" y1="6" x2="18" y2="18" />
          </Svg>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── User Avatar & Identity (Increased Size) ── */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarRing}
            onPress={() => setPhotoSheetVisible(true)}
            activeOpacity={0.85}
          >
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarInner}>
                <Text style={styles.avatarInitials}>
                  {userName
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <Circle cx="12" cy="13" r="4" />
              </Svg>
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{userName}</Text>
          <Text style={styles.userPhone}>{userPhone}</Text>
        </View>

        {/* ── Feature / Membership Card Banner: Upgrade to Pro (Increased Size) ── */}
        <View style={styles.proBanner}>
          <LinearGradient
            colors={['#09090b', '#24103a', '#0d0717']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.proTitle}>Upgrade to Pro</Text>
            <Text style={styles.proSubtitle}>
              Unlock zero-forex markup, airport lounge &amp; 5X rewards
            </Text>
          </View>
          <TouchableOpacity
            style={styles.proBtn}
            onPress={() => handleProfileItem('Upgrade')}
            activeOpacity={0.8}
          >
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Circle cx="12" cy="12" r="10" />
              <Polyline points="12 8 8 12 12 16" />
              <Line x1="16" y1="12" x2="8" y2="12" />
            </Svg>
            <Text style={styles.proBtnText}>Upgrade</Text>
          </TouchableOpacity>
        </View>

        {/* ─── SECTION 1: PAYMENTS & CARDS ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>PAYMENTS &amp; CARDS</Text>
        </View>
        <View style={styles.menuGroup}>
          {/* 1. Cards */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Cards')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="2" y="7" width="18" height="13" rx="2.5" />
                <Path d="M6 4h14a2 2 0 0 1 2 2v10" />
                <Line x1="2" y1="12" x2="20" y2="12" />
              </Svg>
              <Text style={styles.menuTitle}>Cards</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>2 Linked</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 2. Payment History */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('History')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Circle cx="12" cy="12" r="9" />
                <Polyline points="12 7 12 12 15 15" />
              </Svg>
              <Text style={styles.menuTitle}>Payment History</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Recent Receipts</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 3. Bank Accounts & AutoPay */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('BankAccounts')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="3" y1="21" x2="21" y2="21" />
                <Line x1="3" y1="10" x2="21" y2="10" />
                <Polyline points="5 6 12 3 19 6" />
                <Line x1="4" y1="10" x2="4" y2="21" />
                <Line x1="20" y1="10" x2="20" y2="21" />
                <Line x1="8" y1="14" x2="8" y2="17" />
                <Line x1="12" y1="14" x2="12" y2="17" />
                <Line x1="16" y1="14" x2="16" y2="17" />
              </Svg>
              <Text style={styles.menuTitle}>Bank Accounts &amp; AutoPay</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>HDFC, ICICI</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 4. Statements & Tax Invoices */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Statements')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <Polyline points="14 2 14 8 20 8" />
                <Line x1="16" y1="13" x2="8" y2="13" />
                <Line x1="16" y1="17" x2="8" y2="17" />
                <Polyline points="10 9 9 9 8 9" />
              </Svg>
              <Text style={styles.menuTitle}>Statements &amp; Tax Invoices</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Monthly PDF</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── SECTION 2: REWARDS & PRIVILEGES ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>REWARDS &amp; PRIVILEGES</Text>
        </View>
        <View style={styles.menuGroup}>
          {/* 1. Rewards */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Rewards')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="3" y="8" width="18" height="4" rx="1" />
                <Path d="M12 8v13" />
                <Path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                <Path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 4.8 0 0 1 12 8a4.8 4.8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
              </Svg>
              <Text style={styles.menuTitle}>CI Rewards Ledger</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.rewardCoinsText}>14,850 CI</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 2. Orders */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Orders')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <Line x1="3" y1="6" x2="21" y2="6" />
                <Path d="M16 10a4 4 0 0 1-8 0" />
              </Svg>
              <Text style={styles.menuTitle}>Orders</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Mall Purchases</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 3. Luxury Wishlist */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Wishlist')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </Svg>
              <Text style={styles.menuTitle}>Luxury Wishlist</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Saved Deals</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 4. Referrals and Earn */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Referrals')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <Circle cx="9" cy="7" r="4" />
                <Line x1="19" y1="8" x2="19" y2="14" />
                <Line x1="22" y1="11" x2="16" y2="11" />
              </Svg>
              <Text style={styles.menuTitle}>Referrals &amp; Earn</Text>
            </View>
            <View style={styles.menuRight}>
              <View style={styles.earnBadge}>
                <Text style={styles.earnBadgeText}>Earn ₹500</Text>
              </View>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── SECTION 3: PREFERENCES & SECURITY ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>PREFERENCES &amp; SECURITY</Text>
        </View>
        <View style={styles.menuGroup}>
          {/* 1. Notifications */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Notifications')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <Path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </Svg>
              <Text style={styles.menuTitle}>Notifications &amp; Reminders</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Due Alerts</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 2. Security & App Lock */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Security')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </Svg>
              <Text style={styles.menuTitle}>Security &amp; App Lock</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Face ID / PIN</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 3. Delivery Addresses */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Addresses')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <Circle cx="12" cy="10" r="3" />
              </Svg>
              <Text style={styles.menuTitle}>Delivery Addresses</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Home &amp; Office</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── SECTION 4: FEEDBACK ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>FEEDBACK</Text>
        </View>
        <View style={styles.menuGroup}>
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('RateUs')}
          >
            <View style={styles.menuLeft}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </Svg>
              <Text style={styles.menuTitle}>Rate Cikka</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.starText}>★★★★★</Text>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Polyline points="9 18 15 12 9 6" />
              </Svg>
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── SUPPORT & PLATFORM (THE THREE TOGGLES) ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>SUPPORT &amp; PLATFORM</Text>
        </View>
        <View style={styles.bigThreeRow}>
          {/* 1. Support */}
          <TouchableOpacity
            style={styles.bigCard}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Support')}
          >
            <View style={styles.bigCardIconWrap}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M18 10a6 6 0 0 0-12 0v8h3v-6H7v-2a5 5 0 0 1 10 0v2h-2v6h3v-8z" />
                <Path d="M9 18h6" />
              </Svg>
            </View>
            <Text style={styles.bigCardTitle}>Support</Text>
            <Text style={styles.bigCardSub}>24/7 Concierge</Text>
          </TouchableOpacity>

          {/* 2. About Cikka */}
          <TouchableOpacity
            style={styles.bigCard}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('About')}
          >
            <View style={styles.bigCardIconWrap}>
              <Svg viewBox="71 66 360 360" width={22} height={22} fill="#7c3aed">
                <Polygon points="285,106 413,106 289,241 223,241 223,173" />
                <Polygon points="89,242 222,242 299,319 299,385 232,385" />
                <Circle cx="166" cy="192" r="28.5" />
              </Svg>
            </View>
            <Text style={styles.bigCardTitle}>About Cikka</Text>
            <Text style={styles.bigCardSub}>The Platform</Text>
          </TouchableOpacity>

          {/* 3. Privacy Policy & Terms */}
          <TouchableOpacity
            style={styles.bigCard}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Terms')}
          >
            <View style={styles.bigCardIconWrap}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={1.85} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </Svg>
            </View>
            <Text style={styles.bigCardTitle}>Privacy &amp; Terms</Text>
            <Text style={styles.bigCardSub}>RBI &amp; Legal</Text>
          </TouchableOpacity>
        </View>

        {/* ── Sign Out Button ── */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={() => handleProfileItem('Logout')}
          activeOpacity={0.75}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <Polyline points="16 17 21 12 16 7" />
            <Line x1="21" y1="12" x2="9" y2="12" />
          </Svg>
          <Text style={styles.signOutText}>Sign Out of Cikka</Text>
        </TouchableOpacity>

        {/* Footer Version */}
        <Text style={styles.versionText}>Version 1.0.0</Text>
      </ScrollView>

      {/* ── Profile Photo Action Sheet Drawer ── */}
      <Modal
        visible={photoSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPhotoSheetVisible(false)}
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <CikkaBlurBackdrop onPress={() => setPhotoSheetVisible(false)} />
          <View style={styles.photoSheetContainer}>
            <View style={styles.photoSheetHeader}>
              <View>
                <Text style={styles.photoSheetTitle}>Profile Photo</Text>
                <Text style={styles.photoSheetSubtitle}>Manage your display picture</Text>
              </View>
              <TouchableOpacity
                onPress={() => setPhotoSheetVisible(false)}
                style={styles.closeCircleBtn}
              >
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            <View style={styles.photoOptionsList}>
              <TouchableOpacity
                style={styles.photoOptionRow}
                activeOpacity={0.7}
                onPress={() => {
                  setPhotoSheetVisible(false);
                  Alert.alert('Upload Photo', 'Accessing photo library...');
                }}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <Circle cx="8.5" cy="8.5" r="1.5" />
                  <Polyline points="21 15 16 10 5 21" />
                </Svg>
                <Text style={styles.photoOptionText}>Choose from Gallery</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.photoOptionRow}
                activeOpacity={0.7}
                onPress={() => {
                  setPhotoSheetVisible(false);
                  Alert.alert('Take Photo', 'Opening camera...');
                }}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <Circle cx="12" cy="13" r="4" />
                </Svg>
                <Text style={styles.photoOptionText}>Take Photo</Text>
              </TouchableOpacity>

              {photoUri && (
                <TouchableOpacity
                  style={styles.photoOptionRow}
                  activeOpacity={0.7}
                  onPress={() => {
                    setPhotoUri(null);
                    setPhotoSheetVisible(false);
                  }}
                >
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Polyline points="3 6 5 6 21 6" />
                    <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </Svg>
                  <Text style={[styles.photoOptionText, { color: '#ef4444' }]}>Remove Photo</Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.photoCancelBtn}
              onPress={() => setPhotoSheetVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.photoCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Interactive Profile Detail Drawer Modal ── */}
      <Modal
        visible={detailModal.visible}
        transparent
        animationType="slide"
        onRequestClose={closeDetail}
        statusBarTranslucent={true}
      >
        <View style={styles.modalOverlay}>
          <CikkaBlurBackdrop onPress={closeDetail} />
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{detailModal.title}</Text>
              <TouchableOpacity onPress={closeDetail} style={styles.closeCircleBtn}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>{detailModal.desc}</Text>
            <TouchableOpacity
              style={styles.modalCta}
              onPress={() => {
                if (detailModal.onCta) {
                  detailModal.onCta();
                } else {
                  closeDetail();
                }
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.modalCtaText}>{detailModal.ctaText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  topBar: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    zIndex: 10,
  },
  brandLogo: {
    fontSize: 22,
    fontWeight: '800',
    color: '#09090b',
    letterSpacing: -0.5,
  },
  closeCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 48,
    backgroundColor: '#ffffff',
  },

  /* ── User Avatar & Identity (Increased Size) ── */
  avatarSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#09090b',
    borderWidth: 2,
    borderColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarInner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#09090b',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#09090b',
    marginTop: 10,
    letterSpacing: -0.3,
  },
  userPhone: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },

  /* ── Pro Banner (Increased Size & Richer Layout) ── */
  proBanner: {
    borderRadius: 20,
    overflow: 'hidden',
    padding: 18,
    marginTop: 12,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(147, 51, 234, 0.35)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  proTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  proSubtitle: {
    fontSize: 12,
    color: '#e9d5ff',
    marginTop: 3,
    lineHeight: 17,
  },
  proBtn: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  proBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },

  /* ── Menu Section & Group ── */
  sectionHeader: {
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.8,
  },
  menuGroup: {
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e8edf6',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  menuTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0f172a',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  menuSubText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748b',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 46,
  },
  rewardCoinsText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d97706',
  },
  earnBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#f3e8ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  earnBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7e22ce',
  },
  starText: {
    fontSize: 12,
    color: '#f59e0b',
    fontWeight: '700',
  },

  /* ── Big Three Row (Support, About, Privacy) ── */
  bigThreeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
    marginBottom: 10,
  },
  bigCard: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1.2,
    borderColor: '#e8edf6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  bigCardIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  bigCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  bigCardSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
    textAlign: 'center',
  },

  /* ── Sign Out Button ── */
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    marginTop: 10,
  },
  signOutText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#ef4444',
  },
  versionText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },

  /* ── Modal Common ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  photoSheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 36,
  },
  photoSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  photoSheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  photoSheetSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  photoOptionsList: {
    paddingVertical: 12,
    gap: 6,
  },
  photoOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  photoOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  photoCancelBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  photoCancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },

  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalDesc: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 19,
    marginVertical: 16,
  },
  modalCta: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCtaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
});
