import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Polygon,
  Polyline,
  Rect,
} from 'react-native-svg';
import { PayServiceItem } from '../../constants/payServicesCatalog';

interface PayServiceTileProps {
  item: PayServiceItem;
  onPress: () => void;
  size?: number;
  scale?: number;
  columns?: number;
  fallbackImageSource?: any;
}

export function renderServiceIconSvg(iconType?: string, size = 24) {
  switch (iconType) {
    case 'mobile':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="7" y="2" width="10" height="20" rx="2.5" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="11" y1="5" x2="13" y2="5" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Circle cx="12" cy="18" r="1" fill="#7c3aed" />
        </Svg>
      );
    case 'electricity':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M13 2L4 14H12L11 22L20 10H12L13 2Z" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M11 11L7 16" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'dth':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M4 10C4 10 7 4 14 4" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M6 13C6 13 8.5 8.5 14 8.5" stroke="#6d28d9" strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M6 17L17 6" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
          <Ellipse cx="16" cy="7" rx="3" ry="2" transform="rotate(-45 16 7)" stroke="#3b0764" strokeWidth={1.75} />
          <Path d="M9 20H15" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M12 17V20" stroke="#3b0764" strokeWidth={1.75} />
        </Svg>
      );
    case 'broadband':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M5 12.55C7.96 9.8 12.04 9.8 15 12.55" stroke="#6d28d9" strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M1.42 9C6.67 4.12 15.33 4.12 20.58 9" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M8.53 16.11C9.94 14.8 12.06 14.8 13.47 16.11" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Circle cx="11" cy="19" r="1" fill="#7c3aed" />
        </Svg>
      );
    case 'water':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M12 8v4" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'piped-gas':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 2c0 4.5-5 7-5 12a5 5 0 0 0 10 0c0-5-5-7.5-5-12z" stroke="#3b0764" strokeWidth={1.75} strokeLinejoin="round" />
          <Path d="M12 14c-1 0-2 .8-2 2a2 2 0 0 0 4 0c0-1.2-1-2-2-2z" fill="#7c3aed" />
          <Line x1="6" y1="21" x2="18" y2="21" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'cylinder':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="7" y="7" width="10" height="13" rx="4" stroke="#3b0764" strokeWidth={1.75} />
          <Path d="M9 7V4h6v3" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="7" y1="11" x2="17" y2="11" stroke="#6d28d9" strokeWidth={1.75} />
          <Line x1="7" y1="16" x2="17" y2="16" stroke="#6d28d9" strokeWidth={1.75} />
        </Svg>
      );
    case 'cable-tv':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="2" y="7" width="20" height="13" rx="2.5" stroke="#3b0764" strokeWidth={1.75} />
          <Polyline points="17 2 12 7 7 2" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="8" y1="21" x2="16" y2="21" stroke="#6d28d9" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'loan':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="6" width="18" height="12" rx="2" stroke="#3b0764" strokeWidth={1.75} />
          <Circle cx="12" cy="12" r="2.5" stroke="#7c3aed" strokeWidth={1.75} />
          <Circle cx="6" cy="12" r="0.5" fill="#7c3aed" />
          <Circle cx="18" cy="12" r="0.5" fill="#7c3aed" />
        </Svg>
      );
    case 'insurance':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#3b0764" strokeWidth={1.75} strokeLinejoin="round" />
          <Polyline points="9 12 11 14 15 10" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'fastag':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="4" y="4" width="16" height="16" rx="3" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="8" y1="9" x2="16" y2="9" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="8" y1="13" x2="13" y2="13" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'metro':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="5" y="3" width="14" height="15" rx="3" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="5" y1="9" x2="19" y2="9" stroke="#6d28d9" strokeWidth={1.5} />
          <Circle cx="8.5" cy="14.5" r="1.25" fill="#7c3aed" />
          <Circle cx="15.5" cy="14.5" r="1.25" fill="#7c3aed" />
          <Line x1="8" y1="18" x2="6" y2="21" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="16" y1="18" x2="18" y2="21" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'municipal-tax':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="#3b0764" strokeWidth={1.75} />
          <Polyline points="14 2 14 8 20 8" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="8" y1="13" x2="16" y2="13" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="8" y1="17" x2="13" y2="17" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'challan':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="12" y1="8" x2="12" y2="12" stroke="#7c3aed" strokeWidth={2} strokeLinecap="round" />
          <Circle cx="12" cy="15.5" r="0.75" fill="#7c3aed" />
        </Svg>
      );
    case 'gst':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M3 9L12 3.5L21 9V10H3V9Z" stroke="#3b0764" strokeWidth={1.75} strokeLinejoin="round" />
          <Line x1="6" y1="10" x2="6" y2="18" stroke="#6d28d9" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="12" y1="10" x2="12" y2="18" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="18" y1="10" x2="18" y2="18" stroke="#6d28d9" strokeWidth={1.75} strokeLinecap="round" />
          <Rect x="2.5" y="18" width="19" height="2.5" rx="0.5" stroke="#3b0764" strokeWidth={1.75} />
        </Svg>
      );
    case 'video-streaming':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="2" y="4" width="20" height="16" rx="3" stroke="#3b0764" strokeWidth={1.75} />
          <Polygon points="10 8 16 12 10 16" fill="#7c3aed" stroke="#7c3aed" strokeWidth={1.5} strokeLinejoin="round" />
        </Svg>
      );
    case 'music-audio':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M9 18V5l12-2v13" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="6" cy="18" r="3" stroke="#7c3aed" strokeWidth={1.75} />
          <Circle cx="18" cy="16" r="3" stroke="#7c3aed" strokeWidth={1.75} />
        </Svg>
      );
    case 'news-media':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" />
          <Path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="8" y1="6" x2="16" y2="6" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="8" y1="10" x2="14" y2="10" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
    case 'gaming-apps':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="2" y="6" width="20" height="12" rx="4" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="6" y1="12" x2="10" y2="12" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Line x1="8" y1="10" x2="8" y2="14" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
          <Circle cx="15.5" cy="10.5" r="1" fill="#7c3aed" />
          <Circle cx="17.5" cy="13.5" r="1" fill="#7c3aed" />
        </Svg>
      );
    case 'education':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M22 10v6M2 10l10-5 10 5-10 5z" stroke="#3b0764" strokeWidth={1.75} />
          <Path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5" stroke="#7c3aed" strokeWidth={1.75} />
        </Svg>
      );
    case 'clubs':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" stroke="#3b0764" strokeWidth={1.75} />
          <Circle cx="9" cy="7" r="4" stroke="#7c3aed" strokeWidth={1.75} />
          <Path d="M22 21v-2a4 4 0 0 0-3-3.87" stroke="#3b0764" strokeWidth={1.75} />
        </Svg>
      );
    case 'hospital':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="3" width="18" height="18" rx="3.5" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="12" y1="8" x2="12" y2="16" stroke="#7c3aed" strokeWidth={2.2} strokeLinecap="round" />
          <Line x1="8" y1="12" x2="16" y2="12" stroke="#7c3aed" strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
      );
    case 'housing':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="4" y="2" width="16" height="20" rx="2.5" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="8" y1="6" x2="8.01" y2="6" stroke="#7c3aed" strokeWidth={2} />
          <Line x1="12" y1="6" x2="12.01" y2="6" stroke="#7c3aed" strokeWidth={2} />
          <Line x1="16" y1="6" x2="16.01" y2="6" stroke="#7c3aed" strokeWidth={2} />
          <Path d="M10 22v-3h4v3" stroke="#3b0764" strokeWidth={1.75} />
        </Svg>
      );
    case 'credit-card':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="2" y="5" width="20" height="14" rx="3" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="2" y1="10" x2="22" y2="10" stroke="#7c3aed" strokeWidth={1.75} />
          <Line x1="6" y1="15" x2="10" y2="15" stroke="#6d28d9" strokeWidth={1.75} />
        </Svg>
      );
    case 'deposit':
    case 'mutual-funds':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="9" stroke="#3b0764" strokeWidth={1.75} />
          <Path d="M14.8 9A2 2 0 0 0 13 8h-2a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4h-2a2 2 0 0 1-1.8-1" stroke="#7c3aed" strokeWidth={1.75} />
          <Line x1="12" y1="6" x2="12" y2="8" stroke="#7c3aed" strokeWidth={1.75} />
          <Line x1="12" y1="16" x2="12" y2="18" stroke="#7c3aed" strokeWidth={1.75} />
        </Svg>
      );
    case 'ev-charging':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="4" y="3" width="10" height="18" rx="2.5" stroke="#3b0764" strokeWidth={1.75} />
          <Path d="m8 10 3-4v4h3l-3 4v-4H8z" fill="#7c3aed" />
          <Path d="M14 9h3a2 2 0 0 1 2 2v5a2 2 0 0 0 2 2" stroke="#3b0764" strokeWidth={1.75} />
        </Svg>
      );
    case 'landline':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91" stroke="#3b0764" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'municipal-services':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Rect x="3" y="4" width="18" height="16" rx="3" stroke="#3b0764" strokeWidth={1.75} />
          <Line x1="3" y1="10" x2="21" y2="10" stroke="#7c3aed" strokeWidth={1.5} />
        </Svg>
      );
    default:
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="9" stroke="#3b0764" strokeWidth={1.75} />
          <Path d="M12 8v8M8 12h8" stroke="#7c3aed" strokeWidth={1.75} strokeLinecap="round" />
        </Svg>
      );
  }
}

function getBillerInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0]?.[0] || 'BP').toUpperCase();
}

// PERF: tiles are SVG-heavy and parents pass inline `onPress`/`item` objects, which defeated
// React.memo so every Pay screen state change redrew the whole grid. We compare by visible
// content instead, and always invoke the LATEST onPress through a ref (behaviour unchanged).
const sameSource = (a: any, b: any) =>
  a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && a.uri !== undefined && a.uri === b.uri);
const shallowSameItem = (a: any, b: any) => {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  for (const k of ka) {
    if (a[k] === b[k]) continue;
    if (k === 'imageSource' && sameSource(a[k], b[k])) continue;
    return false;
  }
  return true;
};
const areTilePropsEqual = (p: PayServiceTileProps, n: PayServiceTileProps) =>
  p.size === n.size &&
  p.scale === n.scale &&
  p.columns === n.columns &&
  sameSource(p.fallbackImageSource, n.fallbackImageSource) &&
  shallowSameItem(p.item, n.item);

export const PayServiceTile: React.FC<PayServiceTileProps> = React.memo(({ item, onPress: onPressProp, size = 58, scale = 1, columns = 4, fallbackImageSource }) => {
  const onPressRef = React.useRef(onPressProp);
  onPressRef.current = onPressProp;
  const onPress = React.useCallback(() => onPressRef.current?.(), []);
  const isTorrent = item.id === 'torrent-power';
  const isBiller = isTorrent || item.id.startsWith('biller-') || item.category === 'services';
  const squircleSize = isTorrent ? size - 3 : size;
  const squircleRadius = Math.round((isTorrent ? 21 : 22) * scale);
  const columnWidth = columns > 0 && columns !== 4 ? (`${100 / columns}%` as const) : '25%';
  const [imgError, setImgError] = React.useState(false);
  const [fallbackError, setFallbackError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
    setFallbackError(false);
  }, [item.imageSource, fallbackImageSource]);

  const activeImageSource = !imgError && item.imageSource
    ? item.imageSource
    : (!fallbackError && fallbackImageSource ? fallbackImageSource : null);
  const showImage = Boolean((item.isImage || fallbackImageSource) && activeImageSource);
  const showInitials = !showImage && item.id.startsWith('biller-');

  // Format label: split into two lines if long
  const nameParts = item.name.split(' ');
  const displayLabel = nameParts.length > 1 && item.name.length > 9
    ? `${nameParts[0]}\n${nameParts.slice(1).join(' ')}`
    : item.name;

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={onPress}
      style={[styles.container, columns !== 4 && { width: columnWidth }]}
    >
      <View style={[styles.iconWrap, { width: size, height: size }]}>
        <View
          style={[
            styles.squircle,
            {
              width: squircleSize,
              height: squircleSize,
              borderRadius: squircleRadius,
              backgroundColor: showImage ? '#ffffff' : '#EEF2F6',
              borderWidth: showImage ? 0 : 0.5,
              borderColor: '#e2e8f0',
            },
          ]}
        >
          {showImage ? (
            <Image
              source={activeImageSource}
              style={[
                styles.imageIcon,
                {
                  width: squircleSize,
                  height: squircleSize,
                  borderRadius: squircleRadius,
                },
              ]}
              contentFit={isBiller ? 'contain' : 'cover'}
              transition={0}
              onError={() => {
                if (!imgError && item.imageSource) {
                  setImgError(true);
                } else {
                  setFallbackError(true);
                }
              }}
            />
          ) : showInitials ? (
            <Text style={[styles.initialsText, { fontSize: Math.round(size * 0.34) }]}>
              {getBillerInitials(item.name)}
            </Text>
          ) : (
            renderServiceIconSvg(item.iconType, Math.round(size * 0.42))
          )}
        </View>
      </View>
      <Text
        style={[
          styles.label,
          scale > 1 && {
            fontSize: Math.round(11.5 * scale),
            lineHeight: Math.round(14.5 * scale),
            marginTop: Math.round(6 * scale),
            maxWidth: Math.round(78 * scale),
          },
        ]}
        numberOfLines={2}
      >
        {displayLabel}
      </Text>
    </TouchableOpacity>
  );
}, areTilePropsEqual);

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    width: '25%',
    paddingVertical: 3,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  squircle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1.5,
  },
  imageIcon: {
    overflow: 'hidden',
  },
  initialsText: {
    fontWeight: '500',
    color: '#3b0764',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  label: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1e293b',
    textAlign: 'center',
    lineHeight: 14.5,
    marginTop: 6,
    maxWidth: 78,
    letterSpacing: -0.1,
  },
});

