import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  Modal,
  TextInput,
  Keyboard,
  Dimensions,
  Easing,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';
import { RazorpayModal } from '@/components/RazorpayModal';
import { useAuth } from '@/context/AuthContext';
import { useWallet } from '@/context/WalletContext';
import { apiRequest } from '@/api/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CikkaBlurBackdrop from '@/components/common/CikkaBlurBackdrop';
import Svg, { Path, Rect, Circle, Line, Polyline } from 'react-native-svg';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface AddressItem {
  id?: string;
  name: string;
  fullAddr: string;
  flatNo?: string;
  street?: string;
  landmark?: string;
  pincode: string;
  city: string;
  phone?: string;
  isDefault?: boolean;
}

export interface RewardCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export default function RewardCheckoutScreen({ onNavigate, onBack, data }: RewardCheckoutScreenProps) {
  const [redeeming, setRedeeming] = useState(false);
  const [razorpayModalVisible, setRazorpayModalVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Authenticated user profile (NSDL PAN verified name & Welcome screen phone)
  const { user } = useAuth();
  const { refreshWallet } = useWallet();
  const panName = user?.name || '';
  const welcomePhone = user?.phone || '';
  const userEmail = user?.email || 'customer@cikka.club';

  // ── DYNAMIC ADDRESSES STATE ──
  const [addressesList, setAddressesList] = useState<AddressItem[]>([]);
  const [selectedAddressIdx, setSelectedAddressIdx] = useState<number>(0);
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const addressSheetAnim = useRef(new Animated.Value(600)).current;

  // Keyboard avoidance
  const keyboardShiftAnim = useRef(new Animated.Value(0)).current;
  const [currentKeyboardHeight, setCurrentKeyboardHeight] = useState(0);

  // New address form fields
  const [addrFormName, setAddrFormName] = useState(panName);
  const [addrFormPhone, setAddrFormPhone] = useState(welcomePhone);
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [saveToProfile, setSaveToProfile] = useState(true);

  // Sync profile details when AuthContext finishes loading
  useEffect(() => {
    if (panName) {
      setAddrFormName((prev) => (!prev || prev.toLowerCase().includes('sujal') ? panName : prev));
    }
    if (welcomePhone) {
      setAddrFormPhone((prev) => (!prev || prev === '9876543210' || prev === '9876549812' ? welcomePhone : prev));
    }
  }, [panName, welcomePhone]);

  // Keyboard listeners for Bottom Sheet Shift
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        const h = e.endCoordinates.height;
        setCurrentKeyboardHeight(h);
        const shiftAmount = Platform.OS === 'ios' ? -Math.min(h * 0.45, 180) : -Math.min(h * 0.4, 150);
        Animated.timing(keyboardShiftAnim, {
          toValue: shiftAmount,
          duration: Platform.OS === 'ios' ? (e.duration || 250) : 200,
          useNativeDriver: true,
          easing: Easing.out(Easing.quad),
        }).start();
      }
    );

    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      (e) => {
        setCurrentKeyboardHeight(0);
        Animated.timing(keyboardShiftAnim, {
          toValue: 0,
          duration: Platform.OS === 'ios' ? (e.duration || 250) : 200,
          useNativeDriver: true,
          easing: Easing.out(Easing.quad),
        }).start();
      }
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Fetch Dynamic User Addresses
  useEffect(() => {
    let isMounted = true;
    const fetchAddresses = async () => {
      try {
        const queryParam = welcomePhone ? `?phone=${encodeURIComponent(welcomePhone)}` : '';
        const res = await apiRequest<{
          success: boolean;
          addresses?: any[];
          address?: any;
        }>(`/user/address${queryParam}`);

        if (isMounted && res.success && res.addresses && res.addresses.length > 0) {
          const mapped: AddressItem[] = res.addresses.map((a: any) => ({
            id: a.id,
            name: `${a.type || 'Home'} · ${a.name || panName || 'User'}`,
            fullAddr: `${a.flatNo ? a.flatNo + ', ' : ''}${a.street || ''}${a.city ? ', ' + a.city : ''}${a.pincode ? ' – ' + a.pincode : ''}`,
            flatNo: a.flatNo,
            street: a.street,
            landmark: a.landmark,
            pincode: a.pincode || '',
            city: a.city || '',
            phone: a.phone || welcomePhone || '',
            isDefault: a.isDefault,
          }));
          setAddressesList(mapped);
          return;
        }
      } catch (err: any) {
        console.warn(`[Rewards Addresses Fetch Notice] ${err.message}`);
      }

      // Fallback: Check local storage
      try {
        const localSaved = await AsyncStorage.getItem('@cikka_saved_user_address');
        if (localSaved && isMounted) {
          const parsed = JSON.parse(localSaved);
          if (parsed?.name && parsed.name.toLowerCase().includes('sujal')) {
            await AsyncStorage.removeItem('@cikka_saved_user_address');
          } else if (parsed && parsed.fullAddr) {
            setAddressesList([
              {
                name: parsed.name
                  ? parsed.name.startsWith('Home')
                    ? parsed.name
                    : `Home · ${parsed.name}`
                  : `Home · ${panName || 'User'}`,
                fullAddr: parsed.fullAddr,
                flatNo: parsed.flatNo,
                street: parsed.street,
                landmark: parsed.landmark,
                pincode: parsed.pincode || '',
                city: parsed.city || '',
                phone: parsed.phone || welcomePhone || '',
                isDefault: true,
              },
            ]);
            return;
          }
        }
      } catch {}

      if (isMounted) {
        setAddressesList([]);
      }
    };

    fetchAddresses();
    return () => {
      isMounted = false;
    };
  }, [welcomePhone, panName]);

  const activeAddress: AddressItem | null =
    addressesList.length > 0
      ? addressesList[selectedAddressIdx] || addressesList[0]
      : null;

  const currentPincode = activeAddress?.pincode || '';

  const openAddressSheet = () => {
    if (addressesList.length === 0) {
      setShowNewAddressForm(true);
    } else {
      setShowNewAddressForm(false);
    }
    setCurrentKeyboardHeight(0);
    keyboardShiftAnim.setValue(0);
    setAddressSheetVisible(true);
    Animated.spring(addressSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeAddressSheet = () => {
    Keyboard.dismiss();
    setCurrentKeyboardHeight(0);
    Animated.timing(addressSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setAddressSheetVisible(false);
      keyboardShiftAnim.setValue(0);
    });
  };

  const handleSaveAddress = async () => {
    if (!flatNo && !street && !pincode) {
      closeAddressSheet();
      return;
    }

    const resolvedName = addrFormName.trim() || panName || 'User';
    const resolvedPhone = addrFormPhone.trim() || welcomePhone || '';
    const fullAddrStr = `${flatNo ? flatNo + ', ' : ''}${street}${city ? ', ' + city : ''}${pincode ? ' – ' + pincode : ''}`;
    const newAddrObj: AddressItem = {
      name: `Home · ${resolvedName}`,
      fullAddr: fullAddrStr,
      flatNo,
      street,
      landmark,
      pincode: pincode.trim(),
      city: city.trim(),
      phone: resolvedPhone,
      isDefault: true,
    };

    try {
      if (saveToProfile) {
        await apiRequest('/user/address', {
          method: 'POST',
          body: JSON.stringify({
            name: resolvedName,
            flatNo,
            street,
            landmark,
            pincode: pincode.trim(),
            city: city.trim(),
            phone: resolvedPhone,
            isDefault: true,
          }),
        });
      }
    } catch (err: any) {
      console.warn(`[Address Post Notice]: ${err.message}`);
    }

    AsyncStorage.setItem('@cikka_saved_user_address', JSON.stringify(newAddrObj)).catch(() => {});

    setAddressesList((prev) => [newAddrObj, ...prev]);
    setSelectedAddressIdx(0);
    closeAddressSheet();
  };

  const maxModalContentHeight = currentKeyboardHeight > 0
    ? Math.max(280, SCREEN_HEIGHT - currentKeyboardHeight - (Platform.OS === 'ios' ? 80 : 70))
    : Math.min(SCREEN_HEIGHT * 0.85, 720);

  let item = {
    title: 'Sony WH-1000XM5 Wireless Headphones',
    cat: 'PREMIUM ELECTRONICS',
    pts: '1,000 pts',
    icon: 'Headphones',
  };

  if (data?.item) {
    if (typeof data.item === 'object') {
      item = { ...item, ...data.item };
    } else if (typeof data.item === 'string') {
      try {
        const parsed = JSON.parse(data.item);
        if (parsed && typeof parsed === 'object') {
          item = { ...item, ...parsed };
        }
      } catch (e) {
        // Safe fallback
      }
    }
  }

  const productValue = Number(data?.mrpValue) || 1000;
  const platformFeeTotal = 11.79; // ₹9.99 Base + ₹1.80 GST (18%)

  const handleStartRedemption = () => {
    setErrorMsg('');
    if (!activeAddress || !activeAddress.fullAddr) {
      setErrorMsg('Please add or select a delivery address to receive your reward.');
      setShowNewAddressForm(true);
      openAddressSheet();
      return;
    }
    setRazorpayModalVisible(true);
  };

  const handlePaymentSuccess = (result: {
    payment_id: string;
    order_id: string;
    message: string;
    rawResponse?: any;
  }) => {
    setRazorpayModalVisible(false);
    setRedeeming(false);
    refreshWallet();

    const rwData = result.rawResponse || {};
    const finalOrderId = rwData.order_id || result.order_id;
    const finalRedemptionId = rwData.redemption_id || `RDM-${Math.floor(100000 + Math.random() * 900000)}`;

    onNavigate?.('reward-order-placed', {
      step: 'order-placed',
      orderId: finalOrderId || 'CK-696976',
      redemptionId: finalRedemptionId,
      paymentId: result.payment_id,
      carrier: rwData.courier || 'Delhivery 3PL Express',
      address: activeAddress?.fullAddr || (activeAddress?.flatNo ? `${activeAddress.flatNo}, ${activeAddress.street || ''}, ${activeAddress.city || ''}` : 'Flat 402, Prestige Towers, BKC'),
      total: `₹${platformFeeTotal} (Platform Fee) · ₹${productValue} Product FREE via CI Points`,
      paymentMethod: 'Cikka Corporate Funding · Razorpay Route (T+7)',
      item: typeof item === 'object' ? JSON.stringify(item) : item,
    });
  };

  const handlePaymentFailure = (errorMessage: string) => {
    setRazorpayModalVisible(false);
    setRedeeming(false);
    if (errorMessage && !errorMessage.includes('cancelled')) {
      setErrorMsg(errorMessage);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#170F2B', '#090510', '#060309']} style={StyleSheet.absoluteFill} />

      {/* TOP HEADER */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.7}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Redeem Reward</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ORDER SUMMARY */}
        <Text style={styles.sectionLabel}>ORDER SUMMARY</Text>
        <View style={styles.orderSummaryCard}>
          <View style={styles.productThumbBox}>
            <CikkaIcon name={item.icon || 'Package'} size={32} color="#A78BFA" />
          </View>
          <View style={styles.productInfoArea}>
            <Text style={styles.brandText}>{item.cat || 'CIKKA REWARDS PARTNER'}</Text>
            <Text style={styles.productTitleText} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.ptsRow}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.ptsText}>{item.pts || '1,000 pts'}</Text>
              <Text style={styles.mrpText}>(₹{productValue.toLocaleString('en-IN')} Value)</Text>
            </View>
          </View>
        </View>

        {/* CIKKA CORPORATE FUNDING BADGE */}
        <View style={styles.fundingBadgeCard}>
          <View style={styles.fundingDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.fundingTitle}>100% Cikka Corporate Funded</Text>
            <Text style={styles.fundingSub}>
              Cikka purchases this physical item directly from the verified merchant partner using corporate funds on your behalf.
            </Text>
          </View>
        </View>

        {/* POINTS & PAYMENT BREAKDOWN CARD */}
        <LinearGradient
          colors={['#1E1433', '#120B20']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pointsCard}
        >
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Product Value (Gross MRP)</Text>
            <Text style={styles.breakdownVal}>₹{productValue.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>CI Points Redeemed</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <CikkaIcon name="Sparkles" color="#8B5CF6" size={14} />
              <Text style={styles.breakdownPtsVal}>-{item.pts || '1,000 pts'}</Text>
            </View>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Product Cash Price</Text>
            <Text style={styles.freeGreenVal}>₹0 – 100% FREE</Text>
          </View>

          <View style={styles.dividerLine} />

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Customer Platform Fee</Text>
            <Text style={styles.breakdownVal}>₹9.99</Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>GST on Platform Fee (18%)</Text>
            <Text style={styles.breakdownVal}>₹1.80</Text>
          </View>

          <View style={styles.breakdownRowGrand}>
            <View>
              <Text style={styles.payableLabel}>Total Amount Payable</Text>
              <Text style={styles.payableSub}>Authorized via Razorpay Gateway</Text>
            </View>
            <Text style={styles.payableVal}>₹{platformFeeTotal.toFixed(2)}</Text>
          </View>
        </LinearGradient>

        {/* DELIVERY ADDRESS */}
        <Text style={styles.sectionLabel}>DELIVERY ADDRESS</Text>
        <View style={styles.deliveryAddressCard}>
          <View style={styles.addressHeaderRow}>
            <View style={styles.locationPinBox}>
              <CikkaIcon name="MapPin" color="#A78BFA" size={16} />
            </View>
            <Text style={styles.addressTitle}>
              {activeAddress ? (activeAddress.name || 'Home Delivery') : 'Delivery Location'}
            </Text>
            {activeAddress ? (
              <TouchableOpacity activeOpacity={0.7} onPress={openAddressSheet}>
                <Text style={styles.changeBtnText}>Change</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {activeAddress ? (
            <View style={{ marginTop: 8 }}>
              <Text style={styles.addressText}>{activeAddress.fullAddr}</Text>
              {(activeAddress.phone || welcomePhone) ? (
                <Text style={styles.addressPhoneText}>Contact: +91 {activeAddress.phone || welcomePhone}</Text>
              ) : null}
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => {
                setShowNewAddressForm(true);
                openAddressSheet();
              }}
              activeOpacity={0.8}
              style={styles.addAddressPromptBtn}
            >
              <View style={styles.addPromptIconWrap}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth={2.5}>
                  <Line x1="12" y1="5" x2="12" y2="19" />
                  <Line x1="5" y1="12" x2="19" y2="12" />
                </Svg>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addAddressPromptTitle}>Add Delivery Address</Text>
                <Text style={styles.addAddressPromptSub}>
                  {panName ? `Deliver reward to ${panName}` : 'Add your home or office address to receive this reward'}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* ERROR MESSAGE IF ANY */}
        {errorMsg ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : null}
      </ScrollView>

      {/* STICKY BOTTOM ACTION BUTTON */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.confirmBtnWrap}
          onPress={handleStartRedemption}
          disabled={redeeming}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={['#7C3AED', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.confirmBtnGradient}
          >
            {redeeming ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.confirmBtnText}>
                  Pay Platform Fee (₹{platformFeeTotal.toFixed(2)}) & Redeem
                </Text>
                <CikkaIcon name="CheckCircle2" color="#fff" size={18} />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ── ADDRESS SELECTOR & ADD ADDRESS BOTTOM SHEET MODAL ── */}
      <Modal
        visible={addressSheetVisible}
        transparent={true}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAddressSheet}
      >
        <CikkaBlurBackdrop
          blurIntensity={Platform.OS === 'ios' ? 25 : 18}
          darkness="rgba(10, 8, 20, 0.45)"
          style={styles.sheetOverlay}
          onPress={closeAddressSheet}
        />
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              transform: [
                { translateY: addressSheetAnim },
                { translateY: keyboardShiftAnim },
              ],
            },
          ]}
        >
            {/* Header */}
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Delivery Address</Text>
                <Text style={styles.sheetSubtitle}>
                  {panName ? `Delivery for ${panName}` : 'Choose or add address for physical delivery'}
                </Text>
              </View>
              <TouchableOpacity onPress={closeAddressSheet} style={styles.sheetCloseBtn} activeOpacity={0.7}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Line x1="18" y1="6" x2="6" y2="18" />
                  <Line x1="6" y1="6" x2="18" y2="18" />
                </Svg>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: maxModalContentHeight }}
              contentContainerStyle={{ paddingBottom: 24 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Saved Addresses List */}
              <View style={styles.addressListGap}>
                {addressesList.length === 0 && !showNewAddressForm ? (
                  <View style={{ paddingVertical: 14, alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>No saved addresses found</Text>
                  </View>
                ) : null}
                {addressesList.map((addr, idx) => {
                  const isSelected = idx === selectedAddressIdx;
                  return (
                    <TouchableOpacity
                      key={addr.id || `addr_${idx}`}
                      style={[styles.addrItem, isSelected ? styles.addrItemActive : styles.addrItemInactive]}
                      onPress={() => {
                        setSelectedAddressIdx(idx);
                        closeAddressSheet();
                      }}
                      activeOpacity={0.8}
                    >
                      <View style={{ flex: 1, paddingRight: 10 }}>
                        <Text style={styles.addrItemName}>{addr.name}</Text>
                        <Text style={styles.addrItemText}>{addr.fullAddr}</Text>
                        {addr.phone ? (
                          <Text style={styles.addrItemPhone}>Contact: +91 {addr.phone}</Text>
                        ) : null}
                      </View>
                      <View style={[styles.radioCircle, isSelected && styles.radioCircleActive]}>
                        {isSelected && <View style={styles.radioDot} />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Toggle Add Address Form */}
              {!showNewAddressForm ? (
                <TouchableOpacity
                  style={styles.addAddressToggleBtn}
                  onPress={() => setShowNewAddressForm(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.addAddressToggleText}>+ Add New Delivery Address</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.sheetForm}>
                  <Text style={styles.newAddrHeading}>New Address Details</Text>
                  <TextInput
                    style={styles.sheetInput}
                    placeholder={panName ? `Full Name (${panName})` : "Full Name (as on ID / PAN)"}
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    value={addrFormName}
                    onChangeText={setAddrFormName}
                  />
                  <TextInput
                    style={styles.sheetInput}
                    placeholder={welcomePhone ? `Mobile (+91 ${welcomePhone})` : "Mobile Phone Number"}
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    keyboardType="phone-pad"
                    value={addrFormPhone}
                    onChangeText={setAddrFormPhone}
                  />
                  <TextInput
                    style={styles.sheetInput}
                    placeholder="House/Flat No., Building Name"
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    value={flatNo}
                    onChangeText={setFlatNo}
                  />
                  <TextInput
                    style={styles.sheetInput}
                    placeholder="Street / Locality / Sector"
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    value={street}
                    onChangeText={setStreet}
                  />
                  <TextInput
                    style={styles.sheetInput}
                    placeholder="Landmark (Optional)"
                    placeholderTextColor="rgba(255,255,255,0.35)"
                    value={landmark}
                    onChangeText={setLandmark}
                  />
                  <View style={styles.inputRow}>
                    <TextInput
                      style={[styles.sheetInput, { flex: 1 }]}
                      placeholder="PIN Code"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      keyboardType="numeric"
                      value={pincode}
                      onChangeText={setPincode}
                    />
                    <TextInput
                      style={[styles.sheetInput, { flex: 1 }]}
                      placeholder="City"
                      placeholderTextColor="rgba(255,255,255,0.35)"
                      value={city}
                      onChangeText={setCity}
                    />
                  </View>

                  {/* Save to Profile Toggle */}
                  <TouchableOpacity
                    style={styles.consentRow}
                    onPress={() => setSaveToProfile(!saveToProfile)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.checkbox, saveToProfile && styles.checkboxActive]}>
                      {saveToProfile && <Text style={styles.checkmark}>✓</Text>}
                    </View>
                    <Text style={styles.consentText}>Save address to profile for future orders</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.sheetSaveBtn} onPress={handleSaveAddress} activeOpacity={0.88}>
                    <LinearGradient
                      colors={['#7c3aed', '#6d28d9']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.sheetSaveBtnGradient}
                    >
                      <Text style={styles.sheetSaveBtnText}>Save and Deliver Here</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              )}
            </ScrollView>
          </Animated.View>
      </Modal>

      {/* RAZORPAY PAYMENT MODAL FOR PLATFORM FEE */}
      <RazorpayModal
        visible={razorpayModalVisible}
        amount={platformFeeTotal}
        productName={`Rewards Platform Fee · ${item.title}`}
        description="Rewards Order Platform Processing Fee (18% GST Incl.)"
        pincode={currentPincode || '400051'}
        verifyEndpoint="/rewards/confirm-redemption"
        verifyPayloadExtra={{
          product_name: item.title,
          product_value: productValue,
          points_burned: 1000,
          customer_name: activeAddress?.name || panName || 'Customer',
          customer_email: userEmail,
          customer_phone: activeAddress?.phone || welcomePhone || '',
          delivery_address: activeAddress?.fullAddr || '',
          pincode: currentPincode || '',
          city: activeAddress?.city || '',
          pickup_pincode: '122008',
          carrier_name: 'Delhivery 3PL Express (0.5kg)',
        }}
        onClose={() => setRazorpayModalVisible(false)}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060309' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 120 },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1.2,
    marginTop: 12,
    marginBottom: 10,
  },

  orderSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 14,
  },
  productThumbBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(124, 58, 237, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  productInfoArea: { flex: 1 },
  brandText: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 1,
    marginBottom: 4,
  },
  productTitleText: { fontSize: 17, fontWeight: '800', color: '#fff', marginBottom: 6 },
  ptsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ptsText: { fontSize: 15, fontWeight: '800', color: '#8B5CF6' },
  mrpText: { fontSize: 12, color: 'rgba(255,255,255,0.4)', fontWeight: '600' },

  fundingBadgeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(124, 58, 237, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.25)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  fundingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#8B5CF6',
    marginTop: 5,
  },
  fundingTitle: { fontSize: 13, fontWeight: '800', color: '#C4B5FD', marginBottom: 2 },
  fundingSub: { fontSize: 11.5, color: 'rgba(255,255,255,0.6)', lineHeight: 16 },

  pointsCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    marginBottom: 20,
    gap: 12,
  },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { fontSize: 13.5, fontWeight: '600', color: 'rgba(255,255,255,0.8)' },
  breakdownPtsVal: { fontSize: 14.5, fontWeight: '800', color: '#8B5CF6' },
  breakdownVal: { fontSize: 14.5, fontWeight: '700', color: '#fff' },
  freeGreenVal: { fontSize: 14.5, fontWeight: '800', color: '#10B981' },

  dividerLine: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 4,
  },

  breakdownRowGrand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  payableLabel: { fontSize: 15, fontWeight: '800', color: '#fff' },
  payableSub: { fontSize: 10.5, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  payableVal: { fontSize: 18, fontWeight: '900', color: '#8B5CF6' },

  deliveryAddressCard: {
    backgroundColor: '#110D1B',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: 16,
  },
  addressHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  locationPinBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  addressTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: '#fff' },
  changeBtnText: { fontSize: 13, fontWeight: '700', color: '#8B5CF6' },
  addressText: { fontSize: 12.5, color: 'rgba(255,255,255,0.6)', marginTop: 4, lineHeight: 18 },
  addressPhoneText: { fontSize: 11.5, color: '#A78BFA', marginTop: 4, fontWeight: '600' },

  addAddressPromptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.25)',
    borderStyle: 'dashed',
    marginTop: 12,
  },
  addPromptIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressPromptTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#A78BFA',
  },
  addAddressPromptSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },

  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 16,
  },
  errorText: { color: '#F87171', fontSize: 13, textAlign: 'center', fontWeight: '600' },

  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#060309',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 34,
  },
  confirmBtnWrap: { width: '100%', borderRadius: 16, overflow: 'hidden' },
  confirmBtnGradient: {
    height: 56,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 16,
  },
  confirmBtnText: { fontSize: 15, fontWeight: '800', color: '#fff', includeFontPadding: false },

  // Bottom Sheet Modal Styles
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#120B20',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
  },
  sheetSubtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressListGap: {
    gap: 10,
    marginBottom: 14,
  },
  addrItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 14,
  },
  addrItemActive: {
    borderWidth: 2,
    borderColor: '#8B5CF6',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
  },
  addrItemInactive: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#18102B',
  },
  addrItemName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#fff',
  },
  addrItemText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
    lineHeight: 16,
  },
  addrItemPhone: {
    fontSize: 11,
    color: '#A78BFA',
    marginTop: 4,
    fontWeight: '600',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: '#8B5CF6',
    backgroundColor: '#8B5CF6',
  },
  radioDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#fff',
  },
  addAddressToggleBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(139, 92, 246, 0.4)',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAddressToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C4B5FD',
  },
  sheetForm: {
    gap: 10,
    marginTop: 6,
  },
  newAddrHeading: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  sheetInput: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    color: '#fff',
    backgroundColor: '#1B132E',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
    marginBottom: 6,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#18102B',
  },
  checkboxActive: {
    backgroundColor: '#8B5CF6',
    borderColor: '#8B5CF6',
  },
  checkmark: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
    lineHeight: 13,
  },
  consentText: {
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.65)',
    fontWeight: '500',
  },
  sheetSaveBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 6,
  },
  sheetSaveBtnGradient: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSaveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#fff',
  },
});
