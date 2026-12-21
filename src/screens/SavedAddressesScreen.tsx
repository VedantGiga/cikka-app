import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Line, Circle, Polyline } from 'react-native-svg';

import { hitSlopFor } from '@/constants/touch';
export interface SavedAddressItem {
  id: string;
  tag: 'HOME' | 'OFFICE' | 'OTHER';
  tagLabel?: string;
  isDefault: boolean;
  name: string;
  phone: string;
  flatNo: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export interface SavedAddressesScreenProps {
  addresses: SavedAddressItem[];
  onBack: () => void;
  onAddAddress: () => void;
  onEditAddress: (address: SavedAddressItem) => void;
  onRemoveAddress: (id: string) => void;
  onSetDefaultAddress: (id: string) => void;
  toastMessage?: string | null;
}

const renderTagSvg = (tag: 'HOME' | 'OFFICE' | 'OTHER', color: string = '#0F172A') => {
  if (tag === 'HOME') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />
      </Svg>
    );
  }
  if (tag === 'OFFICE') {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <Rect x="4" y="2" width="16" height="20" rx="2" />
        <Line x1="9" y1="7" x2="9.01" y2="7" />
        <Line x1="15" y1="7" x2="15.01" y2="7" />
        <Line x1="9" y1="12" x2="9.01" y2="12" />
        <Line x1="15" y1="12" x2="15.01" y2="12" />
        <Path d="M9 22v-4h6v4" />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <Circle cx="12" cy="10" r="3" />
    </Svg>
  );
};

export default function SavedAddressesScreen({
  addresses,
  onBack,
  onAddAddress,
  onEditAddress,
  onRemoveAddress,
  onSetDefaultAddress,
  toastMessage,
}: SavedAddressesScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#B89FFA', '#CEC0FA', '#EAE5F5', '#F3F3F6']}
        locations={[0, 0.2, 0.42, 0.72]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      {/* Top Full-Screen Header */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, 18) }]}>
        <TouchableOpacity
          style={styles.backCircleBtn}
          activeOpacity={0.75}
          onPress={onBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Back to profile"
          accessibilityRole="button"
        >
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="15 18 9 12 15 6" />
          </Svg>
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          Delivery Addresses
        </Text>

        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 104, 120) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.subtitleText}>
          Manage your delivery addresses for orders and rewards.
        </Text>

        {addresses.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Svg width={28} height={28} viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <Circle cx="12" cy="10" r="3" />
              </Svg>
            </View>
            <Text style={styles.emptyTitle}>No Saved Delivery Addresses</Text>
            <Text style={styles.emptySub}>
              Add your shipping destination for Cikka Mall boutique purchases and welcome metal card courier dispatches.
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {addresses.map((a) => {
              return (
                <View
                  key={a.id}
                  style={styles.addressCard}
                >
                  {/* Top Row: Tag Icon + Minimal Default Indicator on left, Edit + Dustbin on right */}
                  <View style={styles.cardTopRow}>
                    <View style={styles.badgeCluster}>
                      {renderTagSvg(a.tag, '#0F172A')}

                      {a.isDefault && (
                        <View style={styles.defaultCheckmarkBadge}>
                          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                            <Circle cx="12" cy="12" r="10" fill="#F5F3FF" stroke="#7C3AED" strokeWidth={1.5} />
                            <Path d="M8 12.2L10.8 15L16 9" stroke="#7C3AED" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                          </Svg>
                        </View>
                      )}
                    </View>

                    <View style={styles.actionCluster}>
                      <TouchableOpacity hitSlop={hitSlopFor(28)}
                        style={styles.editBtn}
                        activeOpacity={0.75}
                        onPress={() => onEditAddress(a)}
                        accessibilityLabel={`Edit ${a.tag.toLowerCase()} address`}
                        accessibilityRole="button"
                      >
                        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                          <Path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <Path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </Svg>
                        <Text style={styles.editBtnText}>Edit</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.removeIconBtn}
                        activeOpacity={0.75}
                        onPress={() => onRemoveAddress(a.id)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        accessibilityLabel="Remove address"
                        accessibilityRole="button"
                      >
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
                          <Path d="M3 6h18" />
                          <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <Path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <Line x1="10" y1="11" x2="10" y2="17" />
                          <Line x1="14" y1="11" x2="14" y2="17" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Recipient Details: Bold name and bold phone number */}
                  <View style={styles.recipientRow}>
                    <Text style={styles.recipientName}>{a.name}</Text>
                    {!!a.phone && (
                      <View style={styles.phoneWrap}>
                        <Text style={styles.recipientBullet}>•</Text>
                        <Text style={styles.recipientPhone}>{a.phone}</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.addressBodyText}>
                    {a.flatNo}
                    {a.street ? `, ${a.street}` : ''}
                  </Text>

                  <Text style={styles.addressCityText}>
                    {a.city}, {a.state} –{' '}
                    <Text style={styles.addressPincodeText}>{a.pincode}</Text>
                  </Text>

                  {/* Set as Default Address Action */}
                  {!a.isDefault && (
                    <TouchableOpacity
                      style={styles.setDefaultBtn}
                      activeOpacity={0.75}
                      onPress={() => onSetDefaultAddress(a.id)}
                      accessibilityLabel="Set as default delivery address"
                      accessibilityRole="button"
                    >
                      <View style={styles.setDefaultLeft}>
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
                          <Circle cx="12" cy="12" r="9" />
                          <Polyline points="9 12 11.2 14.2 15.5 9.8" />
                        </Svg>
                        <Text style={styles.setDefaultBtnText}>Set as Default Address</Text>
                      </View>
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Add Address Footer */}
      <View style={[styles.stickyFooter, { paddingBottom: Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24) }]}>
        <TouchableOpacity
          style={styles.addCtaBtn}
          activeOpacity={0.88}
          onPress={onAddAddress}
          accessibilityLabel="Add new delivery address"
          accessibilityRole="button"
        >
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <Line x1="12" y1="5" x2="12" y2="19" />
            <Line x1="5" y1="12" x2="19" y2="12" />
          </Svg>
          <Text style={styles.addCtaText}>Add Address</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F3F3F6',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: 'transparent',
    gap: 10,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  countPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  subtitleText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    fontWeight: '500',
    marginBottom: 18,
  },
  listGap: {
    gap: 14,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  badgeCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  defaultCheckmarkBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
  },
  editBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  removeIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 5,
  },
  recipientName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  phoneWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recipientBullet: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
  },
  recipientPhone: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.1,
  },
  addressBodyText: {
    fontSize: 13.5,
    fontWeight: '400',
    color: '#64748B',
    lineHeight: 20,
  },
  addressCityText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
    lineHeight: 19,
    marginTop: 2,
  },
  addressPincodeText: {
    fontWeight: '600',
    color: '#475569',
  },
  setDefaultBtn: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  setDefaultLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  setDefaultBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  emptyCard: {
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 38,
    paddingHorizontal: 24,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    fontWeight: '400',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(243, 243, 246, 0.94)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(226, 232, 240, 0.7)',
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  addCtaBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#09090B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 3,
  },
  addCtaText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});

