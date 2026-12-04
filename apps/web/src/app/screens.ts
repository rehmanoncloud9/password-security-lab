export interface Screen { id: string; title: string; mode: "3D" | "2D"; phase: number; blurb: string }
export const SCREENS: readonly Screen[] = [
  { id: "analyzer", title: "Analyzer", mode: "3D", phase: 2, blurb: "Scan a password and see why it is weak or strong." },
  { id: "inspection", title: "Inspection", mode: "2D", phase: 4, blurb: "Open each weakness, see the attacker's advantage, apply a fix." },
  { id: "attacks", title: "Attacks", mode: "3D", phase: 5, blurb: "Bounded dictionary and brute force demos against toy targets." },
  { id: "storage", title: "Storage lab", mode: "3D", phase: 6, blurb: "Plain text, Base64, AES-GCM, SHA-256, salted SHA-256, PBKDF2." },
  { id: "risk", title: "Risk", mode: "2D", phase: 7, blurb: "Likelihood x Impact on a 5x5 matrix." },
  { id: "improve", title: "Improve", mode: "2D", phase: 8, blurb: "Generate a stronger password or passphrase." },
];
