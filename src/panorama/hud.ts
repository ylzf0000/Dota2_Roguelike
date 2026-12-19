// Roguelike HUD controller (compiles to content/panorama/scripts/custom_game/hud.js)

$.Msg("Roguelike HUD loaded");

// DotaDefaultUIElement_t numeric values (kept literal so the script needs no enum globals).
// The native hero panel (portrait / abilities / hp-mana), minimap and inventory
// stay visible on purpose: they give the player the character UI, minimap and
// the bought equipment slots. Only the non-roguelike native chrome is hidden.
const NATIVE_UI_ELEMENTS_TO_HIDE = [
    0,  // TOP_TIMEOFDAY
    1,  // TOP_HEROES
    2,  // FLYOUT_SCOREBOARD
    // 3 ACTION_PANEL        -> visible (hero portrait, abilities, HP/MP)
    // 4 ACTION_MINIMAP      -> visible (minimap)
    // 5 INVENTORY_PANEL     -> visible (equipment panel)
    6,  // INVENTORY_SHOP (we use our own shop overlay)
    // 7 INVENTORY_ITEMS     -> visible (6 item slots)
    8,  // INVENTORY_QUICKBUY
    9,  // INVENTORY_COURIER
    10, // INVENTORY_PROTECT
    11, // INVENTORY_GOLD (our own gold is in the custom top bar)
    12, // SHOP_SUGGESTEDITEMS
    13, // SHOP_COMMONITEMS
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
    31, // AGHANIMS_STATUS
];

try {
    for (const id of NATIVE_UI_ELEMENTS_TO_HIDE) {
        GameUI.SetDefaultUIEnabled(id, false);
    }
} catch (e) {
    $.Warning("Failed to hide native HUD: " + e);
}

// The server moves the hero to the centre of the map at run start; a server-side
// CenterCameraOnUnit does not move the local client camera, so lock it here.
function LockCameraOnHero(): void {
    const playerId = Players.GetLocalPlayer();
    const heroIndex = Players.GetPlayerHeroEntityIndex(playerId);
    if (heroIndex !== undefined && heroIndex !== null && heroIndex >= 0) {
        GameUI.SetCameraTarget(heroIndex);
        return;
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

function OnState(state: RogueHudState): void {
    if (!state) return;

    ($("#WaveLabel") as LabelPanel).text = "" + state.wave;
    ($("#KillsLabel") as LabelPanel).text = "" + state.kills;
    ($("#LevelLabel") as LabelPanel).text = "" + state.level;
    ($("#TimeLabel") as LabelPanel).text = formatTime(state.time ?? 0);

    const gold = state.gold ?? 0;
    ($("#GoldLabel") as LabelPanel).text = "" + gold;
    if (gold !== shopGold) {
        shopGold = gold;
        if (shopOpen) RenderShop();
    }

    const need = Math.max(1, state.xpNeed ?? 1);
    const pct = Math.max(0, Math.min(100, ((state.xp ?? 0) / need) * 100));
    const fill = $("#XpFill") as Panel;
    fill.style.width = pct + "%";
    ($("#XpLabel") as LabelPanel).text = (state.xp ?? 0) + " / " + need;

    // Wave / boss announcements
    if (lastWave > 0 && state.wave > lastWave) {
        if (state.boss === 1) {
            ShowBanner("第 " + state.wave + " 波 · BOSS 来袭！", true);
        } else {
            ShowBanner("第 " + state.wave + " 波", false);
        }
    } else if (lastBoss === 0 && state.boss === 1) {
        ShowBanner("BOSS 来袭！", true);
    }
    lastWave = state.wave;
    lastBoss = state.boss;

    // Game over overlay
    const overlay = $("#GameOverOverlay") as Panel;
    if (state.gameOver === 1) {
        overlay.RemoveClass("Hidden");
        ($("#GoStatsLabel") as LabelPanel).text =
            "存活 " + formatTime(state.time ?? 0) +
            "  ·  波次 " + state.wave +
            "  ·  击杀 " + state.kills +
            "  ·  等级 " + state.level;
    } else {
        overlay.AddClass("Hidden");
        // A fresh run: make sure any stale overlay is gone.
        if (state.wave === 1 && state.kills === 0 && state.level === 1) {
            HideOffer();
        }
    }
}

// ---------------------------------------------------------------------------
// Level-up offer
// ---------------------------------------------------------------------------

const RARITY_NAMES = ["普通", "稀有", "史诗"];

function ShowOffer(data: NetworkedData<RogueOfferEvent>): void {
    const overlay = $("#OfferOverlay") as Panel;
    const cards = $("#OfferCards") as Panel;
    cards.RemoveAndDeleteChildren();

    const options = toArray(data.options as unknown as Record<number, NetworkedData<RogueOfferOption>>);
    const n = data.count || options.length;

    for (let i = 0; i < n; i++) {
        const opt = options[i] as unknown as {
            id: string;
            name: string;
            desc: string;
            level: number;
            maxLevel: number;
            rarity: number;
            evolves: number;
        };
        if (!opt) continue;

        const card = $.CreatePanel("Panel", cards, "OfferCard" + i) as Panel;
        card.AddClass("OfferCard");
        card.AddClass("Rarity" + opt.rarity);
        card.SetHasClass("Evolved", !!opt.evolves);

        const rarity = $.CreatePanel("Label", card, "") as LabelPanel;
        rarity.AddClass("CardRarity");
        rarity.text = RARITY_NAMES[opt.rarity] || "普通";

        const name = $.CreatePanel("Label", card, "") as LabelPanel;
        name.AddClass("CardName");
        name.text = opt.name;

        const level = $.CreatePanel("Label", card, "") as LabelPanel;
        level.AddClass("CardLevel");
        level.text = "Lv." + opt.level + " → " + (opt.level + 1) + " / " + opt.maxLevel;

        const desc = $.CreatePanel("Label", card, "") as LabelPanel;
        desc.AddClass("CardDesc");
        desc.text = opt.desc;

        if (opt.evolves) {
            const evo = $.CreatePanel("Label", card, "") as LabelPanel;
            evo.AddClass("CardEvolve");
            evo.text = "✦ 满级进化 ✦";
        }

        const id = opt.id;
        card.SetPanelEvent("onactivate", () => PickUpgrade(id));
    }

    overlay.RemoveClass("Hidden");
}

function HideOffer(): void {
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

// ---------------------------------------------------------------------------
// Shop
// ---------------------------------------------------------------------------

let shopOpen = false;
let shopGold = 0;
let shopItems: RogueShopItem[] = [];

function ToggleShop(): void {
    GameEvents.SendCustomGameEventToServer("rogue_shop_toggle", {});
}

function OnShopClicked(): void {
    ToggleShop();
}

function OnShopCloseClicked(): void {
    ToggleShop();
}

function BuyShopItem(id: string): void {
    if (!shopOpen) return;
    GameEvents.SendCustomGameEventToServer("rogue_buy", { id });
}

function RenderShop(): void {
    const container = $("#ShopItems") as Panel;
    if (!container) return;
    container.RemoveAndDeleteChildren();

    for (const item of shopItems) {
        const owned = item.owned === 1;
        const card = $.CreatePanel("Panel", container, "ShopCard_" + item.id) as Panel;
        card.AddClass("ShopCard");
        card.SetHasClass("Owned", owned);
        card.SetHasClass("CantAfford", !owned && shopGold < item.price);

        const top = $.CreatePanel("Panel", card, "") as Panel;
        top.AddClass("ShopCardTop");

        const icon = $.CreatePanel("Image", top, "") as ImagePanel;
        icon.AddClass("ShopItemIcon");
        icon.SetImage("file://{images}/items/" + item.icon + ".png");

        const head = $.CreatePanel("Panel", top, "") as Panel;
        head.AddClass("ShopCardHead");

        const name = $.CreatePanel("Label", head, "") as LabelPanel;
        name.AddClass("ShopItemName");
        name.text = item.name;

        const price = $.CreatePanel("Label", head, "") as LabelPanel;
        price.AddClass("ShopItemPrice");
        price.text = owned ? "已购买" : item.price + " 金";

        const desc = $.CreatePanel("Label", card, "") as LabelPanel;
        desc.AddClass("ShopItemDesc");
        desc.text = item.desc;

        const id = item.id;
        card.SetPanelEvent("onactivate", () => BuyShopItem(id));
    }

    const goldLabel = $("#ShopGoldLabel") as LabelPanel;
    if (goldLabel) goldLabel.text = "金币 " + shopGold;
}

function OnShopUpdate(data: NetworkedData<RogueShopUpdateEvent>): void {
    if (!data) return;
    shopOpen = data.open === 1;
    shopGold = data.gold ?? 0;
    shopItems = toArray(
        data.items as unknown as Record<number, NetworkedData<RogueShopItem>>,
    ) as unknown as RogueShopItem[];

    const overlay = $("#ShopOverlay") as Panel;
    if (overlay) overlay.SetHasClass("Hidden", !shopOpen);
    const goldLabel = $("#ShopGoldLabel") as LabelPanel;
    if (goldLabel) goldLabel.text = "金币 " + shopGold;
    if (shopOpen) RenderShop();
}

// B key toggles the shop (bound through Default_Keys in addoninfo.txt).
Game.AddCommand("+rogue_toggle_shop", () => {
    ToggleShop();
}, "", 0);
// The engine also fires the release half of the keybind ("-command"); register a
// no-op so it does not log "Unknown command '-rogue_toggle_shop'".
Game.AddCommand("-rogue_toggle_shop", () => {
    // nothing on key release
}, "", 0);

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

GameEvents.Subscribe("rogue_shop_update", data => {
    OnShopUpdate(data);
});
