/**
 * Gerador pseudoaleatório determinístico (mulberry32).
 * O MESMO seed produz SEMPRE a mesma sequência — base da "aleatoriedade controlada"
 * e da revalidação das partidas no servidor (o servidor reexecuta o motor com o seed dele).
 */
export interface Rng {
  /** número em [0, 1) */
  next(): number;
  /** inteiro em [min, max] (inclusivo) */
  int(min: number, max: number): number;
  /** escolhe um item */
  pick<T>(items: readonly T[]): T;
  /** escolhe um item por peso (pesos >= 0) */
  weighted<T>(items: readonly T[], weight: (item: T) => number): T;
  /** estado interno (para salvar/continuar a sequência) */
  state(): number;
}

export function createRng(seed: number): Rng {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const rng: Rng = {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    pick: (items) => {
      if (items.length === 0) throw new Error('rng.pick: lista vazia');
      return items[Math.floor(next() * items.length)]!;
    },
    weighted: (items, weight) => {
      if (items.length === 0) throw new Error('rng.weighted: lista vazia');
      const total = items.reduce((acc, it) => acc + Math.max(0, weight(it)), 0);
      if (total <= 0) return items[Math.floor(next() * items.length)]!;
      let r = next() * total;
      for (const it of items) {
        r -= Math.max(0, weight(it));
        if (r < 0) return it;
      }
      return items[items.length - 1]!;
    },
    state: () => s,
  };
  return rng;
}

/** Hash de string → inteiro de 32 bits (FNV-1a). Determinístico e sem dependências. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Hash hexadecimal de 64 bits (dois FNV com sementes diferentes) — usado no encadeamento do ledger local. */
export function hashHex(input: string): string {
  const a = hashString(input);
  const b = hashString(`${input.length}:${input}:x`);
  return a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
