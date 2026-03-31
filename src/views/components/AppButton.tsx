import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle, TextStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

type ButtonVariant = 'gradient' | 'outline' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: React.ReactNode;
  disabled?: boolean;
  size?: ButtonSize;
}

const sizeConfig: Record<ButtonSize, { height: number; fontSize: number }> = {
  sm: { height: 36, fontSize: 14 },
  md: { height: 48, fontSize: 16 },
  lg: { height: 56, fontSize: 18 },
};

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'gradient',
  icon,
  disabled = false,
  size = 'md',
}) => {
  const { height, fontSize } = sizeConfig[size];

  const content = (extraStyle?: ViewStyle) => (
    <View style={[styles.inner, { height }, extraStyle]}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text style={[styles.text, { fontSize }]}>{title}</Text>
    </View>
  );

  const wrapTouchable = (child: React.ReactNode, baseStyle?: ViewStyle) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[styles.base, { opacity: disabled ? 0.5 : 1 }, baseStyle]}
    >
      {child}
    </TouchableOpacity>
  );

  if (variant === 'gradient') {
    return wrapTouchable(
      <LinearGradient
        colors={['#a855f7', '#ec4899']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.gradient, { height }]}
      >
        {content()}
      </LinearGradient>,
    );
  }

  const variantStyles: Record<Exclude<ButtonVariant, 'gradient'>, ViewStyle> = {
    outline: styles.outline,
    ghost: styles.ghost,
    destructive: styles.destructive,
  };

  return wrapTouchable(content(variantStyles[variant]), { height });
};

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  gradient: {
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inner: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    color: '#ffffff',
    fontWeight: '600',
  },
  outline: {
    borderWidth: 1,
    borderColor: '#6b7280',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  destructive: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
  },
});
