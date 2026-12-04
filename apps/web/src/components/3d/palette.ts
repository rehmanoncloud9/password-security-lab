export const TONE_COLOR = { idle: "#8e8e99", red: "#ff4d5a", amber: "#ffb340", green: "#34c76a" } as const;
export type Tone = keyof typeof TONE_COLOR;
