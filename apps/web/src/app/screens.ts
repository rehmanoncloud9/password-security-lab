export interface Screen {
  readonly id: string;
  readonly title: string;
  readonly blurb: string;
}

export const SCREENS: readonly Screen[] = [
  { id: "analyzer", title: "Analyzer", blurb: "Scan a password locally and see why it is weak or strong." },
  { id: "inspection", title: "Inspection", blurb: "Inspect each weakness, view the attacker advantage, and apply a fix." },
  { id: "attacks", title: "Attacks", blurb: "Run bounded dictionary, brute-force, and pattern simulations." },
  { id: "storage", title: "Storage Lab", blurb: "Explore database leaks across Plaintext, Base64, AES-GCM, SHA-256, Salt, and PBKDF2." },
  { id: "risk", title: "Risk", blurb: "Evaluate Risk = Likelihood x Impact on a 5x5 matrix." },
  { id: "improve", title: "Improve", blurb: "Generate a strong CSPRNG password or EFF passphrase." },
  { id: "algorithms", title: "Algorithms", blurb: "Course concepts, custom logic, formulas, and complexity mapping." },
];
