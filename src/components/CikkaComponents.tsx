import { CachedImage as Image } from './ui/CachedImage';
import { LinearGradient } from 'expo-linear-gradient';
import * as LucideIcons from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hitSlopFor } from '@/constants/touch';
const CI_COIN_IMAGE = require('../../assets/images/ci-coin.png');

// Dynamic Lucide Icon Helper
export const CikkaIcon = ({ name, color = '#fff', size = 20, style, ...props }: { name: string; color?: string; size?: number; style?: any;[key: string]: any }) => {
  const IconComponent = (LucideIcons as any)[name] || LucideIcons.HelpCircle;
  const Icon = IconComponent as React.ComponentType<any>;
  return <Icon color={color} size={size} style={style} {...props} />;
};

// 1. GlowDot background accent (Disabled/Hidden)
export const GlowDot = ({ color, size = 150, top, left, bottom, right, opacity = 0.15 }: { color: string; size?: number; top?: number; left?: number; bottom?: number; right?: number; opacity?: number }) => {
  return null;
};

// 2. GlassCard translucent container
export const GlassCard = ({
  children,
  style,
  gradientColors,
  onPress,
  border = true,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  gradientColors?: [string, string, ...string[]];
  onPress?: () => void;
  border?: boolean;
}) => {
  const CardContent = () => (
    <View style={[styles.glassCardInner, !border && { borderWidth: 0 }]}>
      {children}
    </View>
  );

  const containerStyle = [styles.glassCardContainer, style];

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={containerStyle}>
        {gradientColors ? (
          <LinearGradient
            colors={gradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <CardContent />
      </TouchableOpacity>
    );
  }

  return (
    <View style={containerStyle}>
      {gradientColors ? (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <CardContent />
    </View>
  );
};

// 3. Top Header
export const TopHeader = ({
  totalCash,
  totalPoints,
  onNotificationPress,
  onProfilePress,
  onHomePress,
  onSavedCardsPress,
}: {
  totalCash: number;
  totalPoints: number;
  onNotificationPress: () => void;
  onProfilePress: () => void;
  onHomePress: () => void;
  onSavedCardsPress: () => void;
}) => {
  return (
    <View style={styles.headerContainer}>
      <TouchableOpacity onPress={onHomePress} activeOpacity={0.7} style={styles.brandWrapper}>
        <Image
          source={require('../../assets/images/image.png')}
          style={styles.headerLogoImage}
          resizeMode="contain"
        />
        <Text style={styles.brandText}>CIKKA</Text>
      </TouchableOpacity>

      <View style={styles.headerRight}>
        {/* Wallet Pill */}
        <TouchableOpacity onPress={onSavedCardsPress} style={styles.walletPill} activeOpacity={0.8}>
          <View style={styles.walletPillSection}>
            <CikkaIcon name="Wallet" size={13} color="#A78BFA" />
            <Text style={styles.walletPillText}>₹{totalCash.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.walletDivider} />
          <View style={styles.walletPillSection}>
            <Image source={CI_COIN_IMAGE} style={{ width: 14, height: 14, marginRight: 4 }} resizeMode="contain" />
            <Text style={styles.walletPillTextPoints}>{totalPoints.toLocaleString('en-IN')}</Text>
          </View>
        </TouchableOpacity>

        {/* Bell Button */}
        <TouchableOpacity accessibilityLabel="Notifications" hitSlop={hitSlopFor(32)} onPress={onNotificationPress} style={styles.circleBtn} activeOpacity={0.8}>
          <CikkaIcon name="Bell" size={17} color="#fff" />
          <View style={styles.badgeDot} />
        </TouchableOpacity>

        {/* Profile Button */}
        <TouchableOpacity accessibilityLabel="Profile" onPress={onProfilePress} style={styles.avatarContainer} activeOpacity={0.8}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80' }}
            style={styles.avatarImage}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};



// 4. Bottom Tab Bar — 4 tabs: Home / Pay / Mall / Store
export const BottomTabBar = ({
  activeTab,
  onTabPress,
}: {
  activeTab: string;
  onTabPress: (tab: string) => void;
}) => {
  const tabInsets = useSafeAreaInsets();
  const tabs = [
    { key: 'home', label: 'Home', icon: 'Home' },
    { key: 'pay', label: 'Pay', icon: 'CreditCard' },
    { key: 'mall', label: 'Mall', icon: 'ShoppingBag' },
    { key: 'rewards', label: 'Store', icon: 'Gift' },
  ];

  return (
    <View style={[styles.tabBarContainer, { height: 64 + Math.max(tabInsets.bottom, 8), paddingBottom: Math.max(tabInsets.bottom, 8) }]}>
      <View style={styles.tabBarInner}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onTabPress(tab.key)}
              activeOpacity={0.75}
              style={styles.tabButton}
            >
              <View style={styles.tabIconWrapper}>
                <CikkaIcon
                  name={tab.icon}
                  size={22}
                  color={isActive ? '#ffffff' : '#6b7280'}
                />
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

// 5. Premium Cikka Toast Alert
export interface CikkaToastProps {
  visible: boolean;
  message: string;
  type?: 'error' | 'warning' | 'info';
  onDismiss?: () => void;
}

export const CikkaToastAlert = ({ visible, message, type = 'error', onDismiss }: CikkaToastProps) => {
  const slideAnim = useState(() => new Animated.Value(-100))[0];
  const opacityAnim = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          friction: 7,
          tension: 90,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        hideToast();
      }, 3400);

      return () => clearTimeout(timer);
    } else {
      hideToast();
    }
  }, [visible]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss?.();
    });
  };

  if (!visible) return null;

  const isError = type === 'error';

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        {
          opacity: opacityAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
      pointerEvents="box-none"
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={hideToast}
        style={[
          styles.toastCard,
          isError ? styles.toastCardError : styles.toastCardWarning,
        ]}
      >
        <View
          style={[
            styles.toastIconWrap,
            isError ? styles.toastIconWrapError : styles.toastIconWrapWarning,
          ]}
        >
          <CikkaIcon
            name={isError ? 'AlertCircle' : 'Info'}
            color="#FFFFFF"
            size={22}
          />
        </View>
        <Text style={styles.toastMessage}>{message}</Text>
        <TouchableOpacity accessibilityLabel="Close" onPress={hideToast} style={styles.toastCloseBtn}>
          <CikkaIcon name="X" color="rgba(255,255,255,0.8)" size={18} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  glowDot: {
    position: 'absolute',
    borderRadius: 9999,
  },
  glassCardContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
  },
  glassCardInner: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: 'rgba(10, 10, 15, 0.4)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
    zIndex: 10,
  },
  brandWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerLogoImage: {
    width: 26,
    height: 26,
  },
  brandText: {
    fontSize: 19,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  walletPillSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  walletPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  walletPillTextPoints: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FACC15',
  },
  walletDivider: {
    width: 1,
    height: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginHorizontal: 7,
  },
  circleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.7)',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  tabBarContainer: {
    height: 72,
    backgroundColor: '#080612',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingBottom: Platform.OS === 'ios' ? 16 : 8,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
  },
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: '100%',
    width: '100%',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    gap: 4,
    flex: 1,
    height: '100%',
    padding: 0,
  },
  tabIconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '500',
  },
  tabLabelActive: {
    color: '#ffffff',
  },
  tabLabelInactive: {
    color: '#6b7280',
  },
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 54 : 36,
    left: 20,
    right: 20,
    zIndex: 99999,
    alignItems: 'center',
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#DC2626',
    borderWidth: 0,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 12,
    gap: 12,
  },
  toastCardError: {
    backgroundColor: '#DC2626',
    borderWidth: 0,
    shadowColor: '#DC2626',
  },
  toastCardWarning: {
    backgroundColor: '#D97706',
    borderWidth: 0,
    shadowColor: '#D97706',
  },
  toastIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toastIconWrapError: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 0,
  },
  toastIconWrapWarning: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 0,
  },
  toastMessage: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.1,
    lineHeight: 19,
  },
  toastCloseBtn: {
    padding: 6,
  },
});
