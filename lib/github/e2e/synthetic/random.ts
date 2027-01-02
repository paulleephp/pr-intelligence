// A fixed seed gives the same numbers every run, so `pnpm run e2e:generate` writes the same files.

const UINT32_RANGE = 2 ** 32
const STEP = 0x6d2b79f5

/** Numbers from 0 up to 1, the same for the same seed (the mulberry32 generator). */
export const seededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0
  return () => {
    state = (state + STEP) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE
  }
}

/** One item of the list, chosen by the generator. */
export const pick = <T>(random: () => number, items: readonly T[]): T =>
  items[Math.floor(random() * items.length)]
