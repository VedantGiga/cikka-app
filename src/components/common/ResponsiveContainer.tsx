import React from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  ScrollView,
  ScrollViewProps,
  Platform,
} from 'react-native';
import { useResponsive } from '../../hooks/useResponsive';

export interface ResponsiveContainerProps {
  children: React.ReactNode;
  /** Custom max width on tablet/desktop (defaults to responsive contentMaxWidth) */
  maxWidth?: number;
  /** Style applied to the outer full-width container */
  outerStyle?: ViewStyle;
  /** Style applied to the inner centered content container */
  style?: ViewStyle;
  /** Whether the container should be a ScrollView */
  scrollable?: boolean;
  /** ScrollView props if scrollable is true */
  scrollProps?: Omit<ScrollViewProps, 'children'>;
  /** Background color for the outer container */
  backgroundColor?: string;
  /** Content container style if scrollable is true */
  contentContainerStyle?: ViewStyle;
}

/**
 * ResponsiveContainer ensures content on tablets, foldables, and desktop screens
 * is comfortably centered and bounded, preventing stretched UI while keeping
 * 100% natural width on phones.
 */
export const ResponsiveContainer: React.FC<ResponsiveContainerProps> = ({
  children,
  maxWidth,
  outerStyle,
  style,
  scrollable = false,
  scrollProps,
  backgroundColor = 'transparent',
  contentContainerStyle,
}) => {
  const { isTablet, contentMaxWidth } = useResponsive();

  const effectiveMaxWidth = maxWidth ?? (isTablet ? (contentMaxWidth as number) : undefined);

  const innerStyle: ViewStyle = {
    width: '100%',
    maxWidth: effectiveMaxWidth,
    alignSelf: isTablet ? 'center' : 'stretch',
  };

  if (scrollable) {
    return (
      <View style={[styles.outerContainer, { backgroundColor }, outerStyle]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={Platform.OS === 'ios'}
          {...scrollProps}
          style={[styles.scrollView, scrollProps?.style]}
          contentContainerStyle={[
            styles.scrollContent,
            innerStyle,
            contentContainerStyle,
          ]}
        >
          {children}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.outerContainer, { backgroundColor }, outerStyle]}>
      <View style={[innerStyle, style]}>
        {children}
      </View>
    </View>
  );
};

export interface ResponsiveModalSheetProps {
  children: React.ReactNode;
  style?: ViewStyle;
  maxWidth?: number;
}

/**
 * ResponsiveModalSheet transforms a bottom sheet into a centered floating card
 * when displayed on tablets or desktop screens.
 */
export const ResponsiveModalSheet: React.FC<ResponsiveModalSheetProps> = ({
  children,
  style,
  maxWidth,
}) => {
  const { isTablet, modalMaxWidth } = useResponsive();

  const effectiveMaxWidth = maxWidth ?? modalMaxWidth;

  return (
    <View
      style={[
        styles.sheetBase,
        isTablet ? styles.sheetTablet : styles.sheetPhone,
        isTablet && { maxWidth: effectiveMaxWidth },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
  },
  sheetBase: {
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  sheetPhone: {
    width: '100%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  sheetTablet: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 32,
    elevation: 24,
  },
});

export default ResponsiveContainer;
