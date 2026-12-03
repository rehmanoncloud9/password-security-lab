---
name: "Password Security Workbench"
description: "An Apple-inspired, dark-neutral 3D glassmorphic design system for precision developer security tools."
---

## Overview

Password Security Workbench is a precision, local-first security utility engineered for developers, security engineers, and privacy-conscious professionals. Its visual language pairs Apple-inspired spatial restraint with subtle 3D glassmorphism: frosted translucent panels, delicate top-edge specular reflections, soft ambient depth, and a calibrated dark-neutral palette. Every surface, typographic scale, and micro-interaction is designed to surface complex cryptographic metrics—entropy, crack-time estimates, policy compliance, and structural weaknesses—with calm authority and zero visual noise.

## Colors

The palette anchors on deep obsidian-slate neutrals (`#10131B` surface, `#1C2027` container) rather than pure black, preventing text halation while letting translucent glass layers breathe. A crisp cobalt-blue primary (`#AAC7FF` / `#3E90FF`) marks interactive focus and primary actions, while semantic status tokens (`success`, `warning`, `error`) are strictly reserved for password strength tiers, policy pass/fail states, and cryptographic alerts.

```yaml
colors:
  success: "#30D158"
  on-success: "#003914"
  success-container: "#0B3B1E"
  on-success-container: "#8CF2A6"
  warning: "#FFD60A"
  on-warning: "#3B2E00"
  warning-container: "#423300"
  on-warning-container: "#FFE885"
  light:
    primary: "#005AB3"
    on-primary: "#FFFFFF"
    primary-container: "#0073E0"
    on-primary-container: "#FEFCFF"
    secondary: "#405F91"
    on-secondary: "#FFFFFF"
    secondary-container: "#A6C4FD"
    on-secondary-container: "#315182"
    tertiary: "#9A4100"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#C25300"
    on-tertiary-container: "#FFFBFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F9F9FF"
    on-background: "#181C23"
    surface: "#F9F9FF"
    surface-dim: "#D7DAE4"
    surface-bright: "#F9F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F3FE"
    surface-container: "#EBEDF8"
    surface-container-high: "#E5E8F2"
    surface-container-highest: "#E0E2ED"
    on-surface: "#181C23"
    surface-variant: "#DDE2F3"
    on-surface-variant: "#414754"
    outline: "#717786"
    outline-variant: "#C0C6D6"
    inverse-surface: "#2D3038"
    inverse-on-surface: "#EEF0FB"
    inverse-primary: "#AAC7FF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#AAC7FF"
    on-primary: "#003064"
    primary-container: "#3E90FF"
    on-primary-container: "#001E43"
    secondary: "#AAC7FF"
    on-secondary: "#083060"
    secondary-container: "#264778"
    on-secondary-container: "#98B6EE"
    tertiary: "#FFB691"
    on-tertiary: "#552000"
    tertiary-container: "#EB6A12"
    on-tertiary-container: "#391300"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#10131B"
    on-background: "#E0E2ED"
    surface: "#10131B"
    surface-dim: "#10131B"
    surface-bright: "#363941"
    surface-container-lowest: "#0B0E15"
    surface-container-low: "#181C23"
    surface-container: "#1C2027"
    surface-container-high: "#262A32"
    surface-container-highest: "#31353D"
    on-surface: "#E0E2ED"
    surface-variant: "#414754"
    on-surface-variant: "#C0C6D6"
    outline: "#8B91A0"
    outline-variant: "#414754"
    inverse-surface: "#E0E2ED"
    inverse-on-surface: "#2D3038"
    inverse-primary: "#005DB8"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A three-role typographic hierarchy balances clarity and technical precision: **Mona Sans** for crisp architectural headings, **Commissioner** for high-legibility UI controls and analytical prose, and **Fragment Mono** for password strings, entropy bit counts, and character-set telemetry. Numeric metrics always render with `tabular-nums` so live updates never cause layout jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Mona Sans"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Mona Sans"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-lg:
    fontFamily: "Mona Sans"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Mona Sans"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Mona Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "Fragment Mono"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Fragment Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Fragment Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The workbench uses a **12-column fluid grid** on desktop (`max-w-[1360px]`, `24px` gutters) with a compact top glass navigation bar and a two-column asymmetric analytical workspace (primary Password Intelligence & Diagnostics on the left 7–8 columns; Secure Password Generator & Policy Matrix on the right 4–5 columns). On tablet (`md:` 768px) it adapts to an 8-column grid; on mobile (`390px`), panels stack into a single vertical column with `16px` page margins. All spacing derives from a strict `4px` base step.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through **restrained 3D glassmorphism** and **tonal surface layering** rather than heavy drop shadows or neon glows:

- **Base Canvas:** Deep matte obsidian (`dark-surface` `#10131B`) with an ultra-subtle, static ambient radial light behind the primary workbench so translucent layers have gentle depth to refract.
- **Glass Panels (Level 1):** Frosted translucent containers (`bg-dark-surface-container/75 backdrop-blur-xl`) bordered by a hairline `1px` edge (`border-dark-outline-variant/50`) and a delicate top-edge specular reflection (`shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]`) paired with a soft ambient shadow (`shadow-[0_16px_40px_-16px_rgba(0,0,0,0.65)]`).
- **Elevated Glass Controls & Modals (Level 2):** Higher-opacity frosted surfaces (`bg-dark-surface-container-high/85 backdrop-blur-xl`) for active inputs, segmented controls, and generator drawers, with a crisp `1px` top-edge catchlight.
- **No decorative glow:** Avoid colored neon blurs, multi-stop gradients, or animated background blobs.

## Shapes

Corner radii follow concentric nesting: outer glass panels use `16px` (`lg`) or `20px` (`xl`), inner nested cards and inputs step down to `12px` (`md`) or `10px` (`DEFAULT`), and status pills, toggles, and segmented buttons use `full` (`9999px`) or `6px` (`sm`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, tactile, and deterministic—matching the feel of precision macOS security utilities. State changes land in `120ms`, panel transitions decelerate smoothly over `240ms`, and entropy/strength meters animate width/color over `300ms`. All animations respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  meter-fill:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, analytical, and transparent. Explain cryptographic weaknesses plainly (e.g., *"Contains a common dictionary root ('cloud') with predictable year suffix"*) without alarmism or marketing fluff.
- **Capitalisation:** Sentence case across all headings, labels, policy checks, and buttons.
- **Action Labels:** Verb-first, outcome-specific (*"Generate passphrase"*, *"Copy to clipboard"*, *"Apply recommendation"*).
- **Numbers & Units:** Always use `tabular-nums` for entropy (`78.4 bits`), crack-time estimates (`14 centuries`), and character counts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Toggle** → `@components/toggle.html` — `toggle-standard`, `toggle-label`, `toggle-description`
