import React, { useState } from 'react';
import { Image, View, Text, StyleSheet, ImageStyle } from 'react-native';

interface ImageWithFallbackProps {
  uri: string;
  style?: ImageStyle;
  fallbackText?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({
  uri,
  style,
  fallbackText = 'No image',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <View style={[styles.fallback, style]}>
        <Text style={styles.fallbackIcon}>🖼</Text>
        <Text style={styles.fallbackText}>{fallbackText}</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      onError={() => setHasError(true)}
    />
  );
};

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  fallbackText: {
    fontSize: 12,
    color: '#9ca3af',
  },
});
