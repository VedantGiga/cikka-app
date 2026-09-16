import { CikkaIcon } from '@/components/CikkaComponents';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet, Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

import { apiRequest } from '@/api/client';
import { RazorpayModal } from '@/components/RazorpayModal';
import { API_BASE_URL, LOCAL_BACKEND_FALLBACK } from '@/config/api.config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearCart } from '@/utils/cartHelper';


export interface MallCheckoutScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
  data?: any;
}

export interface ItemizedCarrierInfo {
  itemId: string;
  productName: string;
  originPincode: string;
  originLocation: string;
  courierName: string;
  deliveryCharge: number;
  estimatedDays: number;
  selectionReason: string;
}

export default function MallCheckoutScreen({ onNavigate, onBack, data }: MallCheckoutScreenProps) {
  const [paying, setPaying] = useState(false);
  const [razorpayModalVisible, setRazorpayModalVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const grandTotal = data?.grandTotal || 32989;
  const isExpress = data?.deliveryMode === 'express';

  // Safely parse items payload (handles arrays, JSON stringified params, or single product objects)
  const itemsList = React.useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data.items)) return data.items;
    if (typeof data.items === 'string') {
      try {
        const parsed = JSON.parse(data.items);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    if (data.product) return [data.product];
    if (data.name) return [data];
    return [];
  }, [data]);

  // Delivery Address Sheet State
  const [addressSheetVisible, setAddressSheetVisible] = useState(false);
  const addressSheetAnim = useRef(new Animated.Value(600)).current;

  // Saved address state
  const [address, setAddress] = useState({
    name: 'Home',
    fullAddr: '123, Sample Street, Mumbai – 400001'
  });

  // Optimal Carrier Selection state
  const [selectedCarrier, setSelectedCarrier] = useState<{
    carrier_id: number | string;
    courier_name: string;
    delivery_charge: number;
    estimated_days: number;
    selection_reason: string;
  } | null>(null);
  const [loadingCarrier, setLoadingCarrier] = useState(false);

  // Address form fields
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');

  // Extract 6-digit pincode from address string
  const extractPincode = (addrStr: string) => {
    const match = addrStr.match(/\b\d{6}\b/);
    return match ? match[0] : '400001';
  };

  const currentPincode = extractPincode(address.fullAddr);

  // Load saved address from AsyncStorage or backend API on mount
  useEffect(() => {
    const loadSavedAddress = async () => {
      try {
        const localSaved = await AsyncStorage.getItem('@cikka_saved_user_address');
        if (localSaved) {
          const parsed = JSON.parse(localSaved);
          if (parsed && parsed.fullAddr) {
            setAddress({ name: parsed.name || 'Home', fullAddr: parsed.fullAddr });
            if (parsed.flatNo) setFlatNo(parsed.flatNo);
            if (parsed.street) setStreet(parsed.street);
            if (parsed.landmark) setLandmark(parsed.landmark);
            if (parsed.pincode) setPincode(parsed.pincode);
            if (parsed.city) setCity(parsed.city);
          }
        }

        // Fetch from backend API
        const apiRes = await apiRequest('/user/address');
        if (apiRes && apiRes.success && apiRes.address) {
          const addr = apiRes.address;
          setAddress({ name: addr.name || 'Home', fullAddr: addr.fullAddr });
          if (addr.houseNo) setFlatNo(addr.houseNo);
          if (addr.street) setStreet(addr.street);
          if (addr.landmark) setLandmark(addr.landmark);
          if (addr.pincode) setPincode(addr.pincode);
          if (addr.city) setCity(addr.city);
        }
      } catch (err: any) {
        console.warn(`[Saved Address Load Notice] ${err.message}`);
      }
    };

    loadSavedAddress();
  }, []);

  // Itemized multi-origin logistics state
  const [packageCarriers, setPackageCarriers] = useState<ItemizedCarrierInfo[]>([]);

  // Fetch optimal carrier per product seller registered pickup address and destination pincode
  const fetchOptimalCarrier = async (destPin: string) => {
    setLoadingCarrier(true);
    let itemsToProcess = itemsList;
    if (itemsToProcess.length === 0) {
      itemsToProcess = [
        { name: 'Sneakers Pro', pincode: '122008' },
        { name: 'Linen Co-ord Set', pincode: '226005' },
      ];
    }

    const carriersResult: ItemizedCarrierInfo[] = [];

    for (const item of itemsToProcess) {
      const name = item.name || 'Cikka Product';
      const isSneakers = name.toLowerCase().includes('sneaker') || name.toLowerCase().includes('footwear') || name.toLowerCase().includes('nike');
      const isLinen = name.toLowerCase().includes('linen') || name.toLowerCase().includes('fabindia');
      const originPin = item.pincode || (isSneakers ? '122008' : isLinen ? '226005' : '122008');
      const originLoc = isSneakers ? 'Gurgaon Hub (122008)' : isLinen ? 'Lucknow Hub (226005)' : `Dispatch Hub (${originPin})`;
      const itemId = item.id || name.toLowerCase().replace(/\s+/g, '-');

      const queryParams = `toPincode=${destPin}&fromPincode=${originPin}&express=${isExpress}&productId=${itemId}`;

      let carrierData: any = null;
      try {
        const json = await apiRequest(`/shipway/optimal-carrier?${queryParams}`);
        if (json && json.success && json.selected_carrier) {
          carrierData = json.selected_carrier;
        }
      } catch (err: any) {
        console.warn(`[Carrier Fetch Notice] ${err.message}`);
      }

      if (!carrierData) {
        if (originPin === '122008') {
          carrierData = {
            courier_name: 'Xpressbees Express (0.5kg)',
            estimated_days: 4,
            selection_reason: 'Opted for 4-Day Delivery SLA from Gurgaon Hub',
          };
        } else if (originPin === '226005') {
          carrierData = {
            courier_name: 'Xpressbees (0.5kg)',
            estimated_days: 5,
            selection_reason: 'Selected Lowest Price from Lucknow Hub',
          };
        } else {
          carrierData = {
            courier_name: 'Delhivery (0.5kg)',
            estimated_days: 5,
            selection_reason: 'Optimal 3PL courier selected',
          };
        }
      }

      carriersResult.push({
        itemId,
        productName: name,
        originPincode: originPin,
        originLocation: originLoc,
        courierName: carrierData.courier_name,
        deliveryCharge: carrierData.delivery_charge || 0,
        estimatedDays: carrierData.estimated_days || 4,
        selectionReason: carrierData.selection_reason || 'Optimal 3PL rate selected',
      });
    }

    setPackageCarriers(carriersResult);
    if (carriersResult.length > 0) {
      setSelectedCarrier({
        carrier_id: 80652,
        courier_name: carriersResult.map(c => `${c.productName}: ${c.courierName}`).join(' | '),
        delivery_charge: 0,
        estimated_days: Math.max(...carriersResult.map(c => c.estimatedDays)),
        selection_reason: `${carriersResult.length} Package Hubs Evaluated for Destination`,
      });
    }
    setLoadingCarrier(false);
  };

  useEffect(() => {
    fetchOptimalCarrier(currentPincode);
  }, [address.fullAddr]);

  const openAddressSheet = () => {
    setAddressSheetVisible(true);
    Animated.spring(addressSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeAddressSheet = () => {
    Animated.timing(addressSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setAddressSheetVisible(false));
  };

  const handleSaveAddress = async () => {
    if (flatNo || street || pincode) {
      const newAddrStr = `${flatNo ? flatNo + ', ' : ''}${street}${city ? ', ' + city : ''}${pincode ? ' – ' + pincode : ''}`;
      const newAddressObj = {
        name: 'Home',
        fullAddr: newAddrStr,
        flatNo,
        street,
        landmark,
        pincode: pincode || currentPincode,
        city: city || 'Mumbai',
        phone: data?.phone || '9876543210',
      };

      setAddress({ name: 'Home', fullAddr: newAddrStr });

      // Save locally
      AsyncStorage.setItem('@cikka_saved_user_address', JSON.stringify(newAddressObj)).catch(() => {});

      // Save to backend API
      apiRequest('/user/address', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Home',
          phone: data?.phone || '9876543210',
          houseNo: flatNo,
          street,
          landmark,
          city: city || 'Mumbai',
          pincode: pincode || currentPincode,
          isDefault: true,
        }),
      }).catch(() => {});
    }
    closeAddressSheet();
  };


  // Add Card Sheet State
  const [cardSheetVisible, setCardSheetVisible] = useState(false);
  const cardSheetAnim = useRef(new Animated.Value(600)).current;

  // Saved card state
  const [cardInfo, setCardInfo] = useState({
    name: 'HDFC Regalia',
    last4: '4291'
  });

  // Card form fields
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const openCardSheet = () => {
    setCardSheetVisible(true);
    Animated.spring(cardSheetAnim, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  };

  const closeCardSheet = () => {
    Animated.timing(cardSheetAnim, {
      toValue: 600,
      duration: 250,
      useNativeDriver: true,
    }).start(() => setCardSheetVisible(false));
  };

  const handleSaveCard = () => {
    if (cardNumber.length >= 4) {
      setCardInfo({
        name: 'HDFC Regalia',
        last4: cardNumber.slice(-4)
      });
    }
    closeCardSheet();
  };

  const handlePay = () => {
    setErrorMsg('');
    setRazorpayModalVisible(true);
  };

  const handlePaymentSuccess = (result: { payment_id: string; order_id: string; message: string }) => {
    setRazorpayModalVisible(false);
    setPaying(false);
    clearCart().catch(() => {});
    onNavigate?.('mall-order-placed', {
      step: 'order-placed',
      total: `₹${grandTotal.toLocaleString('en-IN')}`,
      paymentId: result.payment_id,
      orderId: result.order_id,
      selectedCarrier: selectedCarrier,
      carrier: selectedCarrier?.courier_name || 'Delhivery (0.5kg)',
    });
  };

  const handlePaymentFailure = (msg: string) => {
    setRazorpayModalVisible(false);
    setPaying(false);
    if (msg && !msg.includes('cancelled by user')) {
      setErrorMsg(msg);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* Delivery Address Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>DELIVERY ADDRESS</Text>
            <TouchableOpacity onPress={openAddressSheet} activeOpacity={0.7} style={styles.editLinkBtn}>
              <CikkaIcon name="Edit3" color="#A78BFA" size={13} />
              <Text style={styles.purpleLink}>Add/Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.addrRow}>
            <View style={styles.pinCircle}>
              <CikkaIcon name="MapPin" color="#A78BFA" size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.addrName}>{address.name}</Text>
              <Text style={styles.addrText}>{address.fullAddr}</Text>
            </View>
          </View>
        </View>

        {/* Live Optimal Logistics Partner Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>
              LOGISTICS COURIER PARTNERS ({packageCarriers.length > 1 ? `${packageCarriers.length} SELLER HUBS` : 'AUTO-SELECTED'})
            </Text>
            <View style={{ backgroundColor: 'rgba(74, 222, 128, 0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
              <Text style={{ color: '#4ADE80', fontSize: 10, fontWeight: '700' }}>AUTO-OPTIMIZED</Text>
            </View>
          </View>

          {loadingCarrier ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <ActivityIndicator size="small" color="#A78BFA" />
              <Text style={{ fontSize: 13, color: 'rgba(255, 255, 255, 0.7)' }}>Evaluating optimal courier rates per seller hub...</Text>
            </View>
          ) : (
            packageCarriers.map((pkg, idx) => (
              <React.Fragment key={pkg.itemId || idx}>
                {idx > 0 && <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: 12 }} />}
                <View style={styles.addrRow}>
                  <View style={[styles.pinCircle, { backgroundColor: 'rgba(167, 139, 250, 0.18)' }]}>
                    <CikkaIcon name="Truck" color="#A78BFA" size={18} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={styles.addrName}>{pkg.productName}</Text>
                      <View style={{ backgroundColor: 'rgba(52, 211, 153, 0.15)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#34D399' }}>
                          {pkg.estimatedDays} DAYS SLA
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#A78BFA', marginTop: 3 }}>
                      Courier: {pkg.courierName}
                    </Text>
                     <Text style={[styles.addrText, { color: 'rgba(255, 255, 255, 0.7)', marginTop: 2 }]}>
                      Origin: {pkg.originLocation} → Destination: {currentPincode}
                    </Text>
                    {pkg.selectionReason && (
                      <Text style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.45)', marginTop: 3 }}>
                        {pkg.selectionReason}
                      </Text>
                    )}
                  </View>
                </View>
              </React.Fragment>
            ))
          )}
        </View>

        {/* Payment Method Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionLabel}>PAYMENT METHOD</Text>
            <View style={styles.pointsBadge}>
              <Text style={styles.pointsBadgeText}>FASTEST</Text>
            </View>
          </View>
          <View style={styles.payMethodRow}>
            <View style={styles.visaBox}>
              <CikkaIcon name="Zap" color="#A78BFA" size={18} />
            </View>
            <View>
              <Text style={styles.cardName}>Razorpay Secure Gateway</Text>
              <Text style={styles.cardNumber}>UPI / Cards / NetBanking / Wallets</Text>
            </View>
          </View>
        </View>

        {/* Bill Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardSectionLabel}>BILL DETAILS</Text>

          <View style={styles.billRow}>
            <View style={styles.billRowLeft}>
              <CikkaIcon name="ShoppingBag" color="rgba(255,255,255,0.6)" size={16} />
              <Text style={styles.billLabel}>Item Total</Text>
            </View>
            <Text style={styles.billVal}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.billRow}>
            <View style={styles.billRowLeft}>
              <CikkaIcon name="Truck" color="rgba(255,255,255,0.6)" size={16} />
              <Text style={styles.billLabel}>Delivery Fee</Text>
            </View>
            <Text style={[styles.billVal, { color: '#4ADE80' }]}>Free</Text>
          </View>

          <View style={styles.billRow}>
            <View style={styles.billRowLeft}>
              <CikkaIcon name="Tag" color="rgba(255,255,255,0.6)" size={16} />
              <Text style={styles.billLabel}>Discount</Text>
            </View>
            <Text style={[styles.billVal, { color: '#4ADE80' }]}>—</Text>
          </View>

          <View style={styles.dividerDashed} />

          <View style={styles.billRowGrand}>
            <Text style={styles.grandLabel}>Grand Total</Text>
            <Text style={styles.grandVal}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        {errorMsg ? (
          <Text style={{ color: '#F87171', fontSize: 12, fontWeight: '600', textAlign: 'center', marginBottom: 8 }}>
            {errorMsg}
          </Text>
        ) : null}
        <View style={styles.bottomSavingsRow}>
          <View>
            <Text style={styles.savingsLabel}>Total Savings</Text>
            <Text style={styles.savingsVal}>₹500.00</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.toPayLabel}>To Pay</Text>
            <Text style={styles.toPayVal}>₹{grandTotal.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.payBtn, paying && styles.payBtnDisabled]}
          onPress={handlePay}
          disabled={paying}
          activeOpacity={0.85}
        >
          <Text style={styles.payBtnText}>
            {paying ? 'Processing...' : 'Pay Securely'}
          </Text>
          {!paying && <CikkaIcon name="Lock" color="#fff" size={16} />}
        </TouchableOpacity>
      </View>

      {/* ── DELIVERY ADDRESS BOTTOM SHEET ── */}
      <Modal
        visible={addressSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeAddressSheet}
      >
        <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closeAddressSheet} />

        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: addressSheetAnim }] }]}>
          <LinearGradient
            colors={['#231C33', '#161222', '#0A0713']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Handle bar */}
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Delivery Address</Text>
            <TouchableOpacity onPress={closeAddressSheet} activeOpacity={0.7}>
              <Text style={styles.cancelLinkText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          {/* Locate on Map Button */}
          <TouchableOpacity style={styles.locateMapBtn} activeOpacity={0.85}>
            <View style={styles.locateMapIconBox}>
              <CikkaIcon name="MapPin" color="#A78BFA" size={16} />
            </View>
            <Text style={styles.locateMapText}>Locate on Map Automatically</Text>
          </TouchableOpacity>

          {/* Input Fields */}
          <View style={styles.formGap}>
            <TextInput
              style={styles.inputBox}
              placeholder="House/Flat No."
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={flatNo}
              onChangeText={setFlatNo}
            />

            <TextInput
              style={styles.inputBox}
              placeholder="Street/Locality"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={street}
              onChangeText={setStreet}
            />

            <TextInput
              style={styles.inputBox}
              placeholder="Landmark (Optional)"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={landmark}
              onChangeText={setLandmark}
            />

            <View style={styles.inputRowTwo}>
              <TextInput
                style={[styles.inputBox, { flex: 1 }]}
                placeholder="PIN Code"
                placeholderTextColor="rgba(255,255,255,0.4)"
                keyboardType="numeric"
                value={pincode}
                onChangeText={setPincode}
              />
              <TextInput
                style={[styles.inputBox, { flex: 1 }]}
                placeholder="City"
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={city}
                onChangeText={setCity}
              />
            </View>

            <TouchableOpacity style={styles.actionBtn} onPress={handleSaveAddress} activeOpacity={0.85}>
              <Text style={styles.actionBtnText}>Save & Continue</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      {/* ── ADD NEW CARD BOTTOM SHEET ── */}
      <Modal
        visible={cardSheetVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeCardSheet}
      >
        <BlurView intensity={40} tint="dark" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={closeCardSheet} />

        <Animated.View style={[styles.bottomSheet, { transform: [{ translateY: cardSheetAnim }] }]}>
          <LinearGradient
            colors={['#231C33', '#161222', '#0A0713']}
            locations={[0, 0.45, 1]}
            start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Handle bar */}
          <View style={styles.sheetHandle} />

          {/* Header */}
          <View style={styles.sheetHeaderRow}>
            <Text style={styles.sheetTitle}>Add New Card</Text>
          </View>

          {/* Form */}
          <View style={styles.formGap}>
            <View style={{ gap: 6 }}>
              <Text style={styles.fieldLabel}>CARD NUMBER (LAST 6 DIGITS)</Text>
              <TextInput
                style={[styles.inputBox, { fontFamily: 'monospace', letterSpacing: 2 }]}
                placeholder="0000  0000  0000  0000"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="numeric"
                maxLength={19}
                value={cardNumber}
                onChangeText={setCardNumber}
              />
            </View>

            <View style={styles.inputRowTwo}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.fieldLabel}>VALID THRU</Text>
                <TextInput
                  style={styles.inputBox}
                  placeholder="MM/YY"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  keyboardType="numeric"
                  maxLength={5}
                  value={expiry}
                  onChangeText={setExpiry}
                />
              </View>

              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.fieldLabel}>CVV</Text>
                <TextInput
                  style={styles.inputBox}
                  placeholder="CVV"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  keyboardType="numeric"
                  secureTextEntry
                  maxLength={4}
                  value={cvv}
                  onChangeText={setCvv}
                />
              </View>
            </View>

            <TouchableOpacity style={styles.actionBtn} onPress={handleSaveCard} activeOpacity={0.85}>
              <Text style={styles.actionBtnText}>Add Card</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      {/* Razorpay Secure Gateway Modal */}
      <RazorpayModal
        visible={razorpayModalVisible}
        amount={grandTotal}
        productName={itemsList.length > 0 ? itemsList.map((i: any) => i.name || 'Product').join(', ') : (data?.product?.name || data?.name || 'Cikka Mall Order')}
        description="Payment for Cikka Mall Order"
        pincode={currentPincode}
        express={isExpress}
        items={itemsList.length > 0 ? itemsList : (data?.product ? [data.product] : data?.name ? [data] : [])}
        onClose={() => setRazorpayModalVisible(false)}
        onSuccess={handlePaymentSuccess}
        onFailure={handlePaymentFailure}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09070C' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 160, gap: 16 },

  card: {
    backgroundColor: '#16131D',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  cardHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  cardSectionLabel: {
    fontSize: 10.5, fontWeight: '800', color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 0.8, textTransform: 'uppercase',
  },
  editLinkBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  purpleLink: { fontSize: 12, fontWeight: '700', color: '#8B5CF6' },

  addrRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  pinCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#271D3B',
    alignItems: 'center', justifyContent: 'center',
  },
  addrName: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  addrText: { fontSize: 12, color: 'rgba(255, 255, 255, 0.5)', lineHeight: 18 },

  payMethodRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  visaBox: {
    width: 44, height: 28, borderRadius: 8,
    backgroundColor: '#161C2E', borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  visaText: { fontSize: 12, fontWeight: '900', color: '#3B82F6', fontStyle: 'italic' },
  cardName: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 2 },
  cardNumber: { fontSize: 12, color: 'rgba(255, 255, 255, 0.45)', fontFamily: 'monospace' },

  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  billRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  billLabel: { fontSize: 13.5, color: 'rgba(255, 255, 255, 0.65)', fontWeight: '500' },
  billVal: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  dividerDashed: { height: 1, borderTopWidth: 1, borderColor: 'rgba(255, 255, 255, 0.1)', borderStyle: 'dashed', marginVertical: 14 },
  billRowGrand: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grandLabel: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  grandVal: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },

  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#09070C', borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 18, paddingTop: 14, paddingBottom: 28,
  },
  bottomSavingsRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14,
  },
  savingsLabel: { fontSize: 11, color: 'rgba(255, 255, 255, 0.45)', marginBottom: 2 },
  savingsVal: { fontSize: 14, fontWeight: '800', color: '#22C55E' },
  toPayLabel: { fontSize: 11, color: 'rgba(255, 255, 255, 0.45)', marginBottom: 2 },
  toPayVal: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },

  payBtn: {
    height: 54, borderRadius: 16, backgroundColor: '#7C3AED',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  payBtnDisabled: { opacity: 0.6 },
  payBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },

  /* ── Modal Bottom Sheets ── */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
    ...(Platform.OS === 'web' ? ({
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
    } as any) : {}),
  },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', alignSelf: 'center', marginBottom: 20 },
  bottomSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 32, borderTopRightRadius: 32,
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    overflow: 'hidden',
    paddingHorizontal: 20, paddingBottom: 38, paddingTop: 18,
    borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000', shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.6, shadowRadius: 24, elevation: 24,
  },
  sheetHeaderRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 20, marginTop: 4,
  },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  cancelLinkText: { fontSize: 14, fontWeight: '700', color: '#A78BFA' },

  locateMapBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: 'rgba(124, 58, 237, 0.14)', borderWidth: 1, borderColor: 'rgba(167, 139, 250, 0.3)',
    borderRadius: 18, height: 52, marginBottom: 18,
  },
  locateMapIconBox: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  locateMapText: { fontSize: 15, fontWeight: '800', color: '#fff' },

  formGap: { gap: 14 },
  fieldLabel: {
    fontSize: 10.5, fontWeight: '800', color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 2,
  },
  inputBox: {
    backgroundColor: '#151121', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16, height: 50, paddingHorizontal: 16,
    color: '#fff', fontSize: 14, fontWeight: '600',
  },
  inputRowTwo: { flexDirection: 'row', gap: 12 },

  actionBtn: {
    height: 52, borderRadius: 18, backgroundColor: '#7C3AED',
    alignItems: 'center', justifyContent: 'center', marginTop: 8,
  },
  actionBtnText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  pointsBadge: {
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
  },
  pointsBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#A78BFA',
    letterSpacing: 0.5,
  },
});

