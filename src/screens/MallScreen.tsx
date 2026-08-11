import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, TextInput, Image, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CikkaIcon } from '@/components/CikkaComponents';

export interface MallScreenProps {
  onNavigate?: (screen: string, data?: any) => void;
  onBack?: () => void;
}

const { width } = Dimensions.get('window');

export default function MallScreen({ onNavigate, onBack }: MallScreenProps) {
  return (
    <View style={styles.container}>
      <LinearGradient colors={['#050507', '#050507']} style={StyleSheet.absoluteFill} />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Cikka Mall</Text>
          <Text style={styles.headerSubtitle}>Credit Card Exclusive</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconBtn}>
            <CikkaIcon name="Heart" color="#F43F5E" size={18} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onNavigate?.('cart')} style={[styles.iconBtn, { marginLeft: 12 }]}>
            <CikkaIcon name="ShoppingBag" color="#A855F7" size={18} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <CikkaIcon name="Search" color="rgba(255,255,255,0.4)" size={18} />
          <TextInput placeholder="Search for styles..." placeholderTextColor="rgba(255,255,255,0.4)" style={styles.searchInput} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {/* Full Bleed Image Banner */}
        <View style={styles.bannerContainer}>
          <Image 
            source={require('../../assets/images/smartwatch_banner.png')} 
            style={styles.bannerImage}
            resizeMode="cover"
          />
          {/* Text Overlays on the right */}
          <View style={styles.bannerOverlayRight}>
            <Text style={styles.bannerTech}>AUDIO TECH</Text>
            <Text style={styles.bannerHeadline}>Pure Sound{'\n'}Zero Noise</Text>
            <TouchableOpacity style={styles.preOrderBtn}>
              <Text style={styles.preOrderText}>Pre-Order</Text>
            </TouchableOpacity>
          </View>
          {/* Pagination dots */}
          <View style={styles.dotsContainer}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </View>

        {/* Categories */}
        <View style={styles.categoriesSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Categories</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.categoriesGrid}>
            {[
              { icon: 'Sparkles' }, 
              { icon: 'Smartphone' }, 
              { icon: 'Shirt' }, 
              { icon: 'Store' }
            ].map((cat, i) => (
              <TouchableOpacity key={i} style={styles.categoryCard}>
                <CikkaIcon name={cat.icon} color="#fff" size={24} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050507' },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingTop: 60, 
    paddingHorizontal: 20, 
    paddingBottom: 16 
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 4 },
  headerSubtitle: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.4)' },
  headerActions: { flexDirection: 'row' },
  iconBtn: { 
    width: 40, height: 40, borderRadius: 20, 
    backgroundColor: '#131118', 
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center', justifyContent: 'center' 
  },
  searchContainer: { paddingHorizontal: 20, paddingBottom: 20 },
  searchBar: { 
    flexDirection: 'row', alignItems: 'center', 
    backgroundColor: 'rgba(255,255,255,0.03)', 
    borderRadius: 14, paddingHorizontal: 14, height: 48, 
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' 
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14, marginLeft: 10 },
  scrollBody: { paddingBottom: 100 },
  bannerContainer: { 
    width: '100%', 
    height: 350, 
    position: 'relative' 
  },
  bannerImage: { 
    width: '100%', 
    height: '100%' 
  },
  bannerOverlayRight: { 
    position: 'absolute', 
    top: 0, right: 0, bottom: 0, width: '45%', 
    justifyContent: 'center', 
    paddingRight: 20, paddingLeft: 10
  },
  bannerTech: { 
    fontSize: 10, fontWeight: '700', letterSpacing: 1.5, 
    color: '#8B5CF6', marginBottom: 8 
  },
  bannerHeadline: { 
    fontSize: 26, fontWeight: '800', color: '#fff', 
    lineHeight: 30, marginBottom: 16 
  },
  preOrderBtn: { 
    backgroundColor: '#8B5CF6', 
    paddingVertical: 10, paddingHorizontal: 20, 
    borderRadius: 20, alignSelf: 'flex-start' 
  },
  preOrderText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  dotsContainer: { 
    position: 'absolute', bottom: 16, right: 24, 
    flexDirection: 'row', alignItems: 'center' 
  },
  dot: { 
    width: 4, height: 4, borderRadius: 2, 
    backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 3 
  },
  dotActive: { width: 16, backgroundColor: '#fff' },
  categoriesSection: { padding: 20, marginTop: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  viewAllText: { fontSize: 12, fontWeight: '600', color: '#A855F7' },
  categoriesGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  categoryCard: { 
    width: (width - 40 - 36) / 4,
    aspectRatio: 1, 
    borderRadius: 16, 
    backgroundColor: '#110F15', 
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center' 
  }
});

