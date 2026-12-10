import { Canvas } from '@react-three/fiber/native';
import { Vehicle3DScene, Vehicle3DSceneProps } from './Vehicle3DScene';

export function Vehicle3DCanvas(props: Vehicle3DSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 3.1, 8.2], fov: 32, near: 0.1, far: 100 }}
      style={{ flex: 1 }}
    >
      <Vehicle3DScene {...props} />
    </Canvas>
  );
}
