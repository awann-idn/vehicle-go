import React, { useContext } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
};

export function Screen({ children, scroll, padded = true, style, contentStyle }: Props) {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext) ?? 0;
  const bottomClearance = tabBarHeight > 0 ? tabBarHeight + spacing.base : insets.bottom + spacing.base;

  if (scroll) {
    return (
      <SafeAreaView style={[styles.root, style]} edges={['left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            { paddingTop: insets.top, paddingBottom: bottomClearance },
            padded && styles.padded,
            contentStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, padded && styles.padded, style]} edges={['left', 'right']}>
      <View style={[styles.fill, { paddingTop: insets.top, paddingBottom: tabBarHeight > 0 ? tabBarHeight : 0 }]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  padded: {
    paddingHorizontal: spacing.lg,
  },
});
