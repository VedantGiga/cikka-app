import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle, TextStyle, Image, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as LucideIcons from 'lucide-react-native';

const { width } = Dimensions.get('window');

// Dynamic Lucide Icon Helper
export const CikkaIcon = ({ name, color = '#fff', size = 20, style, ...props }: { name: string; color?: string; size?: number; style?: any; [key: string]: any }) => {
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
        <View style={styles.brandGlow}>
          <LinearGradient
            colors={['#8B5CF6', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoGradient}
          />
        </View>
        <Text style={styles.brandText}>cikka</Text>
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
            <CikkaIcon name="Sparkles" size={13} color="#EAB308" />
            <Text style={styles.walletPillTextPoints}>{totalPoints.toLocaleString('en-IN')}</Text>
          </View>
        </TouchableOpacity>

        {/* Bell Button */}
        <TouchableOpacity onPress={onNotificationPress} style={styles.circleBtn} activeOpacity={0.8}>
          <CikkaIcon name="Bell" size={17} color="#fff" />
          <View style={styles.badgeDot} />
        </TouchableOpacity>

        {/* Profile Button */}
        <TouchableOpacity onPress={onProfilePress} style={styles.avatarContainer} activeOpacity={0.8}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80' }}
            style={styles.avatarImage}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

// 4. Bottom Tab Bar
export const BottomTabBar = ({
  activeTab,
  onTabPress,
}: {
  activeTab: string;
  onTabPress: (tab: string) => void;
}) => {
  const tabs = [
    { key: 'home', label: 'Home', icon: 'Home' },
    { key: 'pay', label: 'Pay', icon: 'CreditCard' },
    { key: 'mall', label: 'Mall', icon: 'ShoppingBag' },
    { key: 'rewards', label: 'Store', icon: 'Gift' },
  ];

  return (
    <View style={styles.tabBarContainer}>
      <LinearGradient
        colors={['rgba(22, 22, 32, 0.95)', 'rgba(15, 15, 23, 0.98)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tabBarInner}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => onTabPress(tab.key)}
              activeOpacity={0.8}
              style={styles.tabButton}
            >
              <View style={[styles.tabIconWrapper, isActive && styles.tabIconActive]}>
                <CikkaIcon
                  name={tab.icon}
                  size={isActive ? 22 : 20}
                  color={isActive ? '#fff' : '#6B7280'}
                />
              </View>
              <Text style={[styles.tabLabel, isActive ? styles.tabLabelActive : styles.tabLabelInactive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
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
  brandGlow: {
    width: 22,
    height: 22,
    borderRadius: 6,
    overflow: 'hidden',
  },
  logoGradient: {
    flex: 1,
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
    gap: 6,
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
    color: '#EAB308',
  },
  walletDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  circleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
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
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
    paddingBottom: 8,
  },
  tabBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    flex: 1,
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    flex: 1,
  },
  tabIconWrapper: {
    width: 38,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginBottom: 4,
  },
  tabIconActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  tabLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tabLabelActive: {
    color: '#fff',
  },
  tabLabelInactive: {
    color: '#6B7280',
  },
});
