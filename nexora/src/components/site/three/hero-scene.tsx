"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

type Props = { active: boolean; compact: boolean; onReady?: () => void };

const PINK = new THREE.Color("#ff168d");

/** Monolito "N" em porcelana branca brilhante com o ponto rosa da marca. */
function Monolith({ compact }: { compact: boolean }) {
  const group = useRef<THREE.Group>(null);
  const dot = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);

  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        metalness: 0.15,
        roughness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.1,
      }),
    [],
  );

  // Geometria do N: duas hastes e uma diagonal, proporções do logotipo.
  const H = 3.1;
  const W = 0.64;
  const gap = 2.2;
  const diagLen = Math.hypot(gap, H - W * 0.9);
  const diagAngle = Math.atan2(-(H - W * 0.9), gap);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const scroll = typeof window !== "undefined" ? Math.min(window.scrollY / window.innerHeight, 1.2) : 0;
    const targetY = -0.42 + state.pointer.x * 0.35 + scroll * 0.9;
    const targetX = 0.12 - state.pointer.y * 0.22 + scroll * 0.18;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetY + Math.sin(t * 0.35) * 0.06, 3.2, delta);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, targetX, 3.2, delta);
    g.position.y = -0.3 + Math.sin(t * 0.8) * 0.08 - scroll * 0.6;
    if (dot.current) {
      dot.current.position.y = H * 0.5 + 0.72 + Math.sin(t * 1.6) * 0.07;
      (dot.current.material as THREE.MeshPhysicalMaterial).emissiveIntensity = 0.85 + Math.sin(t * 2.2) * 0.2;
    }
    if (ring.current) ring.current.rotation.z += delta * 0.18;
    if (ring2.current) ring2.current.rotation.z -= delta * 0.11;
  });

  return (
    <group ref={group} scale={compact ? 0.9 : 1}>
      <RoundedBox args={[W, H, W]} radius={0.12} smoothness={compact ? 3 : 5} position={[-gap / 2, 0, 0]} material={body} />
      <RoundedBox args={[W, H, W]} radius={0.12} smoothness={compact ? 3 : 5} position={[gap / 2, 0, 0]} material={body} />
      <RoundedBox args={[diagLen, W * 0.98, W * 0.94]} radius={0.12} smoothness={compact ? 3 : 5} rotation={[0, 0, diagAngle]} material={body} />
      <mesh ref={dot} position={[gap / 2, H / 2 + 0.72, 0]}>
        <sphereGeometry args={[0.36, compact ? 24 : 48, compact ? 24 : 48]} />
        <meshPhysicalMaterial color={PINK} emissive={PINK} emissiveIntensity={0.9} roughness={0.18} metalness={0.1} clearcoat={1} clearcoatRoughness={0.05} />
      </mesh>
      <pointLight position={[gap / 2, H / 2 + 0.72, 0.8]} color={PINK} intensity={9} distance={5} />
      <mesh ref={ring} rotation={[Math.PI / 2.35, 0.25, 0]} position={[0, -0.1, 0]}>
        <torusGeometry args={[2.95, 0.006, 8, 160]} />
        <meshBasicMaterial color="#1c6ea4" transparent opacity={0.28} />
      </mesh>
      <mesh ref={ring2} rotation={[Math.PI / 2.1, -0.4, 0.3]} position={[0, -0.1, 0]}>
        <torusGeometry args={[3.45, 0.004, 8, 160]} />
        <meshBasicMaterial color="#ff168d" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

export default function HeroScene({ active, compact, onReady }: Props) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, compact ? 1.5 : 1.75]}
      camera={{ position: [0, 0.35, 9.8], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.95;
        onReady?.();
      }}
      aria-hidden
    >
      <ambientLight intensity={0.55} color="#e4f4fe" />
      <directionalLight position={[3, 5, 4]} intensity={0.9} />
      <Monolith compact={compact} />
      {/* Ambiente de estúdio construído localmente (sem download de HDR) */}
      <Environment resolution={compact ? 128 : 256} frames={1}>
        <color attach="background" args={["#a8daf7"]} />
        {/* softbox superior (brilho branco nas arestas) */}
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[0, 6, 1]} scale={[12, 1.2, 1]} rotation-x={Math.PI / 2} />
        {/* tiras verticais brancas para reflexos longos no metal */}
        <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[3.5, 0, 5]} scale={[0.6, 10, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#ffffff" position={[-3.5, 0, 5]} scale={[0.4, 10, 1]} />
        {/* luz de recorte rosa (rim) e um reflexo azul bebê */}
        <Lightformer form="rect" intensity={3} color="#ff168d" position={[-6, 0, -2]} scale={[1.2, 9, 1]} rotation-y={Math.PI / 2.5} />
        <Lightformer form="rect" intensity={2} color="#4aa8e0" position={[6, -1, -2]} scale={[1, 6, 1]} rotation-y={-Math.PI / 2.5} />
      </Environment>
    </Canvas>
  );
}
