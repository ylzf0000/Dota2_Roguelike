/**
 * Tiny deterministic RNG (Lehmer / Park-Miller).
 *
 * Pure TypeScript: no Dota globals, so tests can drive it.  The run seed is
 * printed at the start of each run: `[roguelike] run seed=...`.
 */
export class Rng {
    private state: number;

    constructor(seed: number) {
        let s = Math.floor(Math.abs(seed)) % 2147483646;
        if (!(s > 0)) s = 1;
        this.state = s;
        // Park-Miller with tiny seeds returns tiny first values (e.g. seed=1 ->
        // 4.5e-5), which makes the first roll of a session nearly always pick
        // the first candidate. Warm up a few steps so small seeds mix well.
        for (let i = 0; i < 8; i++) this.next();
    }

    /** Uniform [0, 1). */
    public next(): number {
        this.state = (this.state * 48271) % 2147483647;
        return (this.state - 1) / 2147483646;
    }

    /** Uniform integer in [min, max] (both inclusive). */
    public int(min: number, max: number): number {
        if (max <= min) return min;
        return min + Math.floor(this.next() * (max - min + 1));
    }
}
