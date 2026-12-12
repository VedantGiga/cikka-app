import React from 'react';
import { Image as ExpoImage, ImageContentFit } from 'expo-image';
import type { ImageProps as RNImageProps } from 'react-native';

/**
 * Drop-in replacement for React Native's <Image> backed by expo-image.
 * Same props and same look (no fade, same resize behaviour), but remote images are
 * cached in memory + on disk, decoded off the JS thread, and downsampled to view size,
 * so lists and revisited screens no longer re-download or flash.
 */
const FIT: Record<string, ImageContentFit> = {
  cover: 'cover',
  contain: 'contain',
  stretch: 'fill',
  center: 'scale-down',
  repeat: 'cover',
};

type Props = Omit<RNImageProps, 'source'> & { source: any };

export function CachedImage({ resizeMode = 'cover', onError, onLoad, source, ...rest }: Props) {
  return (
    <ExpoImage
      {...(rest as any)}
      source={source}
      contentFit={FIT[resizeMode] ?? 'cover'}
      cachePolicy="memory-disk"
      transition={0}
      onError={onError as any}
      onLoad={onLoad as any}
    />
  );
}

export default CachedImage;
