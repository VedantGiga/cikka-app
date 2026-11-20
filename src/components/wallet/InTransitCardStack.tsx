import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Animated,
  TouchableOpacity,
  Easing,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';

export interface InTransitProductPhoto {
  id: string;
  image: string;
  name?: string;
  brand?: string;
}

export const DEFAULT_TRANSIT_PHOTOS: InTransitProductPhoto[] = [
  {
    id: 'prod-4',
    name: 'Dyson Airwrap Complete',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=300&q=85',
  },
  {
    id: 'prod-3',
    name: 'Nike Air Zoom Pegasus 40',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&q=85',
  },
  {
    id: 'prod-2',
    name: 'Apple Watch Ultra 2',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&q=85',
  },
  {
    id: 'prod-1',
    name: 'Sony WH-1000XM5 Headphones',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&q=85',
  },
];

// Slot configurations for a 4-card cascading stack (Slot 0 = backmost, Slot 3 = frontmost)
const SLOTS = [
  { top: 0, scale: 0.88, opacity: 0.88, zIndex: 1, elevation: 1 },
  { top: 4.5, scale: 0.92, opacity: 0.92, zIndex: 2, elevation: 2 },
  { top: 9, scale: 0.96, opacity: 0.96, zIndex: 3, elevation: 3 },
  { top: 13.5, scale: 1.0, opacity: 1.0, zIndex: 5, elevation: 5 },
];

const DIP_TARGET_Y = 27; // The downward dip target when front card travels to back

interface InTransitCardStackProps {
  photos?: InTransitProductPhoto[];
  cardSize?: number;
  width?: number;
  height?: number;
  autoPlayInterval?: number;
  onPhotoPress?: (photo: InTransitProductPhoto) => void;
  onFrontChange?: (photo: InTransitProductPhoto) => void;
  style?: any;
}

export default function InTransitCardStack({
  photos = DEFAULT_TRANSIT_PHOTOS,
  cardSize = 52,
  width = 56,
  height = 66,
  autoPlayInterval = 2200,
  onPhotoPress,
  onFrontChange,
  style,
}: InTransitCardStackProps) {
  // Helper to map card index (0..3) to product photo.
  // Card 3 is initial front (Slot 3), Card 2 advances next, etc.
  // This ensures photos[0] is displayed in front initially, then photos[1], etc.
  const getPhotoForCard = useCallback(
    (cardIdx: number): InTransitProductPhoto => {
      if (!photos || photos.length === 0) {
        return DEFAULT_TRANSIT_PHOTOS[cardIdx % DEFAULT_TRANSIT_PHOTOS.length];
      }
      if (photos === DEFAULT_TRANSIT_PHOTOS) {
        return DEFAULT_TRANSIT_PHOTOS[cardIdx % DEFAULT_TRANSIT_PHOTOS.length];
      }
      const photoIdx = (((3 - cardIdx) % photos.length) + photos.length) % photos.length;
      return photos[photoIdx];
    },
    [photos]
  );
  // Deck maintains the current mapping of which card index is in which slot.
  // deck[0] is in Slot 0 (back), deck[3] is in Slot 3 (front).
  const [deck, setDeck] = useState<number[]>([0, 1, 2, 3]);

  // Is an animated shuffle transition currently in progress?
  const isAnimatingRef = useRef(false);
  const cycleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const midDipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Each of the 4 card items has its own persistent Animated values
  const cardAnims = useRef(
    [0, 1, 2, 3].map((cardIdx) => {
      const initialSlot = cardIdx; // initially card 0 -> slot 0, card 3 -> slot 3
      return {
        translateY: new Animated.Value(SLOTS[initialSlot].top),
        scale: new Animated.Value(SLOTS[initialSlot].scale),
        opacity: new Animated.Value(SLOTS[initialSlot].opacity),
        zIndex: new Animated.Value(SLOTS[initialSlot].zIndex),
      };
    })
  ).current;

  // React state for dynamic z-indices to guarantee Android & Web layered drawing
  const [cardZIndices, setCardZIndices] = useState<number[]>([1, 2, 3, 5]);

  // Gentle idle micro-breathing loop for the front card
  const idleFloat = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(idleFloat, {
          toValue: -1.2,
          duration: 1500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(idleFloat, {
          toValue: 1.2,
          duration: 1500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    floatLoop.start();

    return () => {
      floatLoop.stop();
    };
  }, [idleFloat]);

  // Perform one complete conveyor cardFlowToBack cycle:
  // 1. Front card dips down smoothly in front of the stack
  // 2. Incoming cards (Slot 0, 1, 2) smoothly advance forward to Slots 1, 2, 3
  // 3. At mid-dip, front card's zIndex drops behind everything
  // 4. Front card glides up to Slot 0 (back)
  // 5. Deck state updates, and next cycle is scheduled
  const stepShuffle = useCallback(() => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    setDeck((currentDeck) => {
      const leavingCardIdx = currentDeck[3]; // Current front card (Slot 3)
      const incomingCard0 = currentDeck[0];  // Slot 0 -> advances to Slot 1
      const incomingCard1 = currentDeck[1];  // Slot 1 -> advances to Slot 2
      const incomingCard2 = currentDeck[2];  // Slot 2 -> advances to Slot 3 (new front!)

      // Update z-indices at start: leaving card stays highest in front (zIndex: 6) as it dips
      setCardZIndices((prev) => {
        const next = [...prev];
        next[leavingCardIdx] = 6;
        next[incomingCard2] = 4;
        next[incomingCard1] = 3;
        next[incomingCard0] = 2;
        return next;
      });

      const leavingAnim = cardAnims[leavingCardIdx];
      const anim0 = cardAnims[incomingCard0];
      const anim1 = cardAnims[incomingCard1];
      const anim2 = cardAnims[incomingCard2];

      const ADVANCE_DURATION = 680;
      const DIP_DOWN_DURATION = 310;
      const RISE_TO_BACK_DURATION = 370;

      // 1. Incoming cards advance forward smoothly
      const incomingAnimations = [
        // Slot 0 -> Slot 1
        Animated.parallel([
          Animated.timing(anim0.translateY, {
            toValue: SLOTS[1].top,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim0.scale, {
            toValue: SLOTS[1].scale,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim0.opacity, {
            toValue: SLOTS[1].opacity,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
        ]),
        // Slot 1 -> Slot 2
        Animated.parallel([
          Animated.timing(anim1.translateY, {
            toValue: SLOTS[2].top,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim1.scale, {
            toValue: SLOTS[2].scale,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim1.opacity, {
            toValue: SLOTS[2].opacity,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
        ]),
        // Slot 2 -> Slot 3 (new front card!)
        Animated.parallel([
          Animated.timing(anim2.translateY, {
            toValue: SLOTS[3].top,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim2.scale, {
            toValue: SLOTS[3].scale,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(anim2.opacity, {
            toValue: SLOTS[3].opacity,
            duration: ADVANCE_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
        ]),
      ];

      // 2. Leaving card dips down, drops zIndex behind, and glides up to Slot 0
      const leavingSequence = Animated.sequence([
        // Dip down
        Animated.parallel([
          Animated.timing(leavingAnim.translateY, {
            toValue: DIP_TARGET_Y,
            duration: DIP_DOWN_DURATION,
            easing: Easing.bezier(0.38, 0, 0.52, 1),
            useNativeDriver: true,
          }),
          Animated.timing(leavingAnim.scale, {
            toValue: 0.95,
            duration: DIP_DOWN_DURATION,
            easing: Easing.bezier(0.38, 0, 0.52, 1),
            useNativeDriver: true,
          }),
        ]),
        // Rise to back of stack (Slot 0)
        Animated.parallel([
          Animated.timing(leavingAnim.translateY, {
            toValue: SLOTS[0].top,
            duration: RISE_TO_BACK_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(leavingAnim.scale, {
            toValue: SLOTS[0].scale,
            duration: RISE_TO_BACK_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
          Animated.timing(leavingAnim.opacity, {
            toValue: SLOTS[0].opacity,
            duration: RISE_TO_BACK_DURATION,
            easing: Easing.bezier(0.25, 1, 0.5, 1),
            useNativeDriver: true,
          }),
        ]),
      ]);

      // Mid-dip handoff: right as leaving card finishes dipping, drop its zIndex behind all bundle cards
      if (midDipTimerRef.current) clearTimeout(midDipTimerRef.current);
      midDipTimerRef.current = setTimeout(() => {
        setCardZIndices((prev) => {
          const next = [...prev];
          next[leavingCardIdx] = 0; // Strictly behind all cards
          return next;
        });
      }, DIP_DOWN_DURATION + 10);

      // Start all animations concurrently
      Animated.parallel([...incomingAnimations, leavingSequence]).start(() => {
        // Hand off new slot state cleanly
        const nextDeck = [leavingCardIdx, incomingCard0, incomingCard1, incomingCard2];
        setCardZIndices((prev) => {
          const next = [...prev];
          next[leavingCardIdx] = SLOTS[0].zIndex;
          next[incomingCard0] = SLOTS[1].zIndex;
          next[incomingCard1] = SLOTS[2].zIndex;
          next[incomingCard2] = SLOTS[3].zIndex;
          return next;
        });

        setDeck(nextDeck);
        isAnimatingRef.current = false;

        if (onFrontChange) {
          const newFrontItem = getPhotoForCard(incomingCard2);
          onFrontChange(newFrontItem);
        }

        // Schedule next automatic shuffle cycle
        if (cycleTimerRef.current) clearTimeout(cycleTimerRef.current);
        cycleTimerRef.current = setTimeout(stepShuffle, autoPlayInterval);
      });

      return currentDeck;
    });
  }, [cardAnims, autoPlayInterval, getPhotoForCard, onFrontChange]);

  // Start autoplay timer on mount (first card showcase stays for 1200ms, then cycles continuously)
  useEffect(() => {
    if (cycleTimerRef.current) clearTimeout(cycleTimerRef.current);
    cycleTimerRef.current = setTimeout(stepShuffle, 1200);

    return () => {
      if (cycleTimerRef.current) clearTimeout(cycleTimerRef.current);
      if (midDipTimerRef.current) clearTimeout(midDipTimerRef.current);
    };
  }, [stepShuffle]);

  // User manual tap: immediately advance to next card and notify parent
  const handleUserTap = useCallback(() => {
    if (cycleTimerRef.current) clearTimeout(cycleTimerRef.current);
    if (!isAnimatingRef.current) {
      const frontCardIdx = deck[3];
      if (onPhotoPress) {
        onPhotoPress(getPhotoForCard(frontCardIdx));
      }
      stepShuffle();
    }
  }, [deck, onPhotoPress, getPhotoForCard, stepShuffle]);

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={handleUserTap}
      style={[styles.container, { width, height }, style]}
      accessibilityRole="button"
      accessibilityLabel="Stacked in-transit product photos. Auto-cycling cards. Tap to advance."
    >
      {[0, 1, 2, 3].map((cardIdx) => {
        const item = getPhotoForCard(cardIdx);
        const anim = cardAnims[cardIdx];
        const zIndex = cardZIndices[cardIdx] ?? 1;
        const isCurrentFront = deck[3] === cardIdx && !isAnimatingRef.current;

        return (
          <Animated.View
            key={`product-card-${item.id || cardIdx}-${cardIdx}`}
            style={[
              styles.cardWrapper,
              {
                width: cardSize,
                height: cardSize,
                zIndex,
                opacity: anim.opacity,
                transform: [
                  {
                    translateY: Animated.add(
                      anim.translateY,
                      isCurrentFront ? idleFloat : new Animated.Value(0)
                    ),
                  },
                  { scale: anim.scale },
                ],
              },
            ]}
          >
            {/* Pure Product Photo - No text or UI overlays */}
            <Image
              source={{ uri: item.image }}
              style={styles.productPhoto}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          </Animated.View>
        );
      })}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'flex-start',
    alignItems: 'center',
    marginRight: 14,
    overflow: 'visible',
  },
  cardWrapper: {
    position: 'absolute',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#FAF7F2',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.18,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.16)',
      },
    }),
  },
  productPhoto: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
});
