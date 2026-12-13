import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

const LIQUID_BOTTOM = 0.24;
const LIQUID_TOP = 2.62;

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const GLASS_PROFILE = [
  [0, 0], [0.66, 0], [0.79, 0.05], [0.87, 0.16], [0.92, 0.34],
  [0.93, 0.6], [0.96, 2.42], [0.99, 2.68], [1.01, 2.78],
  [0.99, 2.84], [0.91, 2.84], [0.88, 2.74], [0.86, 2.58],
  [0.85, 0.6], [0.81, 0.36], [0.72, 0.24], [0.58, 0.2], [0, 0.2],
].map(([x, y]) => new THREE.Vector2(x, y));

const LIQUID_PROFILE = [
  [0, LIQUID_BOTTOM], [0.62, LIQUID_BOTTOM], [0.76, 0.32], [0.82, 0.48],
  [0.84, 0.72], [0.855, 2.5], [0.865, 2.66], [0, 2.66],
].map(([x, y]) => new THREE.Vector2(x, y));

const LIQUID_VERT = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying float vHeight;
  void main() {
    vHeight = position.y;
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LIQUID_FRAG = /* glsl */ `
  uniform float uLevel;
  uniform float uTime;
  uniform float uMotion;
  varying vec3 vNormalW;
  varying vec3 vWorld;
  varying float vHeight;
  void main() {
    if (vHeight > uLevel) discard;
    vec3 V = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - abs(dot(V, normalize(vNormalW))), 2.4);
    float h = clamp((vHeight - 0.2) / max(uLevel - 0.2, 0.001), 0.0, 1.0);
    vec3 deep = vec3(0.025, 0.06, 0.18);
    vec3 high = vec3(0.17, 0.32, 0.82);
    vec3 color = mix(deep, high, pow(h, 1.25));
    float caustic = sin(vWorld.x * 17.0 + uTime * 0.8 * uMotion)
                  * sin(vWorld.z * 14.0 - uTime * 0.6 * uMotion) * 0.028;
    color += caustic;
    color += fresnel * vec3(0.34, 0.46, 0.95) * 0.6;
    float alpha = 0.7 + fresnel * 0.26;
    gl_FragColor = vec4(color, alpha);
  }
`;

const SURFACE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float wave = sin(p.x * 9.0 + uTime * 1.1 * uMotion) * 0.5
               + cos(p.y * 7.0 - uTime * 0.8 * uMotion) * 0.5;
    p.z += wave * 0.014 * uMotion;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const SURFACE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uMotion;
  varying vec2 vUv;
  void main() {
    float d = distance(vUv, vec2(0.5)) * 2.0;
    if (d > 1.0) discard;
    float ripple = sin(d * 26.0 - uTime * 1.4 * uMotion) * 0.5 + 0.5;
    float rim = smoothstep(0.55, 1.0, d);
    vec3 color = mix(vec3(0.28, 0.44, 0.95), vec3(0.62, 0.72, 1.0), rim);
    color += ripple * 0.05;
    float alpha = (0.5 + rim * 0.4) * uOpacity;
    gl_FragColor = vec4(color, alpha);
  }
`;

const POINT_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aClass;
  uniform float uLevel;
  uniform float uTime;
  uniform float uDetect;
  uniform float uReveal;
  uniform float uMotion;
  varying float vAlpha;
  varying float vClass;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.35 * uMotion + aPhase * 6.2831) * 0.025 * uMotion;
    p.z += cos(uTime * 0.28 * uMotion + aPhase * 6.2831) * 0.025 * uMotion;
    float visible = step(p.y, uLevel);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * (44.0 / -mv.z) * (1.0 + uDetect * aClass * 0.8);
    float twinkle = 0.65 + 0.35 * sin(uTime * 0.9 + aPhase * 6.2831) * uMotion;
    vAlpha = visible * uReveal * twinkle;
    vClass = aClass * uDetect;
  }
`;

const POINT_FRAG = /* glsl */ `
  varying float vAlpha;
  varying float vClass;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.06, d);
    vec3 normalColor = vec3(0.6, 0.74, 1.0);
    vec3 fraudColor = vec3(1.0, 0.54, 0.36);
    vec3 color = mix(normalColor, fraudColor, vClass);
    gl_FragColor = vec4(color, soft * vAlpha * 0.9);
  }
`;

const FLOW_VERT = /* glsl */ `
  attribute float aOffset;
  attribute float aSpeed;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aSize;
  uniform float uTime;
  uniform float uFlow;
  uniform float uMotion;
  varying float vAlpha;
  void main() {
    float p = fract(aOffset + uTime * 0.055 * aSpeed * uMotion);
    float eased = p * p * (3.0 - 2.0 * p);
    float y = mix(5.2 + aRadius * 0.35, 2.55, p * p);
    float rad = mix(aRadius, 0.1 + aRadius * 0.06, eased);
    float ang = aAngle + p * 5.0;
    vec3 pos = vec3(cos(ang) * rad, y, sin(ang) * rad);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * (52.0 / -mv.z);
    vAlpha = sin(p * 3.14159) * uFlow * 0.8;
  }
`;

const FLOW_FRAG = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = distance(gl_PointCoord, vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(0.55, 0.68, 1.0, soft * vAlpha);
  }
`;

function Vessel() {
  const glass = useMemo(() => new THREE.LatheGeometry(GLASS_PROFILE, 96), []);
  return (
    <mesh geometry={glass} renderOrder={2}>
<meshPhysicalMaterial
          color="#9db4dd"
          transmission={0.55}
          opacity={0.5}
          thickness={0.22}
          roughness={0.08}
          ior={1.46}
          attenuationColor="#7e9bd6"
          attenuationDistance={1.6}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={0.7}
          transparent
          depthWrite={false}
          side={THREE.FrontSide}
        />
    </mesh>
  );
}

function Liquid({
  progressRef,
  reduced,
}: {
  progressRef: React.MutableRefObject<number>;
  reduced: boolean;
}) {
  const liquidRef = useRef<THREE.ShaderMaterial>(null);
  const surfaceRef = useRef<THREE.ShaderMaterial>(null);
  const surfaceMesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.LatheGeometry(LIQUID_PROFILE, 96), []);

  const uniforms = useMemo(
    () => ({
      uLevel: { value: LIQUID_BOTTOM },
      uTime: { value: 0 },
      uMotion: { value: reduced ? 0 : 1 },
      uOpacity: { value: 0 },
    }),
    [reduced]
  );

  useFrame((state) => {
    const progress = progressRef.current;
    const fill = THREE.MathUtils.smoothstep(progress, 0.1, 0.94);
    const level = THREE.MathUtils.lerp(LIQUID_BOTTOM, LIQUID_TOP, fill);
    const time = state.clock.elapsedTime;
    if (liquidRef.current) {
      liquidRef.current.uniforms.uLevel.value = level;
      liquidRef.current.uniforms.uTime.value = time;
    }
    if (surfaceRef.current) {
      surfaceRef.current.uniforms.uTime.value = time;
      surfaceRef.current.uniforms.uOpacity.value = Math.min(1, fill * 14);
    }
    if (surfaceMesh.current) {
      surfaceMesh.current.position.y = level + 0.005;
      surfaceMesh.current.visible = fill > 0.005;
    }
  });

  return (
    <>
      <mesh geometry={geometry} renderOrder={3}>
        <shaderMaterial
          ref={liquidRef}
          vertexShader={LIQUID_VERT}
          fragmentShader={LIQUID_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={surfaceMesh} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <planeGeometry args={[1.74, 1.74, 48, 48]} />
        <shaderMaterial
          ref={surfaceRef}
          vertexShader={SURFACE_VERT}
          fragmentShader={SURFACE_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </>
  );
}

function DataPoints({
  progressRef,
  reduced,
}: {
  progressRef: React.MutableRefObject<number>;
  reduced: boolean;
}) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const linesMaterial = useRef<THREE.ShaderMaterial>(null);

  const { pointsGeometry, linesGeometry, uniforms } = useMemo(() => {
    const random = seededRandom(19);
    const count = 340;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const classes = new Float32Array(count);
    const fraudPositions: THREE.Vector3[] = [];

    for (let i = 0; i < count; i++) {
      const radius = Math.sqrt(random()) * 0.76;
      const theta = random() * Math.PI * 2;
      const y = 0.34 + random() * 2.2;
      const isFraud = random() < 0.1;
      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * radius;
      sizes[i] = 0.9 + random() * 1.9;
      phases[i] = random();
      classes[i] = isFraud ? 1 : 0;
      if (isFraud) {
        fraudPositions.push(
          new THREE.Vector3(positions[i * 3], y, positions[i * 3 + 2])
        );
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    geo.setAttribute("aClass", new THREE.BufferAttribute(classes, 1));

    const links: number[] = [];
    fraudPositions.forEach((point, i) => {
      const next = fraudPositions[(i + 1) % fraudPositions.length];
      if (i % 2 === 0 && next) {
        links.push(point.x, point.y, point.z, next.x, next.y, next.z);
      }
    });
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(links), 3)
    );

    return {
      pointsGeometry: geo,
      linesGeometry: lineGeo,
      uniforms: {
        uLevel: { value: LIQUID_BOTTOM },
        uTime: { value: 0 },
        uDetect: { value: 0 },
        uReveal: { value: 0 },
        uMotion: { value: reduced ? 0 : 1 },
      },
    };
  }, [reduced]);

  useFrame((state) => {
    const progress = progressRef.current;
    const fill = THREE.MathUtils.smoothstep(progress, 0.1, 0.94);
    const level = THREE.MathUtils.lerp(LIQUID_BOTTOM, LIQUID_TOP, fill);
    const reveal = THREE.MathUtils.smoothstep(progress, 0.2, 0.42);
    const detect = THREE.MathUtils.smoothstep(progress, 0.58, 0.76);
    if (material.current) {
      material.current.uniforms.uLevel.value = level;
      material.current.uniforms.uTime.value = state.clock.elapsedTime;
      material.current.uniforms.uReveal.value = reveal;
      material.current.uniforms.uDetect.value = detect;
    }
    if (linesMaterial.current) {
      linesMaterial.current.uniforms.uOpacity.value = detect * 0.32;
    }
  });

  return (
    <group>
      <lineSegments geometry={linesGeometry} renderOrder={5}>
        <shaderMaterial
          ref={linesMaterial}
          vertexShader={`void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
          fragmentShader={`uniform float uOpacity; void main(){ gl_FragColor = vec4(1.0,0.54,0.36,uOpacity); }`}
          uniforms={{ uOpacity: { value: 0 } }}
          transparent
          depthWrite={false}
        />
      </lineSegments>
      <points geometry={pointsGeometry} renderOrder={2} frustumCulled={false}>
        <shaderMaterial
          ref={material}
          vertexShader={POINT_VERT}
          fragmentShader={POINT_FRAG}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

function FlowParticles({
  progressRef,
  reduced,
}: {
  progressRef: React.MutableRefObject<number>;
  reduced: boolean;
}) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const { geometry, uniforms } = useMemo(() => {
    const random = seededRandom(71);
    const count = 84;
    const offsets = new Float32Array(count);
    const speeds = new Float32Array(count);
    const radii = new Float32Array(count);
    const angles = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      offsets[i] = random();
      speeds[i] = 0.65 + random() * 0.9;
      radii[i] = 0.8 + random() * 2.1;
      angles[i] = random() * Math.PI * 2;
      sizes[i] = 0.7 + random() * 1.4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("aOffset", new THREE.BufferAttribute(offsets, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute("aRadius", new THREE.BufferAttribute(radii, 1));
    geo.setAttribute("aAngle", new THREE.BufferAttribute(angles, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uFlow: { value: 0 },
        uMotion: { value: reduced ? 0 : 1 },
      },
    };
  }, [reduced]);

  useFrame((state) => {
    if (!material.current) return;
    const progress = progressRef.current;
    const flow =
      THREE.MathUtils.smoothstep(progress, 0.12, 0.26) *
      (1 - THREE.MathUtils.smoothstep(progress, 0.86, 1) * 0.72);
    material.current.uniforms.uTime.value = state.clock.elapsedTime;
    material.current.uniforms.uFlow.value = flow;
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={6}>
      <shaderMaterial
        ref={material}
        vertexShader={FLOW_VERT}
        fragmentShader={FLOW_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function VesselScene({
  progressRef,
  reduced,
  active,
}: {
  progressRef: React.MutableRefObject<number>;
  reduced: boolean;
  active: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ position: [0, 1.5, 7.2], fov: 34, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={active ? "always" : "never"}
      onCreated={({ camera }) => camera.lookAt(0, 1.25, 0)}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={0.18} />
      <directionalLight position={[3, 6, 5]} intensity={0.55} color="#e6ecff" />
      <pointLight position={[-3, 2, -2]} intensity={8} distance={12} color="#7c96ff" />
      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[0, 5, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[7, 4, 1]}
          color="#f5f7ff"
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[-4, 1, 2]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[3, 6, 1]}
          color="#8aa6ff"
        />
        <Lightformer
          form="rect"
          intensity={0.85}
          position={[4, 0, -1]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[3, 5, 1]}
          color="#b39dff"
        />
      </Environment>
      <group position={[0, -1.35, 0]}>
        <Vessel />
        <Liquid progressRef={progressRef} reduced={reduced} />
        <DataPoints progressRef={progressRef} reduced={reduced} />
        <FlowParticles progressRef={progressRef} reduced={reduced} />
      </group>
      <ContactShadows
        position={[0, -1.42, 0]}
        opacity={0.42}
        scale={9}
        blur={2.6}
        far={4}
        color="#000000"
      />
    </Canvas>
  );
}

export function VesselFallback({
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const fill = Math.min(1, Math.max(0, (progressRef.current - 0.1) / 0.84));
      ref.current?.style.setProperty("--fill", fill.toFixed(4));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [progressRef]);

  return (
    <div className="flex h-full items-center justify-center">
      <div
        ref={ref}
        className="vessel-fallback"
        role="img"
        aria-label="Glass vessel filling with transaction data"
      />
    </div>
  );
}

import { useEffect } from "react";