import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, type Group, type InstancedMesh } from "three";
import { roundedBox } from "./kit/geo";
import { damp, FLOOR_Y, safeDt } from "./kit/math";
import { SceneStudio } from "./SceneStudio";
import { Stage3D } from "./kit/Stage3D";
import { SpatialMeter3D } from "./SpatialMeter3D";

export type StorageKind = "plaintext" | "base64" | "aes-gcm" | "sha256" | "sha256-salt" | "pbkdf2";

const PACKETS = 16;
const INPUT_COLOR = new Color("#cfd8ea");
const ALICE_DIVERGE = new Color("#30c46b");
const BOB_DIVERGE = new Color("#58b8ff");

function DualStreamRefinery({ kind, iterations = 25_000 }: { kind: StorageKind; iterations?: number | undefined }) {
  const rotor = useRef<Group>(null);
  const gearTop = useRef<Group>(null);
  const gearBot = useRef<Group>(null);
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

  const iterFactor = Math.min(2.2, 0.8 + (iterations / 100_000) * 1.4);

  useFrame(({ clock }, delta) => {
    const dt = safeDt(delta);
    const t = clock.getElapsedTime();
    const targetSpeed = kind === "pbkdf2" ? 1.45 * iterFactor : kind === "aes-gcm" ? 1.05 : kind === "plaintext" ? 0.25 : 0.75;
    speed.current = damp(speed.current, targetSpeed, 3, dt);
    angle.current += speed.current * dt;

    if (rotor.current) rotor.current.rotation.y = kind === "plaintext" || kind === "base64" ? 0 : angle.current;
    if (gearTop.current) gearTop.current.rotation.z = angle.current * 1.4;
    if (gearBot.current) gearBot.current.rotation.z = -angle.current * 1.4;
    if (ivBeacon.current) ivBeacon.current.rotation.z = -angle.current * 1.5;

    // Symmetric salt crystal injectors feeding down into Alice (+0.58) and up into Bob (-0.58)
    if (saltA.current) saltA.current.position.y = 0.94 + Math.sin(t * 2.6) * 0.09;
    if (saltB.current) saltB.current.position.y = -0.94 - Math.sin(t * 2.6) * 0.09;

    for (let i = 0; i < coils.current.length; i++) {
      const c = coils.current[i];
      if (c) c.scale.setScalar(1 + Math.sin(t * (3.5 * iterFactor) - i * 0.7) * 0.06);
    }

    const m = packets.current;
    if (m) {
      for (let i = 0; i < PACKETS; i++) {
        const lane = i % 2 === 0 ? 1 : -1;
        const p = (t * 0.34 + Math.floor(i / 2) / (PACKETS / 2)) % 1;
        const x = -1.72 + p * 3.44;
        // Packets ride cleanly along the straight glass conduits (y = ±0.58) and pass into the chamber
        const inside = Math.abs(x) < 0.48;
        dummy.position.set(x, lane * 0.58, 0);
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
    <group position={[0, 0.05, 0]}>
      {/* Grounded Refinery Chassis & Support Stanchions */}
      <group position={[0, FLOOR_Y - 0.05, 0]}>
        <mesh geometry={roundedBox(4.5, 0.14, 1.35, 0.04)} position={[0, 0.07, 0]}>
          <meshStandardMaterial color="#1a202e" metalness={0.86} roughness={0.28} />
        </mesh>
        {[-1.95, 0, 1.95].map((sx) => (
          <mesh key={sx} geometry={roundedBox(0.14, 1.45, 0.24, 0.03)} position={[sx, 0.78, 0]}>
            <meshStandardMaterial color="#273045" metalness={0.85} roughness={0.26} />
          </mesh>
        ))}
      </group>

      {/* Translucent Glass Conduit Tubes + Metallic Flanges for Alice (top) & Bob (bottom) */}
      {[0.58, -0.58].map((y) => (
        <group key={y} position={[0, y, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.095, 0.095, 3.48, 20]} />
            <meshPhysicalMaterial color="#8fa8d4" transparent opacity={0.16} roughness={0.1} metalness={0.1} depthWrite={false} />
          </mesh>
          {[-1.55, -0.56, 0.56, 1.55].map((fx) => (
            <mesh key={fx} position={[fx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.118, 0.022, 12, 24]} />
              <meshStandardMaterial color="#58637a" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Alice (upper stream) and Bob (lower stream) identical inputs */}
      <mesh geometry={roundedBox(0.5, 0.34, 0.34, 0.05)} position={[-1.95, 0.58, 0]}>
        <meshStandardMaterial color="#cfd8ea" metalness={0.55} roughness={0.24} />
      </mesh>
      <mesh geometry={roundedBox(0.5, 0.34, 0.34, 0.05)} position={[-1.95, -0.58, 0]}>
        <meshStandardMaterial color="#cfd8ea" metalness={0.55} roughness={0.24} />
      </mesh>

      {/* Symmetric Salt Crystal Injectors for Salted SHA-256 & PBKDF2 */}
      {(kind === "sha256-salt" || kind === "pbkdf2") && (
        <>
          {/* Injector collars mounted around Alice & Bob intake pipes */}
          <mesh position={[-1.05, 0.68, 0]}>
            <cylinderGeometry args={[0.07, 0.1, 0.22, 16]} />
            <meshStandardMaterial color="#3c4760" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[-1.05, -0.68, 0]}>
            <cylinderGeometry args={[0.1, 0.07, 0.22, 16]} />
            <meshStandardMaterial color="#3c4760" metalness={0.88} roughness={0.22} />
          </mesh>
          <group ref={saltA} position={[-1.05, 0.94, 0]}>
            <mesh geometry={roundedBox(0.24, 0.24, 0.24, 0.04)}>
              <meshStandardMaterial color="#30c46b" emissive="#30c46b" emissiveIntensity={0.6} metalness={0.35} roughness={0.2} />
            </mesh>
          </group>
          <group ref={saltB} position={[-1.05, -0.94, 0]}>
            <mesh geometry={roundedBox(0.24, 0.24, 0.24, 0.04)}>
              <meshStandardMaterial color="#58b8ff" emissive="#4d94ff" emissiveIntensity={0.6} metalness={0.35} roughness={0.2} />
            </mesh>
          </group>
        </>
      )}

      {/* Central Cryptographic Chamber */}
      <group ref={rotor} position={[0, 0, 0]}>
        {kind === "plaintext" && (
          <group>
            {/* Open transparent glass frame: passwords pass straight through exposed */}
            <mesh geometry={roundedBox(1.06, 1.5, 0.62, 0.08)}>
              <meshPhysicalMaterial color={color} transparent opacity={0.16} roughness={0.08} depthWrite={false} />
            </mesh>
            <mesh geometry={roundedBox(1.1, 1.54, 0.66, 0.08)}>
              <meshBasicMaterial color={color} wireframe transparent opacity={0.38} />
            </mesh>
          </group>
        )}
        {kind === "base64" && (
          <group>
            {/* Twin counter-rotating reversible encoding wheels */}
            <group ref={gearTop} position={[0, 0.44, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.42, 0.42, 0.36, 8]} />
                <meshStandardMaterial color={color} metalness={0.75} roughness={0.22} />
              </mesh>
              <mesh rotation={[0, 0, 0]}>
                <torusGeometry args={[0.45, 0.03, 12, 32]} />
                <meshStandardMaterial color="#ffd485" emissive={color} emissiveIntensity={0.45} />
              </mesh>
            </group>
            <group ref={gearBot} position={[0, -0.44, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.42, 0.42, 0.36, 8]} />
                <meshStandardMaterial color={color} metalness={0.75} roughness={0.22} />
              </mesh>
              <mesh rotation={[0, 0, 0]}>
                <torusGeometry args={[0.45, 0.03, 12, 32]} />
                <meshStandardMaterial color="#ffd485" emissive={color} emissiveIntensity={0.45} />
              </mesh>
            </group>
          </group>
        )}
        {kind === "aes-gcm" && (
          <group>
            <mesh geometry={roundedBox(1.0, 1.32, 0.82, 0.09)}>
              <meshStandardMaterial color={color} metalness={0.7} roughness={0.22} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.84, 0.05, 18, 48]} />
              <meshStandardMaterial color="#a6c8ff" emissive="#4d94ff" emissiveIntensity={0.6} />
            </mesh>
            <group ref={ivBeacon}>
              <mesh position={[0.84, 0, 0]}>
                <octahedronGeometry args={[0.13, 0]} />
                <meshStandardMaterial color="#ffffff" emissive="#6aa8ff" emissiveIntensity={1.2} />
              </mesh>
            </group>
          </group>
        )}
        {(kind === "sha256" || kind === "sha256-salt") && (
          <group>
            <mesh>
              <octahedronGeometry args={[0.88, 0]} />
              <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={0.34} metalness={0.55} roughness={0.18} clearcoat={1} />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.94, 0]} />
              <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.2} />
            </mesh>
          </group>
        )}
        {kind === "pbkdf2" && (
          <group>
            {[-0.48, -0.24, 0, 0.24, 0.48].map((y, idx) => (
              <group key={idx} ref={(el) => { coils.current[idx] = el; }} position={[0, y, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.78 - Math.abs(idx - 2) * 0.09, 0.045, 16, 48]} />
                  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} metalness={0.78} roughness={0.18} />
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
        <meshStandardMaterial color={aliceOutColor} emissive={aliceOutColor} emissiveIntensity={0.42} metalness={0.5} roughness={0.25} />
      </mesh>
      <mesh geometry={roundedBox(0.56, 0.36, 0.36, 0.05)} position={[1.95, -0.58, 0]}>
        <meshStandardMaterial color={bobOutColor} emissive={bobOutColor} emissiveIntensity={0.42} metalness={0.5} roughness={0.25} />
      </mesh>
    </group>
  );
}

export default function StorageMachineScene({ kind, iterations }: { kind: StorageKind; iterations?: number | undefined }) {
  const accent =
    kind === "plaintext" ? "#e5484d" : kind === "base64" || kind === "sha256" ? "#f5a623" : kind === "aes-gcm" ? "#4d94ff" : "#30c46b";
  const ratio =
    kind === "plaintext" ? 0.05 : kind === "base64" ? 0.15 : kind === "sha256" ? 0.4 : kind === "aes-gcm" ? 0.72 : kind === "sha256-salt" ? 0.85 : 1;
  return (
    <Stage3D camera={{ position: [0.25, 0.85, 5.1] }}>
      <SceneStudio accentColor={accent}>
        <DualStreamRefinery kind={kind} iterations={iterations} />
        <SpatialMeter3D ratio={ratio} color={accent} position={[0, -1.98, 1.55]} />
      </SceneStudio>
    </Stage3D>
  );
}
