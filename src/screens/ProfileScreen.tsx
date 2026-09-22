import React, { useState } from 'react';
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
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import { CikkaLogo } from '@/components/auth/CikkaLogo';
import { useAuth } from '@/context/AuthContext';

export interface ProfileScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

export default function ProfileScreen({ onNavigate, onBack }: ProfileScreenProps) {
  const { user, logout } = useAuth();
  const userName = user?.name || 'Sujal P';
  const userPhone = user?.phone ? `+91 ${user.phone}` : '+91 98765 43210';
  const userEmail = user?.email || `${userName.toLowerCase().replace(/\s+/g, '.')}@cikka.luxury`;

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
    feedbackText?: string;
    onCta?: () => void;
  }>({
    visible: false,
    title: '',
    desc: '',
    ctaText: '',
  });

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
      feedbackText: undefined,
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
      onBack?.();
      onNavigate?.('add-card');
    } else if (itemKey === 'Rewards') {
      onBack?.();
      onNavigate?.('rewards');
    } else if (itemKey === 'Orders') {
      onBack?.();
      onNavigate?.('mall');
    } else if (itemKey === 'Wishlist') {
      openDetail(
        'Luxury Wishlist',
        'Your saved privileges for Apple Store, Dyson, Emirates and Taj Hotels are bookmarked. When point multipliers or instant statement credits activate, you will receive real-time notifications.',
        'Browse Cikka Mall Deals',
        () => {
          closeDetail();
          onBack?.();
          onNavigate?.('mall');
        }
      );
    } else if (itemKey === 'History') {
      openDetail(
        'Payment History',
        'Review your cleared credit card statements, settlement receipts, and reward redemption ledger. All records are securely archived with 256-bit encryption.',
        'View In Cikka Pay',
        () => {
          closeDetail();
          onBack?.();
          onNavigate?.('pay');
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
      onBack?.();
      onNavigate?.('notifications');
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
    <View style={styles.container}>
      {/* Fixed Top Navigation Bar (Clean White Theme) */}
      <View style={styles.topBar}>
        <Text style={styles.brandLogo}>cikka</Text>
        <TouchableOpacity
          onPress={onBack}
          style={styles.closeCircleBtn}
          activeOpacity={0.7}
          accessibilityLabel="Close Profile"
        >
          <CikkaIcon name="X" size={16} color="#334155" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Avatar & Identity */}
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
              <CikkaIcon name="Camera" size={12} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{userName}</Text>
          <Text style={styles.userPhone}>{userPhone}</Text>
        </View>

        {/* Feature / Membership Card Banner: Upgrade to Pro */}
        <View style={styles.proBanner}>
          <LinearGradient
            colors={['#0f172a', '#3b0764', '#0f172a']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={{ flex: 1, paddingRight: 10 }}>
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
            <CikkaIcon name="ChevronRight" size={14} color="#ffffff" />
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
              <CikkaIcon name="CreditCard" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Cards</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>2 Linked</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="History" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Payment History</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Recent Receipts</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="Building2" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Bank Accounts &amp; AutoPay</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>HDFC, ICICI</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="FileText" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Statements &amp; Tax Invoices</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Monthly PDF</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── SECTION 2: REWARDS & PRIVILEGES ─── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionLabel}>REWARDS &amp; PRIVILEGES</Text>
        </View>
        <View style={styles.menuGroup}>
          {/* 1. CI Rewards Ledger */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Rewards')}
          >
            <View style={styles.menuLeft}>
              <CikkaIcon name="Gift" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>CI Rewards Ledger</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.amberBadgeText}>14,850 CI</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="ShoppingBag" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Orders</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Mall Purchases</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="Heart" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Luxury Wishlist</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Saved Deals</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
            </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* 4. Referrals & Earn */}
          <TouchableOpacity
            style={styles.menuItem}
            activeOpacity={0.7}
            onPress={() => handleProfileItem('Referrals')}
          >
            <View style={styles.menuLeft}>
              <CikkaIcon name="Share2" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Referrals &amp; Earn</Text>
            </View>
            <View style={styles.menuRight}>
              <View style={styles.earnBadge}>
                <Text style={styles.earnBadgeText}>Earn ₹500</Text>
              </View>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="Bell" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Notifications &amp; Reminders</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Due Alerts</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="Lock" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Security &amp; App Lock</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Face ID / PIN</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="MapPin" size={18} color="#64748b" />
              <Text style={styles.menuTitle}>Delivery Addresses</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuSubText}>Home &amp; Office</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="Star" size={18} color="#f59e0b" />
              <Text style={styles.menuTitle}>Rate Cikka</Text>
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.starText}>★★★★★</Text>
              <CikkaIcon name="ChevronRight" size={14} color="#94a3b8" />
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
              <CikkaIcon name="Headphones" size={20} color="#64748b" />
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
              <CikkaLogo size={20} variant="purple" />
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
              <CikkaIcon name="ShieldCheck" size={20} color="#64748b" />
            </View>
            <Text style={styles.bigCardTitle}>Privacy &amp; Terms</Text>
            <Text style={styles.bigCardSub}>RBI &amp; Legal</Text>
          </TouchableOpacity>
        </View>

        {/* Sign Out Button (Minimal action line) */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={() => handleProfileItem('Logout')}
          activeOpacity={0.75}
        >
          <CikkaIcon name="LogOut" size={16} color="#ef4444" />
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
      >
        <View style={styles.modalOverlay}>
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
                <CikkaIcon name="X" size={16} color="#64748b" />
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
                <CikkaIcon name="Image" size={18} color="#7c3aed" />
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
                <CikkaIcon name="Camera" size={18} color="#7c3aed" />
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
                  <CikkaIcon name="Trash2" size={18} color="#ef4444" />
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
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{detailModal.title}</Text>
              <TouchableOpacity onPress={closeDetail} style={styles.closeCircleBtn}>
                <CikkaIcon name="X" size={16} color="#64748b" />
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 28,
    paddingBottom: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    zIndex: 10,
  },
  brandLogo: {
    fontSize: 21,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  closeCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 48,
    alignItems: 'center',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: '#1e293b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'visible',
  },
  avatarImage: {
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  avatarInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  userName: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 10,
    letterSpacing: -0.3,
  },
  userPhone: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
    marginTop: 2,
  },
  proBanner: {
    width: '100%',
    borderRadius: 18,
    padding: 16,
    marginTop: 4,
    marginBottom: 16,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(147, 51, 234, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  proTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
  },
  proSubtitle: {
    fontSize: 11,
    color: 'rgba(233, 213, 255, 0.8)',
    marginTop: 2,
    lineHeight: 15,
  },
  proBtn: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  proBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#ffffff',
  },
  sectionHeader: {
    width: '100%',
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
    letterSpacing: 1,
  },
  menuGroup: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  menuItem: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginLeft: 46,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuTitle: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#0f172a',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  menuSubText: {
    fontSize: 12,
    color: '#64748b',
  },
  amberBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d97706',
  },
  earnBadge: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  earnBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7e22ce',
  },
  starText: {
    color: '#f59e0b',
    fontSize: 12,
    fontWeight: '700',
  },
  bigThreeRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  bigCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  bigCardIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  bigCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  bigCardSub: {
    fontSize: 9.5,
    color: '#94a3b8',
    marginTop: 2,
    textAlign: 'center',
  },
  signOutBtn: {
    width: '100%',
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
  },
  versionText: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  /* ── Modal Bottom Drawers ── */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
  },
  modalDesc: {
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalCta: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  modalCtaText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  /* ── Profile Photo Action Sheet ── */
  photoSheetContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 22,
    borderTopWidth: 1,
    borderColor: '#e2e8f0',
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
    fontWeight: '700',
    color: '#0f172a',
  },
  photoSheetSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  photoOptionsList: {
    paddingVertical: 14,
    gap: 10,
  },
  photoOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  photoOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  photoCancelBtn: {
    width: '100%',
    height: 46,
    borderRadius: 16,
    backgroundColor: '#edf0f5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#dce1e8',
    marginTop: 4,
  },
  photoCancelText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0f172a',
  },
});
