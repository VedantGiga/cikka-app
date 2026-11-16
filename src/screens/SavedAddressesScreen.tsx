import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Line, Circle, Polyline } from 'react-native-svg';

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

const getTagTheme = (tag: 'HOME' | 'OFFICE' | 'OTHER') => {
  if (tag === 'HOME') {
    return {
      bg: '#09090B',
      border: '#09090B',
      text: '#FFFFFF',
      iconColor: '#FFFFFF',
    };
  }
  if (tag === 'OFFICE') {
    return {
      bg: '#EEF2FF',
      border: '#C7D2FE',
      text: '#3730A3',
      iconColor: '#4338CA',
    };
  }
  return {
    bg: '#F1F5F9',
    border: '#CBD5E1',
    text: '#334155',
    iconColor: '#334155',
  };
};

const renderTagSvg = (tag: 'HOME' | 'OFFICE' | 'OTHER', color: string) => {
  if (tag === 'HOME') {
    return (
      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z" />
      </Svg>
    );
  }
  if (tag === 'OFFICE') {
    return (
      <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
          Saved Delivery Addresses
        </Text>

        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{addresses.length} Saved</Text>
        </View>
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
          Manage shipping destinations for your Cikka Mall orders, complimentary gift rewards, and welcome metal cards.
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
              const tagTheme = getTagTheme(a.tag);
              return (
                <View
                  key={a.id}
                  style={[
                    styles.addressCard,
                    a.isDefault && styles.addressCardDefault,
                  ]}
                >
                  {/* Top Row: Adaptive Tag + Default Badge on left, Edit + Dustbin SVG on right */}
                  <View style={styles.cardTopRow}>
                    <View style={styles.badgeCluster}>
                      <View
                        style={[
                          styles.tagBadge,
                          {
                            backgroundColor: tagTheme.bg,
                            borderColor: tagTheme.border,
                          },
                        ]}
                      >
                        {renderTagSvg(a.tag, tagTheme.iconColor)}
                        <Text style={[styles.tagBadgeText, { color: tagTheme.text }]}>
                          {a.tag}
                        </Text>
                      </View>

                      {a.isDefault && (
                        <View style={styles.defaultBadge}>
                          <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                            <Path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                            <Polyline points="22 4 12 14.01 9 11.01" />
                          </Svg>
                          <Text style={styles.defaultBadgeText}>DEFAULT ADDRESS</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.actionCluster}>
                      <TouchableOpacity
                        style={styles.editBtn}
                        activeOpacity={0.75}
                        onPress={() => onEditAddress(a)}
                        accessibilityLabel={`Edit ${a.tag.toLowerCase()} address`}
                        accessibilityRole="button"
                      >
                        <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#1E293B" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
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
                        <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
                          <Path d="M3 6h18" />
                          <Path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <Path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                          <Line x1="10" y1="11" x2="10" y2="17" />
                          <Line x1="14" y1="11" x2="14" y2="17" />
                        </Svg>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Recipient Details (clean non-bold grey body copy) */}
                  <View style={styles.recipientRow}>
                    <Text style={styles.recipientName}>{a.name}</Text>
                    {!!a.phone && (
                      <Text style={styles.recipientPhone}>({a.phone})</Text>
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
                        <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
                          <Circle cx="12" cy="12" r="9" />
                          <Polyline points="9 12 11.2 14.2 15.5 9.8" />
                        </Svg>
                        <Text style={styles.setDefaultBtnText}>Set as Default Address</Text>
                      </View>
                      <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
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

      {!!toastMessage && (
        <View style={[styles.toastFloating, { bottom: Math.max(insets.bottom + 84, 98) }]}>
          <Text style={styles.toastFloatingText}>{toastMessage}</Text>
        </View>
      )}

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
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  backCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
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
    color: '#64748B',
    lineHeight: 19,
    fontWeight: '400',
    marginBottom: 18,
  },
  listGap: {
    gap: 14,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  addressCardDefault: {
    borderColor: '#0F172A',
    shadowOpacity: 0.07,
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
    flexWrap: 'wrap',
    gap: 6,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  tagBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  defaultBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
    letterSpacing: 0.4,
  },
  actionCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  editBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  removeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recipientRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  recipientName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  recipientPhone: {
    fontSize: 13,
    fontWeight: '400',
    color: '#64748B',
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
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyCard: {
    marginTop: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 38,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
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
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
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
  toastFloating: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastFloatingText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

