import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

export function SkeletonCard() {
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View style={[styles.card, { opacity }]}>
      <View style={styles.thumb} />
      <View style={styles.body}>
        <View style={styles.lineLg} />
        <View style={styles.lineSm} />
        <View style={styles.lineMd} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  thumb: {
    width: 84,
    height: 70,
    borderRadius: 12,
    backgroundColor: colors.border,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  lineLg: {
    height: 14,
    width: '70%',
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  lineSm: {
    height: 11,
    width: '45%',
    borderRadius: 6,
    backgroundColor: colors.border,
  },
  lineMd: {
    height: 13,
    width: '55%',
    borderRadius: 6,
    backgroundColor: colors.border,
  },
});
