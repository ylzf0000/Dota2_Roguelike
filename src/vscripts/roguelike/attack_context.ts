/**
 * Attack context for custom-game attack triggers.
 *
 * Vocabulary (also in docs/rules.md):
 *   - 普通攻击: the hero's own full basic-attack cycle (also the primary attack).
 *   - 攻击命中: any attack that lands, including extra attacks created by
 *     upgrades (e.g. the split-arrow arrows).
 *   - 触发类: extra damage applied by an upgrade (splash / chain / burn / ...).
 *
 * `modifier_rogue_u_split` wraps its `PerformAttack` calls in `runSplitArrow`.
 * Because Dota fires OnAttackLanded synchronously for those calls:
 *   - the split modifier itself sees `isSplitArrow()` and does NOT split again;
 *   - "普通攻击 only" triggers (e.g. 连击专注) skip split arrows;
 *   - damage-proportional on-hit effects read `attackDamageFor(event.damage)`
 *     so lifesteal/splash use the real 55% arrow damage, not the tiny damage
 *     of the synthetic fake attack.
 *
 * Pure module (no Dota globals) -> unit-tested.
 */
let splitDepth = 0;
let splitDamage = 0;

export function runSplitArrow<T>(damage: number, fn: () => T): T {
    const prevDamage = splitDamage;
    splitDepth += 1;
    splitDamage = damage;
    try {
        return fn();
    } finally {
        splitDepth -= 1;
        splitDamage = prevDamage;
    }
}

export function isSplitArrow(): boolean {
    return splitDepth > 0;
}

/** Effective damage of the attack that produced this OnAttackLanded event. */
export function attackDamageFor(eventDamage: number): number {
    return splitDepth > 0 ? splitDamage : eventDamage;
}
