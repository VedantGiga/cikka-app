import React from 'react';
import Svg, { Polygon, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { View, StyleSheet, ViewStyle } from 'react-native';

export interface CikkaLogoProps {
  size?: number;
  variant?: 'white' | 'purple' | 'solidWhite' | 'solidBlack';
  style?: ViewStyle;
}

export const CikkaLogo: React.FC<CikkaLogoProps> = ({
  size = 64,
  variant = 'white',
  style,
}) => {
  const gradientPrefix = `cikka_${variant}_${Math.random().toString(36).substring(2, 7)}`;

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Svg viewBox="0 0 500 500" width={size} height={size}>
        <Defs>
          {variant === 'white' && (
            <>
              <LinearGradient id={`${gradientPrefix}_wing`} x1="100%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#ffffff" />
                <Stop offset="35%" stopColor="#f4f0fa" />
                <Stop offset="70%" stopColor="#e2d7f2" />
                <Stop offset="100%" stopColor="#cfbde9" />
              </LinearGradient>
              <LinearGradient id={`${gradientPrefix}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#e9d5ff" />
                <Stop offset="50%" stopColor="#ddd6fe" />
                <Stop offset="100%" stopColor="#bda4e1" />
              </LinearGradient>
              <LinearGradient id={`${gradientPrefix}_dot`} x1="20%" y1="20%" x2="80%" y2="80%">
                <Stop offset="0%" stopColor="#ffffff" />
                <Stop offset="100%" stopColor="#ddd6fe" />
              </LinearGradient>
            </>
          )}

          {variant === 'purple' && (
            <>
              <LinearGradient id={`${gradientPrefix}_wing`} x1="100%" y1="0%" x2="0%" y2="100%">
                <Stop offset="0%" stopColor="#decff2" />
                <Stop offset="25%" stopColor="#b493e8" />
                <Stop offset="55%" stopColor="#8d49db" />
                <Stop offset="100%" stopColor="#5d16ba" />
              </LinearGradient>
              <LinearGradient id={`${gradientPrefix}_body`} x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#b493e8" />
                <Stop offset="50%" stopColor="#7c3aed" />
                <Stop offset="100%" stopColor="#4c1d95" />
              </LinearGradient>
              <LinearGradient id={`${gradientPrefix}_dot`} x1="20%" y1="20%" x2="80%" y2="80%">
                <Stop offset="0%" stopColor="#decff2" />
                <Stop offset="100%" stopColor="#a78bfa" />
              </LinearGradient>
            </>
          )}
        </Defs>

        {/* Upper Wing */}
        <Polygon
          points="285,106 413,106 289,241 223,241 223,173"
          fill={
            variant === 'solidWhite'
              ? '#FFFFFF'
              : variant === 'solidBlack'
                ? '#111111'
                : `url(#${gradientPrefix}_wing)`
          }
        />

        {/* Lower Body */}
        <Polygon
          points="89,242 222,242 299,319 299,385 232,385"
          fill={
            variant === 'solidWhite'
              ? '#FFFFFF'
              : variant === 'solidBlack'
                ? '#111111'
                : `url(#${gradientPrefix}_body)`
          }
        />

        {/* Dot Circle */}
        <Circle
          cx={166}
          cy={192}
          r={28.5}
          fill={
            variant === 'solidWhite'
              ? '#FFFFFF'
              : variant === 'solidBlack'
                ? '#111111'
                : `url(#${gradientPrefix}_dot)`
          }
        />
      </Svg>
    </View>
  );
};
