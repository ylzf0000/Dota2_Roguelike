/**
 * Run contracts ("本局契约"): one pure-positive rule-changing choice per run,
 * offered after the opening style.  These are NOT stat sticks — they change
 * how the run plays (sustain / wave recovery / economy + refresh), giving
 * each run a different rhythm without any downside.
 */
export interface RunContractDef {
    id: string;
    name: string;
    desc: string;
    icon: string;
    tags: string[];
}

export const RUN_CONTRACTS: RunContractDef[] = [
    {
        id: "contract_blood",
        name: "嗜血契约",
        desc: "规则改变：每次击杀回复 2% 最大生命；击杀英雄精英 / BOSS 额外回复 15% 最大生命。",
        icon: "s2r://panorama/images/spellicons/leoric_lifesteal_aura_png.vtex",
        tags: ["契约", "续航"],
    },
    {
        id: "contract_bulwark",
        name: "铁壁契约",
        desc: "规则改变：最大生命 +15%；每清完一波额外回复 12% 最大生命。",
        icon: "s2r://panorama/images/spellicons/shredder_reactive_armor_png.vtex",
        tags: ["契约", "生存"],
    },
    {
        id: "contract_greed",
        name: "黄金契约",
        desc: "规则改变：每次击杀额外获得 4 金币；装备库刷新费用减半（120 → 60）。",
        icon: "s2r://panorama/images/items/hand_of_midas_png.vtex",
        tags: ["契约", "经济"],
    },
];

export function findContract(id: string): RunContractDef | undefined {
    for (const c of RUN_CONTRACTS) {
        if (c.id === id) return c;
    }
    return undefined;
}