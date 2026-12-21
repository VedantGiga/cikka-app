import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const CARD_3D_IMG = require('../../../assets/images/home/icon-card-3d.png');
const WALLET_3D_IMG = require('../../../assets/images/home/icon-wallet-3d.png');
const PLUS_3D_IMG = require('../../../assets/images/home/icon-plus-3d.png');
const CLOCK_3D_IMG = require('../../../assets/images/home/icon-clock-3d.png');

export interface HomeQuickCategoriesProps {
  scale?: number;
  onPressCards: () => void;
  onPressWallet: () => void;
  onPressAddCard: () => void;
  onPressHistory: () => void;
}

export const HomeQuickCategories = React.memo(function HomeQuickCategories({
  scale = 1,
  onPressCards,
  onPressWallet,
  onPressAddCard,
  onPressHistory,
}: HomeQuickCategoriesProps) {
  const tiles = [
    { key: 'cards', label: 'Cards', icon: CARD_3D_IMG, iconSize: 54, onPress: onPressCards },
    { key: 'wallet', label: 'Rewards Wallet', icon: WALLET_3D_IMG, iconSize: 54, onPress: onPressWallet },
    { key: 'add-card', label: 'Add Card', icon: PLUS_3D_IMG, iconSize: 52, onPress: onPressAddCard },
    { key: 'history', label: 'History', icon: CLOCK_3D_IMG, iconSize: 52, onPress: onPressHistory },
  ];

  return (
    <View style={styles.row}>
      {tiles.map((t) => (
        <Pressable
          key={t.key}
          onPress={t.onPress}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t.label}
        >
          <LinearGradient
            colors={['#e5e7ec', '#f4f5f8', '#ffffff']}
            locations={[0, 0.46, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.box}
          >
            <Image
              source={t.icon}
              style={{ width: Math.round(t.iconSize * scale), height: Math.round(t.iconSize * scale) }}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </LinearGradient>
          <Text style={[styles.label, scale !== 1 && { fontSize: Math.round(12 * scale) }]}>
            {t.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 28,
  },
  item: {
    flex: 1,
    alignItems: 'center',
  },
  box: {
    width: '100%',
    aspectRatio: 1 / 0.96,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#eceef4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  label: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    fontWeight: '500',
    color: '#202029',
    letterSpacing: -0.1,
    textAlign: 'center',
    lineHeight: 14,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.88,
  },
});

