import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, type Group, type InstancedMesh } from "three";
import { roundedBox } from "./kit/geo";
import { damp, safeDt } from "./kit/math";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { SpatialMeter3D } from "./SpatialMeter3D";

export type StorageKind = "plaintext" | "base64" | "aes-gcm" | "sha256" | "sha256-salt" | "pbkdf2";

const PACKETS = 16;
const INPUT_COLOR = new Color("#cfd8ea");
const ALICE_DIVERGE = new Color("#30c46b");
const BOB_DIVERGE = new Color("#58b8ff");

function DualStreamRefinery({ kind }: { kind: StorageKind }) {
  const rotor = useRef<Group>(null);
  const ivBeacon = useRef<Group>(null);
  const saltA = useRef<Group>(null);
  const saltB = useRef<Group>(null);
  const coils = useRef<(Group | null)[]>([]);

  const sameOutput = kind === "plaintext" || kind === "base64" || kind === "sha256";
  const color =
    kind === "plaintext"
      ? "#e5484d"
      : kind === "base64" || kind === "sha256"
        ? "#f5a623"
        : kind === "aes-gcm"
          ? "#4d94ff"
          : "#30c46b";

  const speed = useRef(0.7);
  const angle = useRef(0);
  const packets = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const chamberColor = useMemo(() => new Color(color), [color]);

  useLayoutEffect(() => {
    const m = packets.current;
    if (!m) return;
    for (let i = 0; i < PACKETS; i++) {
      m.setColorAt(i, INPUT_COLOR);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [color]);

  useFrame(({ clock }, delta) => {
    const dt = safeDt(delta);
    const t = clock.getElapsedTime();
    speed.current = damp(speed.current, kind === "pbkdf2" ? 1.85 : kind === "aes-gcm" ? 1.05 : 0.72, 3, dt);
    angle.current += speed.current * dt;
    if (rotor.current) rotor.current.rotation.y = angle.current;
    if (ivBeacon.current) ivBeacon.current.rotation.z = -angle.current * 1.4;
    if (saltA.current) saltA.current.position.y = 0.72 + Math.sin(t * 2.5) * 0.14;
    if (saltB.current) saltB.current.position.y = -0.1 + Math.cos(t * 2.5) * 0.14;
    for (let i = 0; i < coils.current.length; i++) {
      const c = coils.current[i];
      if (c) c.scale.setScalar(1 + Math.sin(t * 4.5 - i * 0.65) * 0.055);
    }

    const m = packets.current;
    if (m) {
      for (let i = 0; i < PACKETS; i++) {
        const lane = i % 2 === 0 ? 1 : -1;
        const p = (t * 0.34 + Math.floor(i / 2) / (PACKETS / 2)) % 1;
        const x = -1.72 + p * 3.44;
        const inside = Math.abs(x) < 0.55;
        dummy.position.set(x, lane * 0.58 * (inside ? 1 - (0.55 - Math.abs(x)) : 1), 0);
        dummy.scale.setScalar(inside ? 0.001 : 0.068);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);

        const outColor = sameOutput ? chamberColor : lane > 0 ? ALICE_DIVERGE : BOB_DIVERGE;
        m.setColorAt(i, x < 0 ? INPUT_COLOR : outColor);
      }
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });

  const aliceOutColor = sameOutput ? color : "#30c46b";
  const bobOutColor = sameOutput ? color : "#58b8ff";

  return (
    <group position={[0, 0.1, 0]}>
      {/* Translucent Glass Conduit Tubes + Metallic Flanges for Alice & Bob streams */}
      {[0.58, -0.58].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.095, 0.095, 3.45, 20]} />
            <meshPhysicalMaterial color="#8fa8d4" transparent opacity={0.14} roughness={0.12} metalness={0.1} depthWrite={false} />
          </mesh>
          {[-1.55, 1.55].map((fx) => (
            <mesh key={fx} position={[fx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.115, 0.022, 12, 24]} />
              <meshStandardMaterial color="#58637a" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Alice (upper stream) and Bob (lower stream) identical inputs */}
      <mesh geometry={roundedBox(0.48, 0.32, 0.32, 0.05)} position={[-1.95, 0.58, 0]}>
        <meshStandardMaterial color="#cfd8ea" metalness={0.55} roughness={0.24} />
      </mesh>
      <mesh geometry={roundedBox(0.48, 0.32, 0.32, 0.05)} position={[-1.95, -0.58, 0]}>
        <meshStandardMaterial color="#cfd8ea" metalness={0.55} roughness={0.24} />
      </mesh>

      {/* Salt Crystal Injectors for Salted / PBKDF2 */}
      {(kind === "sha256-salt" || kind === "pbkdf2") && (
        <>
          <group ref={saltA} position={[-1.1, 0.72, 0]}>
            <mesh geometry={roundedBox(0.26, 0.26, 0.26, 0.04)}>
              <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.55} metalness={0.35} roughness={0.2} />
            </mesh>
          </group>
          <group ref={saltB} position={[-1.1, -0.1, 0]}>
            <mesh geometry={roundedBox(0.26, 0.26, 0.26, 0.04)}>
              <meshStandardMaterial color="#58b8ff" emissive="#4d94ff" emissiveIntensity={0.55} metalness={0.35} roughness={0.2} />
            </mesh>
          </group>
        </>
      )}

      {/* Central Cryptographic Chamber */}
      <group ref={rotor} position={[0, 0, 0]}>
        {kind === "plaintext" && (
          <group>
            <mesh geometry={roundedBox(1.1, 1.55, 0.65, 0.08)}>
              <meshPhysicalMaterial color={color} transparent opacity={0.24} roughness={0.1} transmission={0.3} />
            </mesh>
            <mesh geometry={roundedBox(1.14, 1.59, 0.69, 0.08)}>
              <meshBasicMaterial color={color} wireframe transparent opacity={0.3} />
            </mesh>
          </group>
        )}
        {kind === "base64" && (
          <group>
            <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.44, 0.44, 0.4, 12]} />
              <meshStandardMaterial color={color} metalness={0.75} roughness={0.22} />
            </mesh>
            <mesh position={[0, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.44, 0.44, 0.4, 12]} />
              <meshStandardMaterial color={color} metalness={0.75} roughness={0.22} />
            </mesh>
          </group>
        )}
        {kind === "aes-gcm" && (
          <group>
            <mesh geometry={roundedBox(1.0, 1.25, 0.85, 0.09)}>
              <meshStandardMaterial color={color} metalness={0.68} roughness={0.22} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.84, 0.05, 18, 48]} />
              <meshStandardMaterial color="#a6c8ff" emissive="#4d94ff" emissiveIntensity={0.55} />
            </mesh>
            <group ref={ivBeacon}>
              <mesh position={[0.84, 0, 0]}>
                <octahedronGeometry args={[0.12, 0]} />
                <meshStandardMaterial color="#ffffff" emissive="#6aa8ff" emissiveIntensity={1.1} />
              </mesh>
            </group>
          </group>
        )}
        {(kind === "sha256" || kind === "sha256-salt") && (
          <group>
            <mesh>
              <octahedronGeometry args={[0.88, 0]} />
              <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.32} metalness={0.55} roughness={0.18} clearcoat={1} />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.93, 0]} />
              <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.18} />
            </mesh>
          </group>
        )}
        {kind === "pbkdf2" && (
          <group>
            {[-0.45, -0.22, 0, 0.22, 0.45].map((y, idx) => (
              <group key={idx} ref={(el) => { coils.current[idx] = el; }} position={[0, y, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.78 - Math.abs(idx - 2) * 0.1, 0.045, 16, 48]} />
                  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} metalness={0.78} roughness={0.18} />
                </mesh>
              </group>
            ))}
          </group>
        )}
      </group>

      <instancedMesh ref={packets} args={[undefined, undefined, PACKETS]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>

      {/* Output Streams: Identical vs Divergent */}
      <mesh geometry={roundedBox(0.56, 0.36, 0.36, 0.05)} position={[1.95, 0.58, 0]}>
        <meshStandardMaterial color={aliceOutColor} emissive={aliceOutColor} emissiveIntensity={0.38} metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh geometry={roundedBox(0.56, 0.36, 0.36, 0.05)} position={[1.95, -0.58, 0]}>
        <meshStandardMaterial color={bobOutColor} emissive={bobOutColor} emissiveIntensity={0.38} metalness={0.5} roughness={0.25} />
      </mesh>
    </group>
  );
}

export default function StorageMachineScene({ kind }: { kind: StorageKind }) {
  const accent =
    kind === "plaintext" ? "#e5484d" : kind === "base64" || kind === "sha256" ? "#f5a623" : kind === "aes-gcm" ? "#4d94ff" : "#30c46b";
  const ratio =
    kind === "plaintext" ? 0.05 : kind === "base64" ? 0.15 : kind === "sha256" ? 0.4 : kind === "aes-gcm" ? 0.72 : kind === "sha256-salt" ? 0.85 : 1;
  return (
    <Stage3D camera={{ position: [0.3, 0.9, 4.9] }}>
      <SceneStudio accentColor={accent}>
        <DualStreamRefinery kind={kind} />
        <SpatialMeter3D ratio={ratio} color={accent} position={[0, -1.98, 1.55]} />
      </SceneStudio>
    </Stage3D>
  );
}
