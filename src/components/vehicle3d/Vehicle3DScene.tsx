/* eslint-disable react/no-unknown-property, react-hooks/immutability */
import { RefObject, Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type Vehicle3DOrbit = { x: number; y: number };

export type Vehicle3DSceneProps = {
  model: number | string;
  orbit: RefObject<Vehicle3DOrbit>;
  zoom: RefObject<number>;
  dragging: RefObject<boolean>;
};

const MODEL_LENGTH = 4.3;
const CAMERA_DISTANCE = 8.2;
const CAMERA_HEIGHT = 3.1;
const LOOK_AT_Y = 0.85;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function prepareModel(source: THREE.Object3D) {
  const model = source.clone(true);

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const longest = Math.max(size.x, size.z) || 1;
  model.scale.multiplyScalar(MODEL_LENGTH / longest);

  const scaled = new THREE.Box3().setFromObject(model);
  const center = scaled.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaled.min.y;

  return model;
}

function CarModel({ model }: { model: number | string }) {
  const gltf = useLoader(GLTFLoader, model as unknown as string);
  const prepared = useMemo(() => prepareModel(gltf.scene), [gltf.scene]);
  return <primitive object={prepared} />;
}

function CarRig({
  orbit,
  zoom,
  dragging,
  group,
}: {
  orbit: RefObject<Vehicle3DOrbit>;
  zoom: RefObject<number>;
  dragging: RefObject<boolean>;
  group: RefObject<THREE.Group | null>;
}) {
  const idle = useRef(0);

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05);
    const car = group.current;
    if (!car) return;

    if (dragging.current) {
      idle.current = 0;
    } else {
      idle.current += step;
      if (idle.current > 1.2) {
        orbit.current.y += step * 0.35;
      }
    }

    car.rotation.y = orbit.current.y;
    car.rotation.x = orbit.current.x;

    const camera = state.camera;
    const targetZ = CAMERA_DISTANCE / Math.max(0.6, zoom.current);
    camera.position.z += (targetZ - camera.position.z) * clamp01(step * 8);
    camera.position.y += (CAMERA_HEIGHT - camera.position.y) * clamp01(step * 8);
    camera.lookAt(0, LOOK_AT_Y, 0);
  });

  return null;
}

export function Vehicle3DScene({ model, orbit, zoom, dragging }: Vehicle3DSceneProps) {
  const group = useRef<THREE.Group | null>(null);

  return (
    <>
      <color attach="background" args={['#f1f5fb']} />
      <ambientLight intensity={0.85} />
      <hemisphereLight args={['#ffffff', '#cbd5e1', 0.55]} />
      <directionalLight position={[5, 9, 6]} intensity={1.7} />
      <directionalLight position={[-6, 4, -5]} intensity={0.55} />

      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial color="#e6ecf5" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} scale={[1.6, 2.4, 1]}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color="#0b1220" transparent opacity={0.12} />
      </mesh>

      <group ref={group}>
        <Suspense fallback={null}>
          <CarModel model={model} />
        </Suspense>
      </group>

      <CarRig orbit={orbit} zoom={zoom} dragging={dragging} group={group} />
    </>
  );
}
