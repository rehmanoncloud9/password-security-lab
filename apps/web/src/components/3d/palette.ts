export const TONE_COLOR = {
  idle: "#7f8798",
  red: "#e5484d",
  amber: "#f5a623",
  green: "#30c46b",
  blue: "#4d94ff",
} as const;

export type Tone = keyof typeof TONE_COLOR;
