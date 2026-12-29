import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text as RNText, useWindowDimensions, View, type TextProps } from 'react-native';

import { colors, COMPACT_HEIGHT, compactType, radius, size, space, stroke, TALL_HEIGHT, tallType, type } from '@/theme';

export function useScreenSize(): 'compact' | 'regular' | 'tall' {
  const { height } = useWindowDimensions();
  if (height < COMPACT_HEIGHT) return 'compact';
  return height >= TALL_HEIGHT ? 'tall' : 'regular';
}

type Variant = keyof typeof type;

export function Text({ variant = 'body', muted, style, ...props }: TextProps & { variant?: Variant; muted?: boolean }) {
  const screen = useScreenSize();
  const sized = screen === 'compact' ? compactType : screen === 'tall' ? tallType : undefined;
  return (
    <RNText
      maxFontSizeMultiplier={screen === 'compact' ? 1.08 : 1.15}
      {...props}
      style={[type[variant], sized?.[variant], { color: muted ? colors.textMuted : colors.text }, style]}
    />
  );
}

export function Button({ children, onPress, disabled, outline, testID }: {
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  outline?: boolean;
  testID: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        outline ? styles.outline : styles.primary,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Text variant="heading" numberOfLines={1} muted={disabled}>{children}</Text>
    </Pressable>
  );
}

export function Link({ url, children }: { url: string; children: string }) {
  return (
    <Text accessibilityRole="link" style={styles.link} onPress={() => Linking.openURL(url)}>{children}</Text>
  );
}

/** Back button, title and an optional note on the right. */
export function TopBar({ title, right }: { title: string; right?: string }) {
  return (
    <View style={styles.bar}>
      <Pressable
        testID="back"
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={space.sm}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
        <View style={styles.chevron} />
      </Pressable>
      <Text variant="label" accessibilityRole="header">{title}</Text>
      <View style={styles.right}>{right && <Text variant="caption" muted>{right}</Text>}</View>
    </View>
  );
}

/** Covers a player's name until the result. */
export function MysteryBar({ fill }: { fill?: boolean }) {
  return (
    <View accessible accessibilityLabel="Name hidden" style={[styles.mystery, fill && styles.mysteryFill]}>
      <Text variant="label" style={styles.mysteryText}>? ? ?</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: 'underline' },
  mystery: { height: size.mystery, alignSelf: 'flex-start', paddingHorizontal: space.md, borderRadius: radius.sm, backgroundColor: colors.mystery, justifyContent: 'center' },
  mysteryFill: { alignSelf: 'stretch', alignItems: 'center' },
  mysteryText: { color: colors.onMystery, letterSpacing: 4 },
  button: { height: size.button, borderRadius: radius.pill, borderWidth: stroke.bold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  outline: { backgroundColor: colors.surface, borderColor: colors.text },
  disabled: { backgroundColor: colors.track, borderColor: colors.track },
  pressed: { opacity: 0.6 },
  bar: { height: size.touch, flexDirection: 'row', alignItems: 'center' },
  back: { flex: 1, height: size.touch, justifyContent: 'center' },
  chevron: { width: 13, height: 13, marginLeft: space.xs, borderLeftWidth: 2.5, borderBottomWidth: 2.5, borderColor: colors.text, transform: [{ rotate: '45deg' }] },
  right: { flex: 1, alignItems: 'flex-end' },
});
