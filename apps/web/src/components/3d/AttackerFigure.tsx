import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MeshStandardMaterial, type Group } from "three";
import { damp, FLOOR_Y, safeDt } from "./kit/math";
import { roundedBox } from "./kit/geo";

export type AttackerStance = "breaching" | "probing" | "repelled" | "idle";

const STANCE_COLOR: Record<AttackerStance, string> = {
  breaching: "#ff4d5a",
  probing: "#f5a623",
  repelled: "#58d688",
  idle: "#7f8798",
};

const armor = new MeshStandardMaterial({ color: "#2a3142", metalness: 0.82, roughness: 0.26 });
const suit = new MeshStandardMaterial({ color: "#171c26", metalness: 0.6, roughness: 0.4 });
const plate = new MeshStandardMaterial({ color: "#2f374a", metalness: 0.85, roughness: 0.22 });

/** Jointed limb: upper segment hangs from the pivot; child pivot sits at its end (elbow/knee). */
function Limb({
  len,
  w,
  mat,
  top,
  upperRef,
  lowerRef,
  x,
  y,
}: {
  len: number;
  w: number;
  mat: MeshStandardMaterial;
  top: number;
  upperRef: React.RefObject<Group | null>;
  lowerRef: React.RefObject<Group | null>;
  x: number;
  y: number;
}) {
  return (
    <group ref={upperRef} position={[x, y, 0]}>
      <mesh geometry={roundedBox(w, len, w * 1.05, 0.035)} material={mat} position={[0, -len / 2, 0]} />
      <group ref={lowerRef} position={[0, -len, 0]}>
        <mesh geometry={roundedBox(w * 0.88, len, w * 0.95, 0.03)} material={mat} position={[0, -len / 2, 0]} />
      </group>
      <mesh geometry={roundedBox(w * 1.15, w * 1.15, w * 1.15, 0.04)} material={plate} position={[0, top, 0]} />
    </group>
  );
}

/**
 * Industrial jointed attacker. Walks toward the vault when the password is weak
 * (z <= 0) and is pushed back down the corridor as strength increases. Motion is
 * frame-rate independent (damped), with a continuous gait phase and stance poses.
 */
export function AttackerFigure({
  targetZ,
  stance,
  x = 0,
}: {
  targetZ: number;
  stance: AttackerStance;
  x?: number;
}) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const lArm = useRef<Group>(null);
  const rArm = useRef<Group>(null);
  const lFore = useRef<Group>(null);
  const rFore = useRef<Group>(null);
  const lLeg = useRef<Group>(null);
  const rLeg = useRef<Group>(null);
  const lShin = useRef<Group>(null);
  const rShin = useRef<Group>(null);
  const phase = useRef(0);
  const amp = useRef(0);
  const visor = useMemo(() => new MeshStandardMaterial({ color: STANCE_COLOR.idle, emissive: STANCE_COLOR.idle, emissiveIntensity: 1.3 }), []);
  const goal = useMemo(() => new Color(), []);

  useFrame(({ clock }, rawDt) => {
    const g = root.current;
    if (!g) return;
    const dt = safeDt(rawDt);
    const t = clock.elapsedTime;

    const dz = targetZ - g.position.z;
    g.position.z = damp(g.position.z, targetZ, 2.6, dt);
    const speed = Math.min(1, Math.abs(dz) / 0.6);
    const moving = stance === "probing" ? Math.max(speed, 0.45) : speed;
    amp.current = damp(amp.current, moving, 6, dt);
    phase.current += dt * (4 + 5 * amp.current);
    const s = Math.sin(phase.current) * amp.current;
    const c = Math.cos(phase.current) * amp.current;

    const lean = stance === "breaching" ? -0.16 : stance === "repelled" ? 0.14 : stance === "probing" ? -0.07 : 0;
    const breathe = Math.sin(t * 1.6) * 0.012 * (1 - amp.current);
    if (body.current) {
      body.current.rotation.x = damp(body.current.rotation.x, lean + breathe, 5, dt);
      body.current.position.y = Math.abs(c) * 0.035;
    }
    if (head.current) {
      head.current.rotation.y = stance === "idle" ? Math.sin(t * 0.7) * 0.35 : damp(head.current.rotation.y, 0, 4, dt);
      head.current.rotation.x = stance === "repelled" ? 0.2 : 0;
    }

    // legs: thigh swings, shin bends only on the back-swing
    const sw = 0.55;
    if (lLeg.current) lLeg.current.rotation.x = s * sw;
    if (rLeg.current) rLeg.current.rotation.x = -s * sw;
    if (lShin.current) lShin.current.rotation.x = Math.max(0, -s) * 0.9 * (amp.current > 0.05 ? 1 : 0);
    if (rShin.current) rShin.current.rotation.x = Math.max(0, s) * 0.9 * (amp.current > 0.05 ? 1 : 0);

    // arms by stance
    const lA = stance === "repelled" ? -1.1 : -s * 0.5;
    let rA = s * 0.5;
    let rF = -0.2 - amp.current * 0.3;
    if (stance === "probing") {
      rA = -1.0 + Math.sin(t * 6) * 0.12;
      rF = -0.5;
    } else if (stance === "breaching") {
      rA = -0.7 + Math.sin(t * 9) * 0.25;
      rF = -0.9;
    } else if (stance === "repelled") {
      rA = -1.1;
      rF = -0.4;
    }
    if (lArm.current) lArm.current.rotation.x = damp(lArm.current.rotation.x, lA, 8, dt);
    if (rArm.current) rArm.current.rotation.x = damp(rArm.current.rotation.x, rA, 8, dt);
    if (lFore.current) lFore.current.rotation.x = damp(lFore.current.rotation.x, stance === "repelled" ? -0.5 : -0.2 - amp.current * 0.3, 8, dt);
    if (rFore.current) rFore.current.rotation.x = damp(rFore.current.rotation.x, rF, 8, dt);

    // visor colour + pulse
    goal.set(STANCE_COLOR[stance]);
    visor.color.lerp(goal, 1 - Math.exp(-8 * dt));
    visor.emissive.copy(visor.color);
    visor.emissiveIntensity = 1.1 + Math.sin(t * (stance === "breaching" ? 12 : 3)) * 0.35;
  });

  return (
    <group ref={root} position={[x, FLOOR_Y + 0.885, targetZ]} scale={1.05}>
      <group ref={body}>
        {/* torso + chest plate + pelvis */}
        <mesh geometry={roundedBox(0.4, 0.5, 0.22, 0.06)} material={armor} position={[0, 0.3, 0]} />
        <mesh geometry={roundedBox(0.3, 0.26, 0.05, 0.03)} material={plate} position={[0, 0.36, -0.12]} />
        <mesh geometry={roundedBox(0.32, 0.14, 0.2, 0.04)} material={suit} position={[0, 0.02, 0]} />
        {/* neck + head + visor */}
        <mesh geometry={roundedBox(0.1, 0.08, 0.1, 0.02)} material={suit} position={[0, 0.58, 0]} />
        <group ref={head} position={[0, 0.76, 0]}>
          <mesh geometry={roundedBox(0.26, 0.27, 0.27, 0.075)} material={armor} />
          <mesh position={[0, 0.02, -0.138]} material={visor}>
            <boxGeometry args={[0.2, 0.06, 0.02]} />
          </mesh>
        </group>
        {/* arms (shoulder pivots at torso top) */}
        <Limb len={0.25} w={0.1} mat={suit} top={0} upperRef={lArm} lowerRef={lFore} x={-0.3} y={0.5} />
        <Limb len={0.25} w={0.1} mat={suit} top={0} upperRef={rArm} lowerRef={rFore} x={0.3} y={0.5} />
      </group>
      {/* legs (hip pivots) */}
      <Limb len={0.4} w={0.14} mat={suit} top={0} upperRef={lLeg} lowerRef={lShin} x={-0.11} y={-0.04} />
      <Limb len={0.4} w={0.14} mat={suit} top={0} upperRef={rLeg} lowerRef={rShin} x={0.11} y={-0.04} />
    </group>
  );
}
