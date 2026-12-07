import '@/utils/applyGlobalFont';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BackHandler,
  Dimensions,
  FlatList,
  Image,
  InteractionManager,
  Keyboard,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  Easing as REasing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CikkaIcon } from '../CikkaComponents';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface BankItem {
  id: string;
  name: string;
  network: 'VISA' | 'MASTERCARD' | 'RUPAY' | 'AMEX';
  bgGradient: [string, string, string];
  logoComponent: React.ReactNode;
  logoSource?: any;
  aliases?: string;
}

// ── Official Authentic Bank Logo Asset Map (all 96x96 optimized PNGs <= 21 KB) ──
export const BANK_IMAGE_MAP: Record<string, any> = {
  hdfc: require('../../../assets/images/banks/hdfc.png'),
  hdfc_pixel: require('../../../assets/images/banks/hdfc_pixel.png'),
  sbi: require('../../../assets/images/banks/sbi.png'),
  icici: require('../../../assets/images/banks/icici.png'),
  axis: require('../../../assets/images/banks/axis.png'),
  idfc: require('../../../assets/images/banks/idfc.png'),
  kotak: require('../../../assets/images/banks/kotak.png'),
  rbl: require('../../../assets/images/banks/rbl.png'),
  bob: require('../../../assets/images/banks/baroda.png'),
  yes: require('../../../assets/images/banks/yes.png'),
  indusind: require('../../../assets/images/banks/indusind.png'),
  federal: require('../../../assets/images/banks/federal.png'),
  canara: require('../../../assets/images/banks/canara.png'),
  au: require('../../../assets/images/banks/au.png'),
  pnb: require('../../../assets/images/banks/pnb.png'),
  hsbc: require('../../../assets/images/banks/hsbc.png'),
  sbm: require('../../../assets/images/banks/sbm.png'),
  union: require('../../../assets/images/banks/union.png'),
  dbs: require('../../../assets/images/banks/dbs.png'),
  indian: require('../../../assets/images/banks/indian.png'),
  iob: require('../../../assets/images/banks/iob.png'),
  csb_one: require('../../../assets/images/banks/csb_one.png'),
  boi: require('../../../assets/images/banks/boi.png'),
  idbi: require('../../../assets/images/banks/idbi.png'),
  bandhan: require('../../../assets/images/banks/bandhan.png'),
};

export const RealBankLogo: React.FC<{
  bankId: string;
  size?: number;
  style?: any;
}> = ({ bankId, size = 26, style }) => {
  const source = BANK_IMAGE_MAP[bankId];
  if (!source) return null;
  return (
    <Image
      source={source}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
    />
  );
};

export const CIKKA_BANKS: BankItem[] = [
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    network: 'VISA',
    bgGradient: ['#07152b', '#004c8f', '#031b38'],
    logoSource: BANK_IMAGE_MAP.hdfc,
    logoComponent: <RealBankLogo bankId="hdfc" size={26} />,
  },
  {
    id: 'hdfc_pixel',
    name: 'HDFC Bank Pixel',
    network: 'VISA',
    bgGradient: ['#0c1026', '#312e81', '#090d1f'],
    logoSource: BANK_IMAGE_MAP.hdfc_pixel,
    logoComponent: <RealBankLogo bankId="hdfc_pixel" size={26} />,
    aliases: 'pixel play born digital hdfc',
  },
  {
    id: 'sbi',
    name: 'SBI Card',
    network: 'MASTERCARD',
    bgGradient: ['#091a33', '#1e4b85', '#0c2340'],
    logoSource: BANK_IMAGE_MAP.sbi,
    logoComponent: <RealBankLogo bankId="sbi" size={26} />,
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    network: 'VISA',
    bgGradient: ['#2b0b08', '#a32a19', '#40100c'],
    logoSource: BANK_IMAGE_MAP.icici,
    logoComponent: <RealBankLogo bankId="icici" size={26} />,
  },
  {
    id: 'axis',
    name: 'Axis Bank',
    network: 'MASTERCARD',
    bgGradient: ['#280816', '#861f41', '#3b091e'],
    logoSource: BANK_IMAGE_MAP.axis,
    logoComponent: <RealBankLogo bankId="axis" size={26} />,
  },
  {
    id: 'idfc',
    name: 'IDFC FIRST Bank',
    network: 'VISA',
    bgGradient: ['#29080c', '#80101f', '#3d0a10'],
    logoSource: BANK_IMAGE_MAP.idfc,
    logoComponent: <RealBankLogo bankId="idfc" size={26} />,
  },
  {
    id: 'kotak',
    name: 'Kotak Mahindra Bank',
    network: 'VISA',
    bgGradient: ['#210909', '#c41212', '#3b0b0b'],
    logoSource: BANK_IMAGE_MAP.kotak,
    logoComponent: <RealBankLogo bankId="kotak" size={26} />,
  },
  {
    id: 'rbl',
    name: 'RBL Bank',
    network: 'MASTERCARD',
    bgGradient: ['#0c182b', '#17386d', '#0a172e'],
    logoSource: BANK_IMAGE_MAP.rbl,
    logoComponent: <RealBankLogo bankId="rbl" size={26} />,
  },
  {
    id: 'bob',
    name: 'BoB',
    network: 'RUPAY',
    bgGradient: ['#2e1206', '#c45508', '#381607'],
    logoSource: BANK_IMAGE_MAP.bob,
    logoComponent: <RealBankLogo bankId="bob" size={26} />,
    aliases: 'bank of baroda bobcard',
  },
  {
    id: 'yes',
    name: 'YES Bank',
    network: 'MASTERCARD',
    bgGradient: ['#0a1b33', '#0d448a', '#082044'],
    logoSource: BANK_IMAGE_MAP.yes,
    logoComponent: <RealBankLogo bankId="yes" size={26} />,
  },
  {
    id: 'indusind',
    name: 'IndusInd Bank',
    network: 'VISA',
    bgGradient: ['#240b08', '#7d1c13', '#360f0a'],
    logoSource: BANK_IMAGE_MAP.indusind,
    logoComponent: <RealBankLogo bankId="indusind" size={26} />,
  },
  {
    id: 'federal',
    name: 'Federal Bank',
    network: 'VISA',
    bgGradient: ['#083344', '#0d9488', '#042f2e'],
    logoSource: BANK_IMAGE_MAP.federal,
    logoComponent: <RealBankLogo bankId="federal" size={26} />,
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    network: 'RUPAY',
    bgGradient: ['#0a1e30', '#0e5c94', '#082136'],
    logoSource: BANK_IMAGE_MAP.canara,
    logoComponent: <RealBankLogo bankId="canara" size={26} />,
  },
  {
    id: 'au',
    name: 'AU Bank',
    network: 'VISA',
    bgGradient: ['#240b28', '#771a8a', '#360a3d'],
    logoSource: BANK_IMAGE_MAP.au,
    logoComponent: <RealBankLogo bankId="au" size={26} />,
    aliases: 'au small finance bank',
  },
  {
    id: 'pnb',
    name: 'Punjab National Bank',
    network: 'RUPAY',
    bgGradient: ['#2b0b14', '#91183c', '#3d0c1b'],
    logoSource: BANK_IMAGE_MAP.pnb,
    logoComponent: <RealBankLogo bankId="pnb" size={26} />,
  },
  {
    id: 'hsbc',
    name: 'HSBC',
    network: 'VISA',
    bgGradient: ['#1f0b0d', '#94131d', '#2e090b'],
    logoSource: BANK_IMAGE_MAP.hsbc,
    logoComponent: <RealBankLogo bankId="hsbc" size={26} />,
  },
  {
    id: 'sbm',
    name: 'SBM Bank India Limited',
    network: 'VISA',
    bgGradient: ['#0c192b', '#1e3a8a', '#081221'],
    logoSource: BANK_IMAGE_MAP.sbm,
    logoComponent: <RealBankLogo bankId="sbm" size={26} />,
    aliases: 'sbm credilio niyo stepup',
  },
  {
    id: 'union',
    name: 'Union Bank of India',
    network: 'RUPAY',
    bgGradient: ['#260c14', '#8a1f38', '#330b17'],
    logoSource: BANK_IMAGE_MAP.union,
    logoComponent: <RealBankLogo bankId="union" size={26} />,
  },
  {
    id: 'dbs',
    name: 'DBS Bank',
    network: 'MASTERCARD',
    bgGradient: ['#24090b', '#b91c1c', '#330b0d'],
    logoSource: BANK_IMAGE_MAP.dbs,
    logoComponent: <RealBankLogo bankId="dbs" size={26} />,
    aliases: 'digibank',
  },
  {
    id: 'indian',
    name: 'Indian Bank',
    network: 'RUPAY',
    bgGradient: ['#0b1a33', '#1e40af', '#071226'],
    logoSource: BANK_IMAGE_MAP.indian,
    logoComponent: <RealBankLogo bankId="indian" size={26} />,
  },
  {
    id: 'iob',
    name: 'IOB',
    network: 'VISA',
    bgGradient: ['#091c33', '#1d4ed8', '#071529'],
    logoSource: BANK_IMAGE_MAP.iob,
    logoComponent: <RealBankLogo bankId="iob" size={26} />,
    aliases: 'indian overseas bank',
  },
  {
    id: 'csb_one',
    name: 'CSB One',
    network: 'VISA',
    bgGradient: ['#161822', '#2d3748', '#0d1117'],
    logoSource: BANK_IMAGE_MAP.csb_one,
    logoComponent: <RealBankLogo bankId="csb_one" size={26} />,
    aliases: 'onecard catholic syrian bank',
  },
  {
    id: 'boi',
    name: 'Bank of India',
    network: 'RUPAY',
    bgGradient: ['#241408', '#945314', '#381d09'],
    logoSource: BANK_IMAGE_MAP.boi,
    logoComponent: <RealBankLogo bankId="boi" size={26} />,
  },
  {
    id: 'idbi',
    name: 'IDBI Bank',
    network: 'VISA',
    bgGradient: ['#09211d', '#047857', '#071c18'],
    logoSource: BANK_IMAGE_MAP.idbi,
    logoComponent: <RealBankLogo bankId="idbi" size={26} />,
  },
  {
    id: 'bandhan',
    name: 'Bandhan Bank',
    network: 'VISA',
    bgGradient: ['#0a162b', '#00478f', '#071224'],
    logoSource: BANK_IMAGE_MAP.bandhan,
    logoComponent: <RealBankLogo bankId="bandhan" size={26} />,
  },
];

export interface BankPickerModalProps {
  visible: boolean;
  selectedBankId: string;
  onSelectBank: (bank: BankItem) => void;
  onClose: () => void;
  /** Slide the sheet away first, then report the selection (parent closes on select). */
  closeOnSelect?: boolean;
  /**
   * Render inside the parent screen instead of a native Modal window. The sheet is
   * pre-mounted while idle and stays mounted, so opening/closing only runs the
   * native-driver slide/fade — no dialog window creation or list re-mount.
   */
  inline?: boolean;
}

export interface BankPickerHandle {
  /** Start the open animation immediately (inline mode) — no parent re-render needed. */
  open: () => void;
}

const BankPickerModalImpl = React.forwardRef<BankPickerHandle, BankPickerModalProps>(({
  visible,
  selectedBankId,
  onSelectBank: onSelectBankProp,
  onClose: onCloseProp,
  closeOnSelect = false,
  inline = false,
}, ref) => {
  // Stable callbacks: parents pass inline arrows; keep rows from re-rendering on every parent render.
  const onSelectBankRef = React.useRef(onSelectBankProp);
  onSelectBankRef.current = onSelectBankProp;
  const onCloseRef = React.useRef(onCloseProp);
  onCloseRef.current = onCloseProp;
  const onSelectBank = useCallback((bank: BankItem) => onSelectBankRef.current(bank), []);
  const onCloseNotify = useCallback(() => onCloseRef.current(), []);
  const [search, setSearch] = useState('');
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = Math.min(windowWidth, windowHeight) >= 560;
  const isCompactTabletHeight = isTablet && windowHeight < 850;
  // UI-thread (Reanimated) values: immune to RN-Animated/Fabric commit snapping.
  const OFFSCREEN_Y = SCREEN_HEIGHT || 750;
  const backdropOpacity = useSharedValue(0);
  const sheetY = useSharedValue(OFFSCREEN_Y);
  const [rendered, setRendered] = useState(visible);
  const selectingRef = React.useRef(false);
  // Inline mode: open/close are driven purely by native-driver Animated values.
  // NO React state changes happen while the sheet is moving — on Fabric, re-rendering an
  // Animated view mid native-animation snaps it back to its JS value for a frame (stutter/flicker).
  const openRef = React.useRef(false);
  const pendingOpenRef = React.useRef(false);
  // 1 = hidden (backdrop moved off-screen so it can't eat touches), 0 = shown.
  const gate = useSharedValue(1);
  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
    transform: [{ translateY: gate.value === 1 ? 20000 : 0 }],
  }));
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetY.value }],
  }));

  const animateIn = useCallback(() => {
    gate.value = 0;
    sheetY.value = OFFSCREEN_Y;
    backdropOpacity.value = 0;
    backdropOpacity.value = withTiming(1, { duration: 200, easing: REasing.out(REasing.cubic) });
    sheetY.value = withTiming(0, { duration: 220, easing: REasing.out(REasing.cubic) });
  }, [OFFSCREEN_Y, backdropOpacity, gate, sheetY]);

  const animateOut = useCallback((done?: () => void) => {
    backdropOpacity.value = withTiming(0, { duration: 160, easing: REasing.in(REasing.cubic) });
    sheetY.value = withTiming(
      OFFSCREEN_Y,
      { duration: 190, easing: REasing.bezier(0.32, 0, 0.67, 0) },
      (finished) => {
        if (finished) {
          gate.value = 1;
          if (done) runOnJS(done)();
        }
      }
    );
  }, [OFFSCREEN_Y, backdropOpacity, gate, sheetY]);

  const inlineOpenNow = useCallback(() => {
    if (!rendered) {
      // Tapped before the idle pre-mount finished: mount first, open right after commit.
      pendingOpenRef.current = true;
      setRendered(true);
      return;
    }
    selectingRef.current = false;
    openRef.current = true;
    animateIn(); // UI-thread animation, no re-render
  }, [rendered, animateIn]);

  useEffect(() => {
    if (rendered && pendingOpenRef.current) {
      pendingOpenRef.current = false;
      const raf = requestAnimationFrame(() => inlineOpenNow());
      return () => cancelAnimationFrame(raf);
    }
  }, [rendered, inlineOpenNow]);

  /** Runs after the sheet is fully off-screen: now it's safe to touch React state. */
  const afterInlineClosed = useCallback(() => {
    setSearch((prev) => (prev === '' ? prev : ''));
  }, []);

  React.useImperativeHandle(ref, () => ({ open: inlineOpenNow }), [inlineOpenNow]);

  const onClose = useCallback(() => {
    if (!inline) {
      onCloseNotify();
      return;
    }
    if (!openRef.current) return;
    openRef.current = false;
    Keyboard.dismiss();
    animateOut(() => {
      afterInlineClosed();
      onCloseNotify();
    });
  }, [inline, animateOut, onCloseNotify, afterInlineClosed]);

  useEffect(() => {
    if (!inline || rendered) return;
    const task = InteractionManager.runAfterInteractions(() => setRendered(true));
    return () => task.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inline]);

  useEffect(() => {
    if (!inline) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!openRef.current) return false;
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [inline, onClose]);

  // Responsive bottom padding ensuring Done button sits cleanly above Android nav bar & iOS home indicator
  const bottomNavPadding = Math.max(insets.bottom + 16, Platform.OS === 'android' ? 36 : 24);

  const filteredBanks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CIKKA_BANKS;
    return CIKKA_BANKS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q) ||
        (b.aliases && b.aliases.includes(q))
    );
  }, [search]);

  useEffect(() => {
    if (inline) {
      if (visible && !openRef.current) inlineOpenNow();
      return;
    }
    if (visible) {
      selectingRef.current = false;
      setSearch('');
      setRendered(true);
      const raf = requestAnimationFrame(() => animateIn());
      return () => cancelAnimationFrame(raf);
    } else if (rendered) {
      animateOut(() => setRendered(false));
    }
  }, [visible]);

  const renderBankItem = useCallback(
    ({ item: bank }: { item: BankItem }) => {
      const isSelected = bank.id === selectedBankId;
      return (
        <TouchableOpacity
          style={[
            styles.bankItem,
            isTablet && styles.bankItemTablet,
            isSelected && styles.bankItemSelected,
          ]}
          onPress={() => {
            Keyboard.dismiss();
            if (!closeOnSelect) {
              onSelectBank(bank);
              return;
            }
            if (selectingRef.current) return;
            selectingRef.current = true;
            openRef.current = false;
            // Close on the UI thread first; every React update (new bank, search reset)
            // happens only after the sheet is fully off-screen.
            animateOut(() => {
              if (inline) afterInlineClosed();
              onSelectBank(bank);
            });
          }}
          activeOpacity={0.7}
        >
          <View style={[styles.bankLeft, isTablet && styles.bankLeftTablet]}>
            <View style={[styles.logoWrap, isTablet && styles.logoWrapTablet]}>
              {bank.logoSource || BANK_IMAGE_MAP[bank.id] ? (
                <Image
                  source={bank.logoSource || BANK_IMAGE_MAP[bank.id]}
                  style={[styles.bankLogoImg, isTablet && styles.bankLogoImgTablet]}
                  resizeMode="contain"
                  fadeDuration={0}
                />
              ) : (
                bank.logoComponent || (
                  <CikkaIcon name="CreditCard" size={isTablet ? 28 : 24} color="#18181b" />
                )
              )}
            </View>
            <Text style={[styles.bankName, isTablet && styles.bankNameTablet]} numberOfLines={1}>
              {bank.name}
            </Text>
          </View>

          <View
            style={[
              styles.radioCircle,
              isTablet && styles.radioCircleTablet,
              isSelected && { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
            ]}
          >
            {isSelected && <CikkaIcon name="Check" size={isTablet ? 14 : 12} color="#fff" />}
          </View>
        </TouchableOpacity>
      );
    },
    [selectedBankId, isTablet, onSelectBank, closeOnSelect, inline, animateOut, afterInlineClosed]
  );

  if (!visible && !rendered) return null;

  const sheetContent = (
    <View style={[styles.overlay, isTablet && styles.overlayTablet]} pointerEvents="box-none">
      {/* Stationary Ambient Blur Backdrop descending across full screen */}
      {/* Plain tint backdrop (no live blur) — keeps the popup opening instantly */}
      <Reanimated.View style={[StyleSheet.absoluteFill, styles.backdropTint, backdropStyle]}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
      </Reanimated.View>
      <Reanimated.View
        style={[
          styles.sheet,
          isTablet && [
            styles.sheetTablet,
            { maxWidth: Math.min(windowWidth - 72, 640) },
          ],
          sheetStyle,
        ]}
      >
        {/* Header */}
        <View style={[styles.header, isTablet && styles.headerTablet]}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text
              style={[
                styles.title,
                isTablet && (isCompactTabletHeight ? styles.titleTabletCompact : styles.titleTablet),
              ]}
            >
              Select Bank Issuer
            </Text>
            <Text
              style={[
                styles.subtitle,
                isTablet && (isCompactTabletHeight ? styles.subtitleTabletCompact : styles.subtitleTablet),
              ]}
            >
              Select your credit card issuing bank
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, isTablet && styles.closeBtnTablet]}
            activeOpacity={0.7}
          >
            <CikkaIcon name="X" size={isTablet ? 22 : 18} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={[styles.searchBox, isTablet && styles.searchBoxTablet]}>
          <CikkaIcon name="Search" size={isTablet ? 19 : 16} color="#999" />
          <TextInput
            style={[styles.searchInput, isTablet && styles.searchInputTablet]}
            placeholder="Search bank..."
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* List */}
        <FlatList
          data={filteredBanks}
          keyExtractor={(item) => item.id}
          renderItem={renderBankItem}
          style={styles.list}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="on-drag"
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          ListFooterComponent={<View style={{ height: 12 }} />}
        />

        {/* Done CTA Button with Android Nav Bar Safe Area Padding */}
        <View style={[styles.doneBtnWrap, { paddingBottom: bottomNavPadding }]}>
          <TouchableOpacity
            style={[styles.doneBtn, isTablet && styles.doneBtnTablet]}
            onPress={onClose}
            activeOpacity={0.88}
          >
            <Text style={[styles.doneBtnText, isTablet && styles.doneBtnTextTablet]}>Done</Text>
          </TouchableOpacity>
        </View>
      </Reanimated.View>
    </View>
  );

  if (inline) {
    return (
      <View
        style={[StyleSheet.absoluteFill, styles.inlineHost]}
        pointerEvents="box-none"
      >
        {sheetContent}
      </View>
    );
  }

  return (
    <Modal
      visible={true}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {sheetContent}
    </Modal>
  );
});

export const BankPickerModal = React.memo(BankPickerModalImpl, (prev, next) =>
  prev.visible === next.visible &&
  prev.selectedBankId === next.selectedBankId &&
  prev.closeOnSelect === next.closeOnSelect &&
  prev.inline === next.inline
);

const styles = StyleSheet.create({
  inlineHost: {
    zIndex: 1000,
    elevation: 1000,
  },
  backdropTint: {
    backgroundColor: 'rgba(0, 0, 0, 0.32)',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '78%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    color: '#09090b',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f4f4f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f4f4f5',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
    marginVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: '#0f172a',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  list: {
    flex: 1,
  },
  bankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  bankItemSelected: {
    backgroundColor: '#f8fafc',
  },
  bankLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginRight: 12,
  },
  logoWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  bankLogoImg: {
    width: 36,
    height: 36,
  },
  bankName: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14.5,
    color: '#0f172a',
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnWrap: {
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
  },
  doneBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#09090b',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  doneBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: '#ffffff',
    letterSpacing: 0.2,
  },
  // Tablet / iPad responsive overrides (phones remain unchanged)
  overlayTablet: {
    paddingHorizontal: 36,
  },
  sheetTablet: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingTop: 26,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
  headerTablet: {
    paddingBottom: 18,
  },
  titleTablet: {
    fontSize: 25,
    letterSpacing: -0.5,
  },
  titleTabletCompact: {
    fontSize: 22,
    letterSpacing: -0.4,
  },
  subtitleTablet: {
    fontSize: 15.5,
    marginTop: 4,
  },
  subtitleTabletCompact: {
    fontSize: 14.5,
    marginTop: 3,
  },
  closeBtnTablet: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  searchBoxTablet: {
    height: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    marginVertical: 16,
    gap: 10,
  },
  searchInputTablet: {
    fontSize: 16.5,
  },
  bankItemTablet: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  bankLeftTablet: {
    gap: 16,
  },
  logoWrapTablet: {
    width: 46,
    height: 46,
  },
  bankLogoImgTablet: {
    width: 42,
    height: 42,
  },
  bankNameTablet: {
    fontSize: 17,
  },
  radioCircleTablet: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  doneBtnTablet: {
    height: 58,
    borderRadius: 18,
  },
  doneBtnTextTablet: {
    fontSize: 17,
  },
});
