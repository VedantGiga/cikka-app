import React, { useState } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface HelpSupportScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const FAQS = [
  {
    q: 'How do I pay my credit card bill?',
    a: 'Go to Cikka Pay tab, select your credit card, and tap "Pay Now". Choose your preferred UPI app or payment method.',
  },
  {
    q: 'When do I earn CI Points?',
    a: 'You earn CI Points on every credit card bill payment and store purchase made through Cikka.',
  },
  {
    q: 'How long does cashback withdrawal take?',
    a: 'Cashback withdrawals to your verified bank account are instant and powered by UPI.',
  },
  {
    q: 'What should I do if my payment fails?',
    a: 'If money was deducted, it will be automatically refunded within 24-48 hours. You can also chat with our support team.',
  },
];

export default function HelpSupportScreen({ onBack }: HelpSupportScreenProps) {
  const [expanded, setExpanded] = useState<number | null>(0);
  const [search, setSearch] = useState('');

  return (
    <View style={styles.container}>
      <LinearGradient colors={['rgba(124,58,237,0.15)', '#050507', '#050507']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
          <CikkaIcon name="ArrowLeft" color="#fff" size={18} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={styles.searchBox}>
          <CikkaIcon name="Search" color="rgba(255,255,255,0.3)" size={16} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search help articles..."
            placeholderTextColor="rgba(255,255,255,0.35)"
          />
        </View>

        {/* Contact Options */}
        <Text style={styles.sectionLabel}>CONTACT US</Text>
        <View style={styles.contactRow}>
          <TouchableOpacity style={styles.contactCard} activeOpacity={0.8}>
            <View style={[styles.contactIconWrap, { backgroundColor: 'rgba(124,58,237,0.15)' }]}>
              <CikkaIcon name="MessageSquare" color="#A78BFA" size={22} />
            </View>
            <Text style={styles.contactTitle}>Live Chat</Text>
            <Text style={styles.contactSub}>24/7 Instant</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.contactCard} activeOpacity={0.8}>
            <View style={[styles.contactIconWrap, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
              <CikkaIcon name="Phone" color="#22C55E" size={22} />
            </View>
            <Text style={styles.contactTitle}>Call Us</Text>
            <Text style={styles.contactSub}>1800-123-CKKA</Text>
          </TouchableOpacity>
        </View>

        {/* Frequently Asked Questions */}
        <Text style={styles.sectionLabel}>FREQUENTLY ASKED QUESTIONS</Text>
        <View style={styles.faqList}>
          {FAQS.map((faq, i) => {
            const isOpen = expanded === i;
            return (
              <TouchableOpacity
                key={i}
                style={styles.faqCard}
                onPress={() => setExpanded(isOpen ? null : i)}
                activeOpacity={0.8}
              >
                <View style={styles.faqHeader}>
                  <Text style={styles.faqQ}>{faq.q}</Text>
                  <CikkaIcon
                    name={isOpen ? 'ChevronUp' : 'ChevronDown'}
                    color="rgba(255,255,255,0.3)"
                    size={16}
                  />
                </View>
                {isOpen && <Text style={styles.faqA}>{faq.a}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 52, paddingBottom: 16,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#1E1E1E', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },

  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14, height: 46, paddingHorizontal: 14, marginBottom: 24,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14 },

  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.35)',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12,
  },

  contactRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  contactCard: {
    flex: 1, backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18, padding: 16, alignItems: 'center', gap: 6,
  },
  contactIconWrap: {
    width: 44, height: 44, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  contactTitle: { fontSize: 14, fontWeight: '700', color: '#fff' },
  contactSub: { fontSize: 11, color: 'rgba(255,255,255,0.4)' },

  faqList: { gap: 10 },
  faqCard: {
    backgroundColor: '#131118', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16, padding: 16,
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { flex: 1, fontSize: 14, fontWeight: '700', color: '#fff', paddingRight: 10 },
  faqA: { fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 19, marginTop: 10 },
});
