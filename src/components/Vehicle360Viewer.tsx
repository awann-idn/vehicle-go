import React, { useMemo, useState } from 'react';
import {
  GestureResponderEvent,
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight, MoveHorizontal, RotateCw, X } from 'lucide-react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

export type VehiclePhotoItem = {
  id: string;
  angle: string;
  url: string | null;
  source?: ImageSourcePropType;
};

const ANGLE_ORDER = ['Sisi depan', 'Sisi kanan', 'Sisi belakang', 'Sisi kiri', 'Interior'];

export function sort360Photos<T extends { angle: string; url: string | null; source?: ImageSourcePropType }>(
  photos: T[]
): T[] {
  return [...photos]
    .filter((p) => !!p.url || !!p.source)
    .sort((a, b) => {
      const ia = ANGLE_ORDER.indexOf(a.angle);
      const ib = ANGLE_ORDER.indexOf(b.angle);
      const ra = ia === -1 ? 99 : ia;
      const rb = ib === -1 ? 99 : ib;
      return ra - rb;
    });
}

type Props = {
  visible: boolean;
  photos: VehiclePhotoItem[];
  initialIndex?: number;
  onClose: () => void;
};

export function Vehicle360Viewer({ visible, photos, initialIndex = 0, onClose }: Props) {
  const ordered = useMemo(() => sort360Photos(photos), [photos]);
  const [userIndex, setUserIndex] = useState<number | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; index: number } | null>(null);

  const safeIndex =
    ordered.length === 0
      ? 0
      : (userIndex ?? initialIndex) % ordered.length;
  const activeIndex = safeIndex < 0 ? safeIndex + ordered.length : safeIndex;
  const current = ordered[activeIndex];

  const handleResponderGrant = (evt: GestureResponderEvent) => {
    setDragStart({ x: evt.nativeEvent.pageX, index: activeIndex });
  };

  const handleResponderMove = (evt: GestureResponderEvent) => {
    if (!dragStart || ordered.length <= 1) return;
    const dx = evt.nativeEvent.pageX - dragStart.x;
    const deltaSteps = Math.round(-dx / 55);
    const count = ordered.length;
    const next = ((dragStart.index + deltaSteps) % count + count) % count;
    if (next !== activeIndex) {
      setUserIndex(next);
    }
  };

  const stepAngle = (delta: number) => {
    if (ordered.length === 0) return;
    setUserIndex(((activeIndex + delta) % ordered.length + ordered.length) % ordered.length);
  };

  const handleClose = () => {
    setUserIndex(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.header}>
          <View style={styles.titleWrap}>
            <View style={styles.badge360}>
              <RotateCw size={12} color={colors.text.white} />
              <Text style={styles.badge360Text}>GALERI</Text>
            </View>
            <Text style={styles.titleText} numberOfLines={1}>
              {current?.angle || 'Semua Sudut'} ({ordered.length ? activeIndex + 1 : 0}/{ordered.length})
            </Text>
          </View>
          <Pressable onPress={handleClose} style={styles.closeBtn}>
            <X size={20} color={colors.text.white} />
          </Pressable>
        </View>

        <View
          style={styles.stage}
          onStartShouldSetResponder={() => ordered.length > 1}
          onMoveShouldSetResponder={() => ordered.length > 1}
          onResponderGrant={handleResponderGrant}
          onResponderMove={handleResponderMove}
          onResponderRelease={() => setDragStart(null)}
        >
          {current ? (
            <Image
              source={current.source ?? { uri: current.url ?? undefined }}
              style={styles.stageImage}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.emptyText}>Belum ada foto untuk kendaraan ini.</Text>
          )}

          {ordered.length > 1 ? (
            <View style={styles.dragHint}>
              <MoveHorizontal size={14} color={colors.text.white} />
              <Text style={styles.dragHintText}>Geser kiri / kanan untuk memutar sudut</Text>
            </View>
          ) : null}
        </View>

        {ordered.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.anglePills}
            style={styles.angleScroll}
          >
            {ordered.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setUserIndex(idx)}
                  style={[styles.anglePill, active && styles.anglePillActive]}
                >
                  <Text style={[styles.anglePillText, active && styles.anglePillTextActive]}>
                    {item.angle}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {ordered.length > 1 ? (
          <View style={styles.controls}>
            <Pressable onPress={() => stepAngle(-1)} style={styles.navBtn}>
              <ChevronLeft size={22} color={colors.text.white} />
            </Pressable>
            <Text style={styles.controlsLabel}>Putar Sudut</Text>
            <Pressable onPress={() => stepAngle(1)} style={styles.navBtn}>
              <ChevronRight size={22} color={colors.text.white} />
            </Pressable>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 20, 35, 0.96)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge360: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  badge360Text: {
    fontFamily: 'Manrope_800ExtraBold',
    fontSize: 10,
    color: colors.text.white,
  },
  titleText: {
    flex: 1,
    ...typography.bodySm,
    fontFamily: 'Manrope_700Bold',
    color: colors.text.white,
  },
  closeBtn: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
  },
  stage: {
    height: 320,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#1A2138',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  stageImage: {
    width: '100%',
    height: '100%',
  },
  emptyText: {
    ...typography.bodySm,
    color: colors.text.muted,
  },
  dragHint: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 20, 35, 0.72)',
  },
  dragHintText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.white,
  },
  angleScroll: {
    flexGrow: 0,
    marginTop: spacing.base,
  },
  anglePills: {
    gap: 8,
  },
  anglePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  anglePillActive: {
    backgroundColor: colors.secondaryButton,
  },
  anglePillText: {
    fontFamily: 'Manrope_700Bold',
    fontSize: 11,
    color: colors.text.white,
  },
  anglePillTextActive: {
    color: colors.text.primary,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    marginTop: spacing.lg,
  },
  navBtn: {
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 999,
  },
  controlsLabel: {
    ...typography.bodySm,
    fontFamily: 'Manrope_700Bold',
    color: colors.text.white,
  },
});
