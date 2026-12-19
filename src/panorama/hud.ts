// Roguelike HUD controller (compiles to content/panorama/scripts/custom_game/hud.js)

$.Msg("Roguelike HUD loaded");

// DotaDefaultUIElement_t numeric values (kept literal so the script needs no enum globals).
// The native hero panel (portrait / abilities / hp-mana), minimap and inventory
// stay visible on purpose: they give the player the character UI, minimap and
// the equipment slots. The native Dota shop (F4) / quickbuy / native gold are
// visible too — the shop is the vanilla Dota shop with Dota's own prices.
const NATIVE_UI_ELEMENTS_TO_HIDE = [
    0,  // TOP_TIMEOFDAY
    1,  // TOP_HEROES
    2,  // FLYOUT_SCOREBOARD
    // 3 ACTION_PANEL        -> visible (hero portrait, abilities, HP/MP)
    // 4 ACTION_MINIMAP      -> visible (minimap)
    // 5 INVENTORY_PANEL     -> visible (equipment panel)
    // 6 INVENTORY_SHOP      -> visible (native shop button / opens the shop)
    // 7 INVENTORY_ITEMS     -> visible (6 item slots)
    // 8 INVENTORY_QUICKBUY  -> visible (native shop quickbuy list)
    9,  // INVENTORY_COURIER
    10, // INVENTORY_PROTECT
    // 11 INVENTORY_GOLD     -> visible (native gold, real currency)
    // 12 SHOP_SUGGESTEDITEMS -> visible (native shop)
    // 13 SHOP_COMMONITEMS   -> visible (native shop)
    18, // TOP_MENU_BUTTONS
    19, // TOP_BAR_BACKGROUND
    20, // TOP_BAR_RADIANT_TEAM
    21, // TOP_BAR_DIRE_TEAM
    22, // TOP_BAR_SCORE
    23, // ENDGAME
    25, // QUICK_STATS
    27, // KILLCAM
    28, // FIGHT_RECAP
    29, // TOP_BAR
    // 31 AGHANIMS_STATUS -> visible (Aghanim's Scepter / Shard status UI)
];

try {
    for (const id of NATIVE_UI_ELEMENTS_TO_HIDE) {
        GameUI.SetDefaultUIEnabled(id, false);
    }
    // Earlier builds hid 31 (AGHANIMS_STATUS). A default-UI element that was
    // disabled once does NOT come back just because we stop disabling it, so
    // explicitly turn the Scepter / Shard status UI back on.
    GameUI.SetDefaultUIEnabled(31, true);
} catch (e) {
    $.Warning("Failed to hide native HUD: " + e);
}

// The server moves the hero to the centre of the map at run start; a server-side
// CenterCameraOnUnit does not move the local client camera, so lock it here.
let lastCameraHero = -1;
function LockCameraOnHero(): void {
    const playerId = Players.GetLocalPlayer();
    const heroIndex = Players.GetPlayerHeroEntityIndex(playerId);
    if (heroIndex !== undefined && heroIndex !== null && heroIndex >= 0) {
        // Re-target when the hero entity changes (OnRestart replaces the hero).
        if (heroIndex !== lastCameraHero) {
            lastCameraHero = heroIndex;
            GameUI.SetCameraTarget(heroIndex);
        }
    }
    $.Schedule(0.5, LockCameraOnHero);
}

LockCameraOnHero();

function toArray<T>(obj: Record<number, T> | undefined): T[] {
    const result: T[] = [];
    if (!obj) return result;
    let key = 1;
    while (obj[key] !== undefined) {
        result.push(obj[key]);
        key++;
    }
    return result;
}

function pad2(n: number): string {
    const s = Math.floor(n).toString();
    return s.length >= 2 ? s : "0" + s;
}

function formatTime(seconds: number): string {
    const t = Math.max(0, Math.floor(seconds));
    const mm = Math.floor(t / 60);
    const ss = t % 60;
    return pad2(mm) + ":" + pad2(ss);
}

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

let bannerGen = 0;

function ShowBanner(text: string, red: boolean): void {
    const banner = $("#BannerLabel") as LabelPanel;
    banner.text = text;
    banner.SetHasClass("Red", red);
    banner.SetHasClass("Show", true);
    const gen = ++bannerGen;
    $.Schedule(2.4, () => {
        if (gen === bannerGen) {
            banner.SetHasClass("Show", false);
        }
    });
}

// ---------------------------------------------------------------------------
// HUD state (net table)
// ---------------------------------------------------------------------------

let lastWave = 0;
let lastBoss = 0;
let lastLives = 0;
let buildSig = "";

function OnState(state: RogueHudState): void {
    if (!state) return;

    ($("#WaveLabel") as LabelPanel).text = "" + state.wave;
    ($("#KillsLabel") as LabelPanel).text = "" + state.kills;
    ($("#TimeLabel") as LabelPanel).text = formatTime(state.time ?? 0);
    ($("#LivesLabel") as LabelPanel).text = "" + (state.lives ?? 3);
    const potStr = $("#PotionStrLabel") as LabelPanel;
    if (potStr) potStr.text = "力量药水  " + (state.potionStr ?? 200) + " 金";
    const potAgi = $("#PotionAgiLabel") as LabelPanel;
    if (potAgi) potAgi.text = "敏捷药水  " + (state.potionAgi ?? 200) + " 金";
    const potInt = $("#PotionIntLabel") as LabelPanel;
    if (potInt) potInt.text = "智力药水  " + (state.potionInt ?? 200) + " 金";

    // Chosen upgrades list (left side) — icon + name + level.
    const buildList = $("#BuildList") as Panel;
    if (buildList) {
        const ups = toArray(
            state.upgrades as unknown as Record<number, {
                id: string;
                name: string;
                level: number;
                desc?: string;
                effect?: string;
                icon?: string;
                rarity?: number;
            }>,
        );
        // The state is published every second — only rebuild the rows when the
        // upgrade levels actually change (otherwise hover/tooltip flickers).
        let bsig = "";
        for (const up of ups) bsig += up.id + ":" + up.level + ";";
        if (bsig !== buildSig) {
            buildSig = bsig;
            buildList.RemoveAndDeleteChildren();
            for (const up of ups) {
                const row = $.CreatePanel("Panel", buildList, "") as Panel;
                row.AddClass("BuildRow");
                row.AddClass("Rarity" + (up.rarity ?? 0));
                if (up.icon) {
                    const img = $.CreatePanel("Image", row, "") as ImagePanel;
                    img.AddClass("BuildIcon");
                    img.SetImage(up.icon);
                }
                const nameLabel = $.CreatePanel("Label", row, "") as LabelPanel;
                nameLabel.AddClass("BuildItem");
                nameLabel.text = up.name;
                const lvLabel = $.CreatePanel("Label", row, "") as LabelPanel;
                lvLabel.AddClass("BuildLv");
                lvLabel.text = "Lv" + up.level;
                const effLabel = $.CreatePanel("Label", row, "") as LabelPanel;
                effLabel.AddClass("BuildEffect");
                effLabel.text = up.effect ?? "";
                const tip = up.name + "  Lv" + up.level + "\n" + (up.desc ?? "");
                row.SetPanelEvent("onmouseover", () => {
                    $.DispatchEvent("DOTAShowTextTooltip", row, tip);
                });
                row.SetPanelEvent("onmouseout", () => {
                    $.DispatchEvent("DOTAHideTextTooltip");
                });
            }
        }
        const buildPanel = $("#BuildPanel") as Panel;
        if (buildPanel) buildPanel.SetHasClass("Hidden", ups.length === 0);
    }

    // Wave / hero-boss announcements
    const bossLabel = state.bossName ? state.bossName : "BOSS";
    if (lastWave > 0 && state.wave > lastWave) {
        if (state.boss === 1) {
            ShowBanner("第 " + state.wave + " 波 · " + bossLabel + " 来袭！", true);
        } else {
            ShowBanner("第 " + state.wave + " 波", false);
        }
    } else if (lastBoss === 0 && state.boss === 1) {
        ShowBanner(bossLabel + " 来袭！", true);
    }
    if (lastLives > 0 && state.lives < lastLives) {
        ShowBanner("倒下了！还剩 " + state.lives + " 条命", true);
    }
    lastWave = state.wave;
    lastBoss = state.boss;
    lastLives = state.lives ?? 3;

    // Game over overlay
    const overlay = $("#GameOverOverlay") as Panel;
    if (state.gameOver === 1) {
        overlay.RemoveClass("Hidden");
        ($("#GoStatsLabel") as LabelPanel).text =
            "存活 " + formatTime(state.time ?? 0) +
            "  ·  波次 " + state.wave +
            "  ·  击杀 " + state.kills +
            "  ·  英雄等级 " + (state.heroLevel ?? 1);
    } else {
        overlay.AddClass("Hidden");
        // A fresh run: make sure any stale overlay is gone.
        if (state.wave === 1 && state.kills === 0) {
            HideOffer();
        }
    }
}

// ---------------------------------------------------------------------------
// Level-up offer
// ---------------------------------------------------------------------------

const RARITY_NAMES = ["普通", "稀有", "史诗"];

let offerSig = "";
let offerVisible = false;

function ShowOffer(data: NetworkedData<RogueOfferEvent>): void {
    const overlay = $("#OfferOverlay") as Panel;
    const cards = $("#OfferCards") as Panel;

    const options = toArray(data.options as unknown as Record<number, NetworkedData<RogueOfferOption>>);
    const n = data.count || options.length;

    // The server re-sends the same offer every 2s until it is picked. Don't
    // rebuild identical cards — rebuilding made the hover effect flicker.
    let sig = n + "|";
    for (let i = 0; i < n; i++) {
        const o = options[i] as unknown as { id: string; level: number; evolves?: number };
        sig += (o ? o.id + ":" + o.level + ":" + (o.evolves ? 1 : 0) : "?") + ";";
    }
    if (offerVisible && sig === offerSig) return;
    offerSig = sig;
    offerVisible = true;

    cards.RemoveAndDeleteChildren();

    for (let i = 0; i < n; i++) {
        const opt = options[i] as unknown as {
            id: string;
            name: string;
            desc: string;
            level: number;
            maxLevel: number;
            rarity: number;
            evolves: number;
            icon?: string;
        };
        if (!opt) continue;

        const card = $.CreatePanel("Panel", cards, "OfferCard" + i) as Panel;
        card.AddClass("OfferCard");
        card.AddClass("Rarity" + opt.rarity);
        card.SetHasClass("Evolved", !!opt.evolves);

        if (opt.icon) {
            const icon = $.CreatePanel("Image", card, "") as ImagePanel;
            icon.AddClass("CardIcon");
            icon.SetImage(opt.icon);
        }

        const body = $.CreatePanel("Panel", card, "") as Panel;
        body.AddClass("CardBody");

        const rarity = $.CreatePanel("Label", body, "") as LabelPanel;
        rarity.AddClass("CardRarity");
        rarity.text = RARITY_NAMES[opt.rarity] || "普通";

        const name = $.CreatePanel("Label", body, "") as LabelPanel;
        name.AddClass("CardName");
        name.text = opt.name;

        const level = $.CreatePanel("Label", body, "") as LabelPanel;
        level.AddClass("CardLevel");
        level.text = "Lv." + opt.level + " → " + (opt.level + 1) + " / " + opt.maxLevel;

        const desc = $.CreatePanel("Label", body, "") as LabelPanel;
        desc.AddClass("CardDesc");
        desc.text = opt.desc;

        if (opt.evolves) {
            const evo = $.CreatePanel("Label", body, "") as LabelPanel;
            evo.AddClass("CardEvolve");
            evo.text = "✦ 满级进化 ✦";
        }

        const id = opt.id;
        card.SetPanelEvent("onactivate", () => PickUpgrade(id));
    }

    overlay.RemoveClass("Hidden");
}

function HideOffer(): void {
    offerVisible = false;
    offerSig = "";
    const overlay = $("#OfferOverlay") as Panel;
    if (overlay) overlay.AddClass("Hidden");
    const cards = $("#OfferCards") as Panel;
    if (cards) cards.RemoveAndDeleteChildren();
}
function PickUpgrade(id: string): void {
    HideOffer();
    GameEvents.SendCustomGameEventToServer("rogue_pick", { id });
}

function OnRestartClicked(): void {
    GameEvents.SendCustomGameEventToServer("rogue_restart", {});
}

function OnPotionClicked(stat: string): void {
    GameEvents.SendCustomGameEventToServer("rogue_buy_potion", { stat: stat });
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

CustomNetTables.SubscribeNetTableListener("rogue_hud", (_table, key, value) => {
    if (key === "state" && value) {
        OnState(value as RogueHudState);
    }
});

const initialState = CustomNetTables.GetTableValue("rogue_hud", "state");
if (initialState) {
    OnState(initialState as RogueHudState);
}

GameEvents.Subscribe("rogue_offer", data => {
    ShowOffer(data);
});

GameEvents.Subscribe("rogue_offer_clear", () => {
    HideOffer();
});
