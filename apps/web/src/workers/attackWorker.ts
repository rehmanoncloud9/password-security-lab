import {
  runBruteForceAttack,
  runDictionaryAttack,
  runPatternAttack,
  type AttackCharset,
  type AttackMode,
} from "@psa/core";

export interface WorkerRequest {
  readonly id: number;
  readonly mode: AttackMode;
  readonly target: string;
  readonly charset: AttackCharset;
  readonly maxAttempts: number;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { id, mode, target, charset, maxAttempts } = event.data;
  let lastPost = 0;
  const onProgress = (progress: { attempts: number; currentGuess: string }) => {
    const now = performance.now();
    if (now - lastPost >= 50) {
      lastPost = now;
      self.postMessage({ type: "progress", id, ...progress });
    }
  };

  try {
    const result =
      mode === "dictionary"
        ? runDictionaryAttack(target, { maxAttempts, onProgress })
        : mode === "pattern"
          ? runPatternAttack(target, { onProgress })
          : runBruteForceAttack(target, { charset, maxAttempts, onProgress });

    self.postMessage({ type: "done", id, result });
  } catch (err) {
    self.postMessage({
      type: "error",
      id,
      message: err instanceof Error ? err.message : "Simulation failed.",
    });
  }
};
