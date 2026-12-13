import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const PARTICLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uMotion;
  varying float vAlpha;
  varying float vPhase;

  void main() {
    vec3 p = position;
    float t = uTime * 0.06 * uMotion;
    float c = cos(t);
    float s = sin(t);
    p.xz = mat2(c, -s, s, c) * p.xz;
    p.y += sin(uTime * 0.25 * uMotion + aPhase * 6.2831) * 0.05 * uMotion;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * (140.0 / -mv.z);
    vAlpha = 0.35 + 0.35 * sin(uTime * 0.6 + aPhase * 6.2831) * uMotion;
    vPhase = aPhase;
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vPhase;

  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, d);
    vec3 cool = vec3(0.62, 0.68, 0.82);
    vec3 blue = vec3(0.36, 0.49, 1.0);
    vec3 color = mix(cool, blue, step(0.92, vPhase));
    gl_FragColor = vec4(color, soft * (0.28 + vAlpha * 0.5));
  }
`;

function TransactionParticles({ reduced }: { reduced: boolean }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const { geometry, uniforms } = useMemo(() => {
    const random = seededRandom(42);
    const count = 460;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const radius = 2.3 + random() * 3.4;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.72;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 1;
      sizes[i] = 0.5 + random() * 1.5;
      phases[i] = random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: reduced ? 0 : 1 },
      },
    };
  }, [reduced]);

  useFrame((state) => {
    if (material.current) material.current.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={PARTICLE_VERT}
        fragmentShader={PARTICLE_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Sculpture({
  pointer,
  scrollRef,
  reduced,
}: {
  pointer: React.MutableRefObject<{ x: number; y: number }>;
  scrollRef: React.MutableRefObject<number>;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const knot = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();
  const compact = viewport.width < 6.5;

  useFrame((state, delta) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    const motion = reduced ? 0 : 1;
    const targetX = compact ? 0 : viewport.width * 0.235;
    const targetY = compact ? -viewport.height * 0.16 : 0.1;
    const scroll = scrollRef.current;

    group.current.position.x = THREE.MathUtils.damp(
      group.current.position.x,
      targetX + pointer.current.x * 0.14,
      3,
      delta
    );
    group.current.position.y = THREE.MathUtils.damp(
      group.current.position.y,
      targetY + pointer.current.y * 0.1 + scroll * 1.6,
      3,
      delta
    );
    group.current.rotation.x = THREE.MathUtils.damp(
      group.current.rotation.x,
      pointer.current.y * 0.12 + 0.12,
      3,
      delta
    );
    group.current.rotation.y = THREE.MathUtils.damp(
      group.current.rotation.y,
      pointer.current.x * 0.22 + scroll * 1.4,
      3,
      delta
    );
    const scale = (compact ? 0.72 : 1) * (1 - scroll * 0.16);
    group.current.scale.setScalar(scale);

    if (knot.current && motion) knot.current.rotation.z = t * 0.055;
    if (core.current && motion) {
      core.current.rotation.x = t * 0.3;
      core.current.rotation.y = -t * 0.42;
    }
  });

  return (
    <group ref={group}>
      <mesh ref={knot}>
        <torusKnotGeometry args={[1.12, 0.36, 260, 48, 2, 3]} />
        <meshPhysicalMaterial
          color="#d7e2fa"
          transmission={1}
          thickness={1.1}
          roughness={0.06}
          ior={1.46}
          attenuationColor="#9db8ff"
          attenuationDistance={2.4}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={0.85}
        />
      </mesh>
      <mesh ref={core} scale={0.24}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#7aa2ff"
          emissive="#3556d4"
          emissiveIntensity={1.6}
          roughness={0.25}
          metalness={0.35}
        />
      </mesh>
    </group>
  );
}

export default function HeroScene({
  reduced,
  active,
  scrollRef,
}: {
  reduced: boolean;
  active: boolean;
  scrollRef: React.MutableRefObject<number>;
}) {
  const pointer = useRef({ x: 0, y: 0 });

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 7], fov: 35, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={active ? "always" : "never"}
      onPointerMove={(event) => {
        pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
        pointer.current.y = -((event.clientY / window.innerHeight) * 2 - 1);
      }}
      onPointerLeave={() => {
        pointer.current.x = 0;
        pointer.current.y = 0;
      }}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={0.22} />
      <directionalLight position={[4, 6, 6]} intensity={0.6} color="#dfe7ff" />
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[0, 4, 3]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 4, 1]}
          color="#f4f6ff"
        />
        <Lightformer
          form="rect"
          intensity={1.35}
          position={[-4, 0, 2]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[4, 6, 1]}
          color="#7f9dff"
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          position={[4, -2, 1]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[3, 4, 1]}
          color="#b6a4ff"
        />
      </Environment>
      <TransactionParticles reduced={reduced} />
      <Sculpture pointer={pointer} scrollRef={scrollRef} reduced={reduced} />
    </Canvas>
  );
}

/** Reads hero scroll without re-rendering the scene. */
export function useHeroScrollRef() {
  return useRef(0);
}