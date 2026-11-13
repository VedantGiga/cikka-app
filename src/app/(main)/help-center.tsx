import { useRouter } from 'expo-router';
import { ChevronLeft, ExternalLink } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { goBackOrToTab } from '../../utils/mainNavigation';

const HELP_CENTER_URL = 'https://www.cikka.club/help-center';

export default function HelpCenterScreenRoute() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    Linking.openURL(HELP_CENTER_URL).catch(() => { });
  }, []);

  const handleOpenHelpCenter = () => {
    Linking.openURL(HELP_CENTER_URL).catch(() => { });
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 4 }]}>
        <TouchableOpacity
          style={styles.circleBtn}
          onPress={() => goBackOrToTab(router, 'home')}
          activeOpacity={0.7}
          accessibilityLabel="Back"
        >
          <ChevronLeft color="#0F172A" size={20} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help Center</Text>
      </View>

      {/* Redirect Content Card */}
      <View style={styles.contentWrap}>
        <Text style={styles.infoTitle}>Redirecting to Cikka Help Center</Text>
        <Text style={styles.infoDesc}>
          Browse FAQs, account support, and payment guides on our official help center.
        </Text>
        <TouchableOpacity
          style={styles.openBtn}
          onPress={handleOpenHelpCenter}
          activeOpacity={0.85}
        >
          <Text style={styles.openBtnText}>Open Help Center</Text>
          <ExternalLink color="#ffffff" size={18} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09070c',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: '#09070c',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1f1a29',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.2,
    marginLeft: 14,
  },
  contentWrap: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center',
  },
  infoDesc: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#7c3aed',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  openBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});

