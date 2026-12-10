/* eslint-disable react-hooks/refs */
import { useEffect, useMemo, useRef } from 'react';
import { Modal, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { Box, RotateCcw, X } from 'lucide-react-native';
import { Vehicle3DOrbit } from './vehicle3d/Vehicle3DScene';
import { Vehicle3DCanvas } from './vehicle3d/Vehicle3DCanvas';
import { getVehicle3DModelKey, VEHICLE_3D_MODEL_MODULES } from '../lib/demoVehicleModels';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type Props = {
  visible: boolean;
  label: string;
  plate?: string | null;
  name?: string | null;
  onClose: () => void;
};

const DEFAULT_ORBIT: Vehicle3DOrbit = { x: 0.06, y: 0.7 };
const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.2;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function touchDistance(touches: readonly { pageX: number; pageY: number }[]) {
  const [a, b] = touches;
  if (!a || !b) return 0;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

export function Vehicle3DViewer({ visible, label, plate, name, onClose }: Props) {
  const orbit = useRef<Vehicle3DOrbit>({ ...DEFAULT_ORBIT });
  const zoom = useRef(1);
  const dragging = useRef(false);
  const gesture = useRef({ startX: 0, startY: 0, distance: 0 });

  useEffect(() => {
    if (!visible) return;
    orbit.current = { ...DEFAULT_ORBIT };
    zoom.current = 1;
  }, [visible]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          dragging.current = true;
          gesture.current = {
            startX: orbit.current.y,
            startY: orbit.current.x,
            distance: touchDistance(event.nativeEvent.touches),
          };
        },
        onPanResponderMove: (event, state) => {
          const touches = event.nativeEvent.touches;

          if (touches.length >= 2) {
            const distance = touchDistance(touches);
            if (gesture.current.distance > 0 && distance > 0) {
              zoom.current = clamp(
                zoom.current * (distance / gesture.current.distance),
                MIN_ZOOM,
                MAX_ZOOM
              );
            }
            gesture.current.distance = distance;
            return;
          }

          gesture.current.distance = 0;
          orbit.current.y = gesture.current.startX + state.dx * 0.011;
          orbit.current.x = clamp(gesture.current.startY - state.dy * 0.006, -0.32, 0.36);
        },
        onPanResponderRelease: () => {
          dragging.current = false;
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
        },
      }),
    []
  );

  const handleReset = () => {
    orbit.current = { ...DEFAULT_ORBIT };
    zoom.current = 1;
  };

  const modelKey = getVehicle3DModelKey(plate, name);
  const model = VEHICLE_3D_MODEL_MODULES[modelKey];

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        {visible ? (
          <Vehicle3DCanvas
            model={model}
            orbit={orbit}
            zoom={zoom}
            dragging={dragging}
          />
        ) : null}

        <View style={StyleSheet.absoluteFill} {...pan.panHandlers} />

        <View style={styles.header} pointerEvents="box-none">
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1}>
                {label}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {plate ? `${plate} • ` : ''}Pratinjau model 3D
              </Text>
            </View>
            <Pressable style={styles.iconBtn} onPress={handleReset} hitSlop={8}>
              <RotateCcw size={18} color={colors.text.primary} />
            </Pressable>
            <Pressable style={styles.iconBtn} onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.text.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.footer} pointerEvents="none">
          <View style={styles.hintPill}>
            <Box size={14} color={colors.text.secondary} />
            <Text style={styles.hint}>Geser untuk memutar • Cubit untuk zoom</Text>
          </View>
          <Text style={styles.disclaimer}>Ilustrasi 3D, bukan foto unit sebenarnya.</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f1f5fb',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingTop: spacing.xl + spacing.md,
    paddingHorizontal: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.text.muted,
    marginTop: 2,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  footer: {
    position: 'absolute',
    bottom: spacing.xl,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 6,
  },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  hint: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  disclaimer: {
    ...typography.caption,
    color: colors.text.muted,
    fontSize: 11,
  },
});
