import { Canvas } from '@react-three/fiber';
import { Asset } from 'expo-asset';
import { Vehicle3DScene, Vehicle3DSceneProps } from './Vehicle3DScene';

export function Vehicle3DCanvas({ model, ...rest }: Vehicle3DSceneProps) {
  const source = typeof model === 'string' ? model : Asset.fromModule(model).uri;

  return (
    <Canvas
      camera={{ position: [0, 3.1, 8.2], fov: 32, near: 0.1, far: 100 }}
      dpr={[1, 2]}
      style={{ flex: 1 }}
    >
      <Vehicle3DScene model={source} {...rest} />
    </Canvas>
  );
}
