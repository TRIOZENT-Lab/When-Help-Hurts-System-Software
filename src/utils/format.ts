export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const ADJ = ["Curious", "Quiet", "Steady", "Bright", "Patient", "Careful", "Nimble", "Lucid", "Keen", "Calm"];
const NOUN = ["Compiler", "Falcon", "Parser", "Otter", "Kernel", "Lynx", "Vector", "Heron", "Cipher", "Maple"];

export function makePseudonym(seed: number): string {
  const a = ADJ[seed % ADJ.length];
  const n = NOUN[Math.floor(seed / 7) % NOUN.length];
  return `${a}-${n}-${String(1000 + (seed * 37) % 9000)}`;
}

/** Small deterministic PRNG so demo data is stable between renders. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
