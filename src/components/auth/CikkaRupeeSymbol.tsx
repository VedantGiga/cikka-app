import React from 'react';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { View, ViewStyle } from 'react-native';

export interface CikkaRupeeSymbolProps {
  size?: number;
  style?: ViewStyle;
}

export const CikkaRupeeSymbol: React.FC<CikkaRupeeSymbolProps> = ({
  size = 64,
  style,
}) => {
  const gradientId = `cikka_rupee_${Math.random().toString(36).substring(2, 7)}`;

  // SVG Path for Indian Rupee symbol precisely centered in 200x200 viewBox
  const rupeePath = `
    M 42 35
    H 158
    V 54
    H 116
    C 114 62, 108 72, 95 80
    H 158
    V 99
    H 95
    C 90 114, 76 128, 54 133
    L 138 215
    H 95
    L 34 135
    V 118
    H 54
    C 72 118, 86 108, 90 99
    H 42
    V 80
    H 90
    C 86 70, 72 54, 54 54
    H 42
    Z
  `;

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Svg viewBox="0 0 200 240" width={size} height={size * 1.2}>
        <Defs>
          <LinearGradient id={gradientId} x1="100%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#decff2" />
            <Stop offset="20%" stopColor="#c4b1e5" />
            <Stop offset="45%" stopColor="#8e5ccf" />
            <Stop offset="75%" stopColor="#591cb0" />
            <Stop offset="100%" stopColor="#420b8c" />
          </LinearGradient>
        </Defs>

        <Path
          d={rupeePath}
          fill={`url(#${gradientId})`}
          stroke="rgba(255, 255, 255, 0.25)"
          strokeWidth="1.5"
        />
      </Svg>
    </View>
  );
};
