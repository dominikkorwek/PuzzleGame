import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface BadgeProps {
  text: string;
  color?: string;
  textColor?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  text,
  color = '#eab308',
  textColor = '#000',
}) => (
  <View style={[styles.badge, { backgroundColor: color }]}>
    <Text style={[styles.text, { color: textColor }]}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: 'bold',
  },
});
