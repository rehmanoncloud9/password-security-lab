import {
  Activity,
  BookOpen,
  Crosshair,
  Dices,
  FileText,
  FlaskConical,
  Gauge,
  KeyRound,
  LayoutDashboard,
  Network,
  Repeat2,
  ScanSearch,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { PageId } from "./types.js";

export interface NavigationItem {
  readonly id: PageId;
  readonly label: string;
  readonly group: "PERSONAL TOOLS" | "RESEARCH LAB" | "DOCUMENTATION";
  readonly icon: LucideIcon;
  readonly description: string;
}

export const NAVIGATION: readonly NavigationItem[] = [
  // Primary Personal Tools (100% Client-Side Browser Memory)
  {
    id: "analysis",
    label: "Password Intelligence",
    group: "PERSONAL TOOLS",
    icon: ScanSearch,
    description: "Analyze strength, entropy, patterns, and recommendations locally on-device",
  },
  {
    id: "generator",
    label: "Password Generator",
    group: "PERSONAL TOOLS",
    icon: Dices,
    description: "Generate cryptographically secure passwords and EFF passphrases",
  },
  {
    id: "policy",
    label: "Policy Evaluator",
    group: "PERSONAL TOOLS",
    icon: ShieldCheck,
    description: "Evaluate NIST SP 800-63B-4 and custom organizational password policies",
  },
  {
    id: "reuse",
    label: "Session Reuse Check",
    group: "PERSONAL TOOLS",
    icon: Repeat2,
    description: "In-memory similarity and duplicate checking for the current session",
  },
  {
    id: "hashing",
    label: "Hashing Laboratory",
    group: "PERSONAL TOOLS",
    icon: KeyRound,
    description: "Browser Web Crypto (SHA-256, PBKDF2) and Python Lab (bcrypt, Argon2id)",
  },

  // Separate Research Lab (Synthetic Data Only · Loopback Python API)
  {
    id: "attack",
    label: "Attack Simulator",
    group: "RESEARCH LAB",
    icon: Crosshair,
    description: "Bounded synthetic guessing demonstrations against fixed internal targets",
  },
  {
    id: "benchmarks",
    label: "Benchmarks",
    group: "RESEARCH LAB",
    icon: Gauge,
    description: "Measure local cryptographic latency, IQR, and hardware metadata",
  },
  {
    id: "reports",
    label: "Reports & Exports",
    group: "RESEARCH LAB",
    icon: FileText,
    description: "Secret-free JSON and CSV session reports and comparisons",
  },

  // Documentation, Privacy & Architecture
  {
    id: "overview",
    label: "Workbench Overview",
    group: "DOCUMENTATION",
    icon: LayoutDashboard,
    description: "Environment status, privacy boundary summary, and quick actions",
  },
  {
    id: "topology",
    label: "Architecture & Privacy",
    group: "DOCUMENTATION",
    icon: Network,
    description: "Dual-domain trust boundaries and data-flow guarantees",
  },
  {
    id: "learning",
    label: "Engineering Guides",
    group: "DOCUMENTATION",
    icon: BookOpen,
    description: "NIST SP 800-63B-4, OWASP 2026 KDF guidance, and limitations",
  },
];

export const TOP_NAVIGATION: readonly { readonly label: string; readonly page: PageId }[] = [
  { label: "Intelligence", page: "analysis" },
  { label: "Generator", page: "generator" },
  { label: "Hashing Lab", page: "hashing" },
  { label: "Attack Sim", page: "attack" },
  { label: "Benchmarks", page: "benchmarks" },
  { label: "Reports", page: "reports" },
];

export const OPERATION_ICON = Activity;
export const STORAGE_ICON = FlaskConical;
