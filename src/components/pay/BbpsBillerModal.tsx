import '@/utils/applyGlobalFont';
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import Svg, { Path, Rect, Line, Polyline, Circle, Polygon } from 'react-native-svg';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  getBbpsBillers,
  validateBbpsCustomer,
  fetchBbpsBill,
  BbpsBiller,
  BbpsBillDetails,
} from '@/api/cikkaPay';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface BbpsBillerModalProps {
  visible: boolean;
  category: string | null;
  onClose: () => void;
  onProceedToPayment: (billData: {
    platformBillId: string;
    billerId: string;
    billerName: string;
    amount: number;
    customerParams: Record<string, string>;
    dueDate?: string | null;
    customerName?: string | null;
  }) => void;
}

export function BbpsBillerModal({
  visible,
  category,
  onClose,
  onProceedToPayment,
}: BbpsBillerModalProps) {
  const [step, setStep] = useState<'biller_selection' | 'customer_form' | 'bill_preview'>('biller_selection');
  const [searchQuery, setSearchQuery] = useState('');
  const [billers, setBillers] = useState<BbpsBiller[]>([]);
  const [loadingBillers, setLoadingBillers] = useState(false);
  const [selectedBiller, setSelectedBiller] = useState<BbpsBiller | null>(null);

  // Form input values
  const [customerParams, setCustomerParams] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isVerifying, setIsVerifying] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetched bill details
  const [fetchedBill, setFetchedBill] = useState<BbpsBillDetails | null>(null);

  // Load billers when category changes
  useEffect(() => {
    if (visible && category) {
      setStep('biller_selection');
      setSearchQuery('');
      setSelectedBiller(null);
      setCustomerParams({});
      setFormErrors({});
      setFetchError(null);
      setFetchedBill(null);
      loadBillers(category);
    }
  }, [visible, category]);

  const loadBillers = async (cat: string, search?: string) => {
    setLoadingBillers(true);
    try {
      const data = await getBbpsBillers(cat, search);
      setBillers(data);
    } catch (_err) {
      // Fallback handled gracefully
    } finally {
      setLoadingBillers(false);
    }
  };

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
    if (category) {
      loadBillers(category, text);
    }
  };

  const handleSelectBiller = (biller: BbpsBiller) => {
    setSelectedBiller(biller);
    setCustomerParams({});
    setFormErrors({});
    setFetchError(null);
    setStep('customer_form');
  };

  const handleParamChange = (paramId: string, value: string) => {
    setCustomerParams((prev) => ({ ...prev, [paramId]: value }));
    if (formErrors[paramId]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[paramId];
        return next;
      });
    }
  };

  const handleValidateAndFetch = async () => {
    if (!selectedBiller) return;

    // Validate mandatory fields
    const errors: Record<string, string> = {};
    for (const p of selectedBiller.customerParams) {
      const val = customerParams[p.paramId];
      if (p.isMandatory && (!val || val.trim() === '')) {
        errors[p.paramId] = `${p.paramName} is required`;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsVerifying(true);
    setFetchError(null);

    try {
      // Step A: Customer validation (if supported)
      try {
        const validation = await validateBbpsCustomer(selectedBiller.billerId, customerParams);
        if (!validation.isValid && validation.validationStatus === 'INVALID') {
          setFetchError(validation.message || 'Customer details validation failed.');
          setIsVerifying(false);
          return;
        }
      } catch (_valErr) {
        // Optional pre-validation fallback
      }

      // Step B: Fetch Bill
      const bill = await fetchBbpsBill(selectedBiller.billerId, customerParams);
      setFetchedBill(bill);
      setStep('bill_preview');
    } catch (err: any) {
      setFetchError(err.message || 'Unable to fetch bill. Please verify your details.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleConfirmPay = () => {
    if (!fetchedBill || !selectedBiller) return;
    onClose();
    onProceedToPayment({
      platformBillId: fetchedBill.platformBillId,
      billerId: selectedBiller.billerId,
      billerName: selectedBiller.billerName,
      amount: fetchedBill.amount,
      customerParams,
      dueDate: fetchedBill.dueDate,
      customerName: fetchedBill.customerName,
    });
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            {step !== 'biller_selection' ? (
              <TouchableOpacity
                style={styles.backBtn}
                activeOpacity={0.7}
                onPress={() => {
                  if (step === 'bill_preview') setStep('customer_form');
                  else setStep('biller_selection');
                }}
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                  <Polyline points="15 18 9 12 15 6" />
                </Svg>
              </TouchableOpacity>
            ) : (
              <View style={styles.headerLeftIcon}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth={2}>
                  <Circle cx="12" cy="12" r="10" />
                  <Path d="M12 6v6l4 2" />
                </Svg>
              </View>
            )}

            <View style={styles.headerTitleWrap}>
              <Text style={styles.sheetTitle}>
                {step === 'biller_selection' && (category ? `${category} Billers` : 'Select Provider')}
                {step === 'customer_form' && (selectedBiller?.billerName || 'Enter Details')}
                {step === 'bill_preview' && 'Bill Details'}
              </Text>
              <Text style={styles.sheetSubtitle}>
                {step === 'biller_selection' && 'Bharat BillPay System (BBPS)'}
                {step === 'customer_form' && selectedBiller?.category}
                {step === 'bill_preview' && 'Verified Bill Summary'}
              </Text>
            </View>

            <TouchableOpacity style={styles.closeBtn} activeOpacity={0.7} onPress={onClose}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Line x1="18" y1="6" x2="6" y2="18" />
                <Line x1="6" y1="6" x2="18" y2="18" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* ── STEP 1: BILLER SELECTION ── */}
          {step === 'biller_selection' && (
            <View style={styles.stepContent}>
              {/* Search Box */}
              <View style={styles.searchBar}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2}>
                  <Circle cx="11" cy="11" r="8" />
                  <Line x1="21" y1="21" x2="16.65" y2="16.65" />
                </Svg>
                <TextInput
                  style={styles.searchInput}
                  placeholder={`Search ${category || 'biller'}...`}
                  placeholderTextColor="#64748b"
                  value={searchQuery}
                  onChangeText={handleSearchChange}
                  autoCapitalize="none"
                />
              </View>

              {loadingBillers ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color="#a855f7" />
                  <Text style={styles.loadingText}>Fetching BBPS registered billers...</Text>
                </View>
              ) : (
                <ScrollView style={styles.billersList} showsVerticalScrollIndicator={false}>
                  {billers.map((b) => (
                    <TouchableOpacity
                      key={b.billerId}
                      style={styles.billerCard}
                      activeOpacity={0.75}
                      onPress={() => handleSelectBiller(b)}
                    >
                      <View style={styles.billerLogoBox}>
                        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth={2}>
                          <Rect x="3" y="3" width="18" height="18" rx="4" />
                          <Line x1="3" y1="9" x2="21" y2="9" />
                          <Line x1="9" y1="21" x2="9" y2="9" />
                        </Svg>
                      </View>
                      <View style={styles.billerInfo}>
                        <Text style={styles.billerNameText} numberOfLines={1}>{b.billerName}</Text>
                        <Text style={styles.billerAreaText}>{b.coverageArea || 'Pan India'}</Text>
                      </View>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth={2.4}>
                        <Polyline points="9 18 15 12 9 6" />
                      </Svg>
                    </TouchableOpacity>
                  ))}
                  {billers.length === 0 && (
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyText}>No registered billers found.</Text>
                    </View>
                  )}
                </ScrollView>
              )}
            </View>
          )}

          {/* ── STEP 2: DYNAMIC CUSTOMER FORM ── */}
          {step === 'customer_form' && selectedBiller && (
            <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
              <View style={styles.billerPill}>
                <Text style={styles.billerPillText}>{selectedBiller.billerName}</Text>
              </View>

              {fetchError && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{fetchError}</Text>
                </View>
              )}

              {/* Dynamic Inputs */}
              {selectedBiller.customerParams.map((param) => (
                <View key={param.paramId} style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    {param.paramName} {param.isMandatory && <Text style={{ color: '#ef4444' }}>*</Text>}
                  </Text>
                  <TextInput
                    style={[
                      styles.paramTextInput,
                      formErrors[param.paramId] ? styles.inputErrorBorder : null,
                    ]}
                    placeholder={param.hint || `Enter ${param.paramName}`}
                    placeholderTextColor="#64748b"
                    keyboardType={param.dataType === 'NUMERIC' ? 'numeric' : 'default'}
                    autoCapitalize={param.dataType === 'ALPHANUMERIC' ? 'characters' : 'none'}
                    value={customerParams[param.paramId] || ''}
                    onChangeText={(val) => handleParamChange(param.paramId, val)}
                  />
                  {formErrors[param.paramId] && (
                    <Text style={styles.fieldErrorText}>{formErrors[param.paramId]}</Text>
                  )}
                  {param.hint && !formErrors[param.paramId] && (
                    <Text style={styles.hintText}>{param.hint}</Text>
                  )}
                </View>
              ))}

              {/* BBPS Protection Note */}
              <View style={styles.bbpsBadgeRow}>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth={2.4}>
                  <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </Svg>
                <Text style={styles.bbpsBadgeText}>Direct Bharat BillPay Gateway Verification</Text>
              </View>

              {/* Submit Button */}
              <TouchableOpacity
                style={[styles.primaryActionBtn, isVerifying && { opacity: 0.7 }]}
                activeOpacity={0.8}
                disabled={isVerifying}
                onPress={handleValidateAndFetch}
              >
                <LinearGradient
                  colors={['#7c3aed', '#6366f1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientBtnBg}
                >
                  {isVerifying ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Fetch Outstanding Bill</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          )}

          {/* ── STEP 3: BILL PREVIEW & CONFIRMATION ── */}
          {step === 'bill_preview' && fetchedBill && selectedBiller && (
            <ScrollView style={styles.stepContent} showsVerticalScrollIndicator={false}>
              {/* Highlight Amount Card */}
              <View style={styles.amountHeroCard}>
                <Text style={styles.heroSubLabel}>TOTAL AMOUNT DUE</Text>
                <Text style={styles.heroAmountText}>₹{fetchedBill.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</Text>
                {fetchedBill.dueDate && (
                  <View style={styles.dueDateBadge}>
                    <Text style={styles.dueDateText}>Due on {fetchedBill.dueDate}</Text>
                  </View>
                )}
              </View>

              {/* Details Breakdown */}
              <View style={styles.billDetailsCard}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Biller</Text>
                  <Text style={styles.detailValue} numberOfLines={1}>{selectedBiller.billerName}</Text>
                </View>
                {fetchedBill.customerName && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Customer Name</Text>
                    <Text style={styles.detailValue}>{fetchedBill.customerName}</Text>
                  </View>
                )}
                {fetchedBill.billerBillId && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Bill Number</Text>
                    <Text style={styles.detailValue}>{fetchedBill.billerBillId}</Text>
                  </View>
                )}
                {fetchedBill.taxes !== null && fetchedBill.taxes !== undefined && fetchedBill.taxes > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Taxes &amp; GST</Text>
                    <Text style={styles.detailValue}>₹{fetchedBill.taxes.toFixed(2)}</Text>
                  </View>
                )}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>BBPS Status</Text>
                  <Text style={[styles.detailValue, { color: '#10b981', fontWeight: '700' }]}>UNPAID (Eligible)</Text>
                </View>
              </View>

              {/* Rewards Teaser */}
              <View style={styles.rewardsTeaser}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth={2}>
                  <Polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </Svg>
                <Text style={styles.rewardsTeaserText}>
                  Earn Instant Cashback &amp; {Math.round(fetchedBill.amount / 10)} CI Points on this bill!
                </Text>
              </View>

              {/* Proceed to Payment Button */}
              <TouchableOpacity
                style={styles.primaryActionBtn}
                activeOpacity={0.8}
                onPress={handleConfirmPay}
              >
                <LinearGradient
                  colors={['#7c3aed', '#6366f1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.gradientBtnBg}
                >
                  <Text style={styles.primaryBtnText}>
                    Proceed to Pay ₹{fetchedBill.amount.toLocaleString('en-IN')}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheetContainer: {
    backgroundColor: '#0c0a12',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    maxHeight: SCREEN_HEIGHT * 0.88,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  headerLeftIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(168,85,247,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerTitleWrap: {
    flex: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.2,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161224',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#ffffff',
  },
  loadingBox: {
    paddingVertical: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#94a3b8',
    fontSize: 13,
    marginTop: 10,
  },
  billersList: {
    maxHeight: 380,
  },
  billerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  billerLogoBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(168,85,247,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  billerInfo: {
    flex: 1,
  },
  billerNameText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  billerAreaText: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 2,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 13,
  },
  billerPill: {
    backgroundColor: 'rgba(168,85,247,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  billerPillText: {
    color: '#c084fc',
    fontSize: 12,
    fontWeight: '600',
  },
  errorBanner: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.25)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    color: '#f87171',
    fontSize: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  paramTextInput: {
    backgroundColor: '#161224',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    color: '#ffffff',
    fontSize: 14,
  },
  inputErrorBorder: {
    borderColor: '#ef4444',
  },
  fieldErrorText: {
    color: '#ef4444',
    fontSize: 11,
    marginTop: 4,
  },
  hintText: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 4,
  },
  bbpsBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 4,
  },
  bbpsBadgeText: {
    color: '#10b981',
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '500',
  },
  primaryActionBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 6,
    marginBottom: 16,
  },
  gradientBtnBg: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  amountHeroCard: {
    backgroundColor: '#18122b',
    borderWidth: 1,
    borderColor: 'rgba(168,85,247,0.25)',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroSubLabel: {
    color: '#a855f7',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroAmountText: {
    color: '#ffffff',
    fontSize: 34,
    fontWeight: '800',
    marginVertical: 6,
    letterSpacing: -0.5,
  },
  dueDateBadge: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dueDateText: {
    color: '#f87171',
    fontSize: 11,
    fontWeight: '600',
  },
  billDetailsCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  detailLabel: {
    color: '#94a3b8',
    fontSize: 13,
  },
  detailValue: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
    maxWidth: '60%',
    textAlign: 'right',
  },
  rewardsTeaser: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(234,179,8,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(234,179,8,0.2)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  rewardsTeaserText: {
    color: '#fde047',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
});
