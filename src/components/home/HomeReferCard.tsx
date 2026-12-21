import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const REFER_3D_IMG = require('../../../assets/images/home/refer-3d.png');

export interface HomeReferCardProps {
  scale?: number;
  onPressLearnMore: () => void;
}

export const HomeReferCard = React.memo(function HomeReferCard({
  scale = 1,
  onPressLearnMore,
}: HomeReferCardProps) {
  return (
    <Pressable
      onPress={onPressLearnMore}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel="Refer and Earn"
    >
      <LinearGradient
        colors={['#101113', '#0d0e10']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        <Text style={[styles.title, scale !== 1 && { fontSize: Math.round(16.5 * scale) }]}>
          Refer and Earn
        </Text>
        <Text style={[styles.sub, scale !== 1 && { fontSize: Math.round(12 * scale), lineHeight: Math.round(17 * scale) }]}>
          {'Share a referral link to your\nfriend and get rewarded'}
        </Text>
        <View style={styles.btn}>
          <Text style={[styles.btnText, scale !== 1 && { fontSize: Math.round(12 * scale) }]}>
            Learn more
          </Text>
        </View>
      </View>

      <Image
        source={REFER_3D_IMG}
        style={[
          styles.art,
          scale !== 1 && { width: Math.round(192 * scale), height: Math.round(148 * scale) },
        ]}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 18,
    paddingHorizontal: 20,
    minHeight: 138,
    marginHorizontal: -2,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 6,
  },
  content: {
    zIndex: 2,
    maxWidth: '56%',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16.5,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  sub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16.8,
    color: '#9b9fa8',
    marginBottom: 16,
  },
  btn: {
    alignSelf: 'flex-start',
    backgroundColor: '#282a2f',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  btnText: {
    fontFamily: 'Inter_500Medium',
    color: '#f4f4f6',
    fontSize: 12,
    fontWeight: '500',
  },
  art: {
    position: 'absolute',
    right: -28,
    bottom: -5,
    width: 192,
    height: 148,
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.94,
  },
});

