import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Order } from '../api/types';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';
import { formatRupiah } from '../lib/formatters';
import { Card } from './Card';

type Period = 'Bulanan' | 'Mingguan' | 'Tahunan';
const PERIODS: Period[] = ['Bulanan', 'Mingguan', 'Tahunan'];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function OwnerAnalysisChart({ orders }: { orders: Order[] }) {
  const [period, setPeriod] = useState<Period>('Bulanan');

  const buckets = useMemo(() => {
    const now = new Date();
    const validOrders = orders.filter((o) => o.status !== 'Dibatalkan');

    if (period === 'Mingguan') {
      const items = Array.from({ length: 5 }, (_, idx) => {
        const d = new Date(now);
        d.setDate(now.getDate() - (4 - idx));
        const key = d.toISOString().slice(0, 10);
        return { key, label: DAY_NAMES[d.getDay()], value: 0 };
      });
      const map = new Map(items.map((i) => [i.key, i]));
      validOrders.forEach((o) => {
        if (!o.startDateRaw) return;
        const key = o.startDateRaw.slice(0, 10);
        const bucket = map.get(key);
        if (bucket) bucket.value += o.total || 0;
      });
      return items;
    }

    if (period === 'Tahunan') {
      const currentYear = now.getFullYear();
      const items = Array.from({ length: 4 }, (_, idx) => {
        const yr = currentYear - (3 - idx);
        return { key: String(yr), label: String(yr), value: 0 };
      });
      const map = new Map(items.map((i) => [i.key, i]));
      validOrders.forEach((o) => {
        if (!o.startDateRaw) return;
        const yr = o.startDateRaw.slice(0, 4);
        const bucket = map.get(yr);
        if (bucket) bucket.value += o.total || 0;
      });
      return items;
    }

    const items = Array.from({ length: 5 }, (_, idx) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (4 - idx), 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { key, label: MONTH_NAMES[d.getMonth()], value: 0 };
    });
    const map = new Map(items.map((i) => [i.key, i]));
    validOrders.forEach((o) => {
      if (!o.startDateRaw) return;
      const key = o.startDateRaw.slice(0, 7);
      const bucket = map.get(key);
      if (bucket) bucket.value += o.total || 0;
    });
    return items;
  }, [orders, period]);

  const maxVal = useMemo(() => Math.max(...buckets.map((b) => b.value), 1), [buckets]);
  const totalPeriod = useMemo(
    () => buckets.reduce((sum, b) => sum + b.value, 0),
    [buckets]
  );

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Analisis</Text>
          <Text style={styles.total}>Total: {formatRupiah(totalPeriod)}</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {PERIODS.map((item) => {
          const active = period === item;
          return (
            <Pressable
              key={item}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setPeriod(item)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {item.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.chartBox}>
        {buckets.map((b) => {
          const isPeak = b.value > 0 && b.value === maxVal;
          const heightPct = b.value > 0 ? Math.max(18, Math.round((b.value / maxVal) * 100)) : 12;
          return (
            <View key={b.key} style={styles.barCol}>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { height: `${heightPct}%` },
                    isPeak ? styles.barFillPeak : b.value === 0 ? styles.barFillEmpty : null,
                  ]}
                />
              </View>
              <Text style={[styles.barLabel, isPeak && styles.barLabelPeak]}>{b.label}</Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    ...typography.h3,
  },
  total: {
    ...typography.caption,
    color: colors.text.muted,
    marginTop: 2,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.secondary,
    letterSpacing: 0.5,
  },
  tabTextActive: {
    color: colors.text.white,
  },
  chartBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 136,
    paddingTop: spacing.md,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: 16,
    paddingBottom: spacing.sm,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    height: '100%',
  },
  barTrack: {
    flex: 1,
    width: 26,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: 24,
    borderRadius: 8,
    backgroundColor: '#8B91A3',
  },
  barFillPeak: {
    backgroundColor: colors.accent,
  },
  barFillEmpty: {
    backgroundColor: '#D5D9E4',
  },
  barLabel: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 10,
    color: colors.text.muted,
  },
  barLabelPeak: {
    color: colors.text.primary,
    fontFamily: 'Manrope_800ExtraBold',
  },
});
