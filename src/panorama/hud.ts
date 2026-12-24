// Roguelike HUD controller (compiles to content/panorama/scripts/custom_game/hud.js)

$.Msg("Roguelike HUD loaded");

// DotaDefaultUIElement_t numeric values (kept literal so the script needs no enum globals).
// The native hero panel (portrait / abilities / hp-mana), minimap and inventory
// stay visible on purpose: they give the player the character UI, minimap and
// the equipment slots. The native Dota shop is removed — all buying goes through
// the custom 装备库 panel (basic / neutral / event / custom items, same gold).
const NATIVE_UI_ELEMENTS_TO_HIDE = [
    0,  // TOP_TIMEOFDAY
    1,  // TOP_HEROES
    2,  // FLYOUT_SCOREBOARD
    // 3 ACTION_PANEL        -> visible (hero portrait, abilities, HP/MP)
    // 4 ACTION_MINIMAP      -> visible (minimap)
    // 5 INVENTORY_PANEL     -> visible (equipment panel)
    6,  // INVENTORY_SHOP       -> hidden (unified custom shop only)
    // 7 INVENTORY_ITEMS     -> visible (6 item slots)
    8,  // INVENTORY_QUICKBUY   -> hidden (unified custom shop only)
    9,  // INVENTORY_COURIER
    10, // INVENTORY_PROTECT
    // 11 INVENTORY_GOLD     -> visible (native gold, real currency)
    12, // SHOP_SUGGESTEDITEMS  -> hidden (unified custom shop only)
    13, // SHOP_COMMONITEMS     -> hidden (unified custom shop only)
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

// Camera is NOT locked anymore: the player can move the view freely.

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

/** Net tables sometimes deliver JS arrays, sometimes 1..N objects. Accept both. */
function toList<T>(value: unknown): T[] {
    if (!value) return [];
    if (Array.isArray(value)) return value as T[];
    return toArray<T>(value as Record<number, T>);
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
// HUD state (small net table) + build (separate payload, only when changed)
// ---------------------------------------------------------------------------

let lastWave = 0;
let lastBoss = 0;
let lastLives = 0;
let lastState: RogueHudState | undefined = undefined;
let lastBuild: RogueHudUpgrade[] = [];
let buildSig = "";

function UpdateGameOverBuild(): void {
    const label = $("#GoBuildLabel") as LabelPanel;
    if (!label) return;
    if (!lastState || lastState.gameOver !== 1) {
        label.text = "";
        return;
    }
    const lines: string[] = [];
    for (const u of lastBuild) {
        let line = u.name + "  Lv" + u.level + "  " + (u.effect ?? "");
        if (u.quest) line += "  [" + u.quest.progress + "/" + u.quest.target + (u.quest.done ? " ✓" : "") + "]";
        lines.push(line);
    }
    label.text = lines.length > 0 ? "本局构筑\n" + lines.join("\n") : "";
    if (lastState.difficultyName) {
        label.text += "\n\n本局难度：" + lastState.difficultyName;
    }
    if (lastState.omenName) {
        label.text += "\n\n本局词条：" + lastState.omenName + " — " + lastState.omenDesc;
    }
    if (lastState.contractName) {
        label.text += "\n\n本局契约：" + lastState.contractName + " — " + lastState.contractDesc;
    }
}

function OnState(state: RogueHudState): void {
    if (!state) return;
    lastState = state;

    ($("#WaveLabel") as LabelPanel).text = "" + state.wave;
    ($("#KillsLabel") as LabelPanel).text = "" + state.kills;
    ($("#TimeLabel") as LabelPanel).text = formatTime(state.time ?? 0);
    ($("#LivesLabel") as LabelPanel).text = "" + (state.lives ?? 3);

    const omenLabel = $("#OmenLabel") as LabelPanel;
    if (omenLabel) {
        const diffPrefix = state.difficultyName ? "【" + state.difficultyName + "】" : "";
        const contractPart = state.contractName ? " · 契约：" + state.contractName : "";
        omenLabel.text = state.omenName
            ? diffPrefix + contractPart + " · 本局词条 · " + state.omenName + "：" + state.omenDesc
            : diffPrefix + contractPart;
        omenLabel.SetHasClass("Hidden", !state.omenName && !state.difficultyName && !state.contractName);
    }
    const dashBtn = $("#DashButton") as Button;
    const dashLbl = $("#DashLabel") as LabelPanel;
    if (dashBtn && dashLbl) {
        const cd = state.dashCd ?? 0;
        dashLbl.text = cd > 0 ? "闪避 " + cd + "s" : "闪避";
        dashBtn.SetHasClass("Disabled", cd > 0);
    }
    UpdateExtraShopGold();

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
        UpdateGameOverBuild();
    } else {
        overlay.AddClass("Hidden");
        // NOTE: do NOT HideOffer() here based on wave===1 && kills===0 — the
        // opening draft now opens 0.5s after StartGame, before the first kill.
        // The server owns offer lifetime (rogue_offer / rogue_offer_clear).
    }
}

/** Build net table: only rebuilt when its signature changes. */
function OnBuild(build: RogueHudBuild): void {
    if (!build) return;
    const ups = toList<RogueHudUpgrade>(build.upgrades);
    const sig = (build.signature ?? "") + "|" + ups.length;
    if (sig === buildSig) return;
    buildSig = sig;
    lastBuild = ups;

    const buildList = $("#BuildList") as Panel;
    if (buildList) {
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
            const tags = toList<string>(up.tags as unknown);
            const tip = up.name + "  Lv" + up.level + "\n" + (up.desc ?? "")
                + (tags.length > 0 ? "\n标签：" + tags.join(" / ") : "");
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
    UpdateGameOverBuild();
}

// ---------------------------------------------------------------------------
// Offer (three-choose-one, no pause)
// ---------------------------------------------------------------------------

const RARITY_NAMES = ["普通", "稀有", "史诗"];

let offerSig = "";
let offerVisible = false;
let offerCanReroll = false;

function UpdateRerollButton(data: NetworkedData<RogueOfferEvent>): void {
    const btn = $("#RerollButton") as Button;
    const lbl = $("#RerollLabel") as LabelPanel;
    if (!btn || !lbl) return;
    const cost = data.rerollCost !== undefined ? data.rerollCost : 100;
    if (cost < 0) {
        // Opening draft: reroll is not allowed.
        btn.AddClass("Hidden");
        offerCanReroll = false;
        return;
    }
    btn.RemoveClass("Hidden");
    lbl.text = cost === 0 ? "重抽（免费）" : "重抽（" + cost + " 金）";
    offerCanReroll = !!data.canReroll;
    btn.SetHasClass("Disabled", !offerCanReroll);
}

function ShowOffer(data: NetworkedData<RogueOfferEvent>): void {
    const overlay = $("#OfferOverlay") as Panel;
    const cards = $("#OfferCards") as Panel;

    const options = toList<RogueOfferOption>(data.options as unknown);
    const n = data.count || options.length;
    const firstTags = n > 0 && !!options[0] ? toList<string>(options[0].tags as unknown) : [];
    const isDifficulty = n > 0 && !!options[0] && options[0].id.indexOf("difficulty_") === 0;
    const isHero = !isDifficulty && firstTags.indexOf("英雄") >= 0;
    const isContract = !isDifficulty && firstTags.indexOf("契约") >= 0;
    const isStyle = !isDifficulty && !isHero && !isContract && firstTags.indexOf("流派") >= 0;
    const offerTitle = $("#OfferTitle") as LabelPanel;
    if (offerTitle) {
        offerTitle.text = isDifficulty
            ? "选择本局难度"
            : isHero
                ? "选择本局英雄"
                : isStyle
                    ? "选择开局流派"
                    : isContract
                        ? "选择本局契约"
                        : "选择一个强化";
    }
    const offerSub = $("#OfferSub") as LabelPanel;
    if (offerSub) {
        offerSub.text = isDifficulty
            ? "已暂停 · 决定本局的敌人强度与风险"
            : isHero
                ? "已暂停 · 每位英雄拥有专属流派与强化"
                : isStyle
                    ? "已暂停 · 选择流派并免费获得初始装备"
                    : isContract
                        ? "已暂停 · 纯正面规则改变，三选一"
                        : "已暂停 · 点击卡片选择";
    }
    overlay.SetHasClass("Count3", n <= 3);
    overlay.SetHasClass("Count4", n >= 4);
    overlay.SetHasClass("OpeningDraft", isDifficulty || isHero || isStyle || isContract);

    // Do not rebuild identical cards (hover flicker); reroll cost/canReroll is
    // part of the signature so the button label still updates.
    let sig = n + "|" + (data.rerollCost ?? 0) + "|" + (data.canReroll ? 1 : 0) + "|";
    for (let i = 0; i < n; i++) {
        const o = options[i] as unknown as { id: string; level: number; evolves?: number };
        sig += (o ? o.id + ":" + o.level + ":" + (o.evolves ? 1 : 0) : "?") + ";";
    }
    UpdateRerollButton(data);
    if (offerVisible && sig === offerSig) return;
    offerSig = sig;
    offerVisible = true;

    cards.RemoveAndDeleteChildren();

    for (let i = 0; i < n; i++) {
        const opt = options[i];
        if (!opt) continue;

        const card = $.CreatePanel("Panel", cards, "OfferCard" + i) as Panel;
        card.AddClass("OfferCard");
        card.AddClass("Rarity" + opt.rarity);
        card.SetHasClass("Evolved", !!opt.evolves);

        const optId = opt.id || "";
        const optTags = toList<string>(opt.tags as unknown);
        const isDiffCard = optId.indexOf("difficulty_") === 0;
        const isHeroCard = optTags.indexOf("英雄") >= 0;
        const isContractCard = optTags.indexOf("契约") >= 0;
        const isStyleCard = optTags.indexOf("流派") >= 0;
        card.AddClass(isDiffCard ? "CardTypeDifficulty" : isHeroCard ? "CardTypeHero" : isStyleCard ? "CardTypeStyle" : isContractCard ? "CardTypeContract" : "CardTypeUpgrade");

        if (opt.icon) {
            const frame = $.CreatePanel("Panel", card, "") as Panel;
            frame.AddClass("CardIconFrame");
            const icon = $.CreatePanel("Image", frame, "") as ImagePanel;
            icon.AddClass("CardIcon");
            icon.SetImage(opt.icon);
        }
        const divider = $.CreatePanel("Panel", card, "") as Panel;
        divider.AddClass("CardDivider");

        const body = $.CreatePanel("Panel", card, "") as Panel;
        body.AddClass("CardBody");

        const titleRow = $.CreatePanel("Panel", body, "") as Panel;
        titleRow.AddClass("CardTitleRow");
        const rarity = $.CreatePanel("Label", titleRow, "") as LabelPanel;
        rarity.AddClass("CardRarity");
        rarity.text = isDiffCard ? "难度" : isHeroCard ? "英雄" : isStyleCard ? "流派" : isContractCard ? "契约" : (RARITY_NAMES[opt.rarity] || "普通");
        const name = $.CreatePanel("Label", titleRow, "") as LabelPanel;
        name.AddClass("CardName");
        name.text = opt.name;

        const level = $.CreatePanel("Label", body, "") as LabelPanel;
        level.AddClass("CardLevel");
        level.text = isDiffCard || isHeroCard || isContractCard
            ? "选择后本局生效"
            : isStyleCard
                ? "选择后赠送初始装备"
                : "Lv." + opt.level + " → " + (opt.level + 1) + " / " + opt.maxLevel;

        const desc = $.CreatePanel("Label", body, "") as LabelPanel;
        desc.AddClass("CardDesc");
        desc.text = opt.desc;

        const tags = toList<string>(opt.tags as unknown);
        if (tags.length > 0) {
            const tagRow = $.CreatePanel("Panel", body, "") as Panel;
            tagRow.AddClass("CardTags");
            let shown = 0;
            for (const t of tags) {
                if (shown >= 4) break;
                const tag = $.CreatePanel("Label", tagRow, "") as LabelPanel;
                tag.AddClass("CardTag");
                tag.text = t;
                shown += 1;
            }
        }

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
    offerCanReroll = false;
    const overlay = $("#OfferOverlay") as Panel;
    if (overlay) overlay.AddClass("Hidden");
    const cards = $("#OfferCards") as Panel;
    if (cards) cards.RemoveAndDeleteChildren();
}

function PickUpgrade(id: string): void {
    HideOffer();
    GameEvents.SendCustomGameEventToServer("rogue_pick", { id });
}

function OnRerollClicked(): void {
    if (!offerCanReroll) return;
    GameEvents.SendCustomGameEventToServer("rogue_reroll", {});
}

function OnRestartClicked(): void {
    GameEvents.SendCustomGameEventToServer("rogue_restart", {});
}

function OnDashClicked(): void {
    GameEvents.SendCustomGameEventToServer("rogue_dash", {});
}

// ---------------------------------------------------------------------------
// Rules / FAQ + Codex overlays (pure client-side text)
// ---------------------------------------------------------------------------

const RULES_TEXT = [
    "【普通攻击】英雄自己完成的一次完整普攻。暴击、吸血、溅射、连锁闪电、灼烧、榴霰弹、暗杀都从这里触发。",
    "",
    "【攻击命中】任何攻击成功命中，包括由强化产生的额外攻击（如分裂箭）。只写「普通攻击」的强化（如连击专注）不会被分裂箭触发。",
    "",
    "【触发类伤害】由强化追加的伤害：溅射、连锁闪电、灼烧、榴霰弹、暗杀的额外伤害。它们会受到「触发专精」的加成。",
    "",
    "【分裂箭】每支箭造成 55% 起的伤害，会触发一次真正的攻击特效/法球与「攻击命中」类强化；分裂箭本身不会再次分裂。",
    "",
    "【连击专注】只有连续普通攻击同一目标才会叠层；换目标或 3 秒未命中清空（最多 8 层）。",
    "",
    "【任务】进度从获得该强化的那一刻开始计数，显示在左侧「已选强化」里（如 12/30）。",
    "",
    "【重抽】每局默认 1 次免费（「命运宠儿」词条再 +1），之后每次 100 金；只能在普通的升级草稿或 Boss 遗物草稿里重抽。",
    "",
    "【稀有度】现在真的影响抽取概率：普通 / 稀有 / 史诗 = 5 / 3 / 2；开局三选一的「独特」强化之后回到池中时权重 ×0.6。",
    "",
    "【本局词条】每局开始随机 1 条（显示在顶部）。词条会改变属性、刷怪、金币或重抽次数。",
    "",
    "【英雄与契约】开局依次选择：难度 → 英雄（狙击手远程 / 剑圣近战 / 幻影刺客近战）→ 流派 → 本局契约。契约是纯正面的规则改变（续航 / 生存 / 经济），不附带任何负面效果。",
    "",
    "【闪避】屏幕下方「闪避」按钮：瞬间远离最近敌人 380 码并获得 0.5 秒 60% 减伤，冷却 6 秒。",
    "",
    "【装备栏】只有 6 格（0..5）：每波 6 件精选纯正面货架，每波免费刷新一次，手动刷新 120 金（每波 1 次）；高阶装备随波次逐步出现。",
].join("\n");

function OnRulesClicked(): void {
    const overlay = $("#RulesOverlay") as Panel;
    if (!overlay) return;
    if (overlay.BHasClass("Hidden")) {
        const txt = $("#RulesText") as LabelPanel;
        if (txt) txt.text = RULES_TEXT;
        overlay.RemoveClass("Hidden");
    } else {
        overlay.AddClass("Hidden");
    }
}

function OnRulesClose(): void {
    const overlay = $("#RulesOverlay") as Panel;
    if (overlay) overlay.AddClass("Hidden");
}

let codexEntries: RogueCodexEntry[] = [];

function RenderCodex(): void {
    const list = $("#CodexList") as Panel;
    if (!list) return;
    list.RemoveAndDeleteChildren();
    if (codexEntries.length === 0) {
        const loading = $.CreatePanel("Label", list, "") as LabelPanel;
        loading.AddClass("CodexEmpty");
        loading.text = "图鉴加载中…";
        return;
    }
    for (const e of codexEntries) {
        const row = $.CreatePanel("Panel", list, "") as Panel;
        row.AddClass("CodexRow");
        row.AddClass("Rarity" + (e.rarity ?? 0));
        if (e.icon) {
            const img = $.CreatePanel("Image", row, "") as ImagePanel;
            img.AddClass("CodexIcon");
            img.SetImage(e.icon);
        }
        const body = $.CreatePanel("Panel", row, "") as Panel;
        body.AddClass("CodexBody");
        const name = $.CreatePanel("Label", body, "") as LabelPanel;
        name.AddClass("CodexName");
        name.text = e.name + "  ·  " + (RARITY_NAMES[e.rarity] || "普通") + "  ·  最高 Lv" + e.maxLevel;
        const desc = $.CreatePanel("Label", body, "") as LabelPanel;
        desc.AddClass("CodexDesc");
        desc.text = e.desc;
        const tags = toList<string>(e.tags as unknown);
        if (tags.length > 0) {
            const tag = $.CreatePanel("Label", body, "") as LabelPanel;
            tag.AddClass("CodexTags");
            tag.text = tags.join(" / ");
        }
    }
}

function OnCodexClicked(): void {
    const overlay = $("#CodexOverlay") as Panel;
    if (!overlay) return;
    if (overlay.BHasClass("Hidden")) {
        RenderCodex();
        overlay.RemoveClass("Hidden");
    } else {
        overlay.AddClass("Hidden");
    }
}

function OnCodexClose(): void {
    const overlay = $("#CodexOverlay") as Panel;
    if (overlay) overlay.AddClass("Hidden");
}

// ---------------------------------------------------------------------------
// Unified shop: per-wave randomized 6-item shelf + read-only full catalog
// ---------------------------------------------------------------------------

const EXTRA_TABS: { key: string; labelId: string; name: string }[] = [
    { key: "basic", labelId: "ExtraTabBasicLabel", name: "基础装备" },
    { key: "neutral", labelId: "ExtraTabNeutralLabel", name: "中立装备" },
    { key: "event", labelId: "ExtraTabEventLabel", name: "活动装备" },
    { key: "custom", labelId: "ExtraTabCustomLabel", name: "自创装备" },
];

let extraShopItems: RogueExtraShopItem[] = [];
let extraShopStock: RogueShopStockItem[] = [];
let extraShopOwned: RogueShopOwnedItem[] = [];
let extraShopRefreshCost = 50;
let extraShopRefreshesLeft = 0;
let extraShopCatalogMode = false;
let extraShopTab = "basic";
let extraShopCards: { cost: number; panel: Panel; sold: boolean; stateLbl?: LabelPanel }[] = [];
let lastExtraBuyAt = -1;

function extraGold(): number {
    return lastState && lastState.gold !== undefined ? lastState.gold : 0;
}

function shopItemDisplayName(id: string): string {
    const token = "#DOTA_Tooltip_Ability_" + id;
    let s = "";
    try {
        s = $.Localize(token);
    } catch (e) {
        s = "";
    }
    if (!s || s.indexOf("#") === 0 || s === token) {
        s = id.indexOf("item_") === 0 ? id.substring(5) : id;
    }
    return s;
}

function UpdateExtraShopGold(): void {
    const gold = extraGold();
    const lbl = $("#ExtraShopGold") as LabelPanel;
    if (lbl) lbl.text = "金币：" + gold;
    const info = $("#ExtraShopStockInfo") as LabelPanel;
    if (info) {
        info.text = extraShopCatalogMode
            ? "图鉴只读 · 点击右上角按钮返回本波货架"
            : "本波货架 " + extraShopStock.length + " 件 · 每清完一波免费刷新 · 全部纯正面";
    }
    const refreshBtn = $("#ExtraShopRefreshButton") as Button;
    const refreshLbl = $("#ExtraShopRefreshLabel") as LabelPanel;
    if (refreshLbl) {
        refreshLbl.text = "刷新 " + extraShopRefreshCost + " 金（剩余 " + extraShopRefreshesLeft + "）";
    }
    if (refreshBtn) {
        refreshBtn.SetHasClass("Disabled", extraShopRefreshesLeft <= 0 || gold < extraShopRefreshCost);
    }
    const codexLbl = $("#ExtraShopCodexLabel") as LabelPanel;
    if (codexLbl) codexLbl.text = extraShopCatalogMode ? "返回本波货架" : "全部装备图鉴";
    const title = $("#ExtraShopTitle") as LabelPanel;
    if (title) title.text = extraShopCatalogMode ? "装备库 · 全部图鉴" : "装备库 · 本波货架";
    const tabs = $("#ExtraShopTabs") as Panel;
    if (tabs) tabs.SetHasClass("Hidden", !extraShopCatalogMode);
    const hint = $("#ExtraShopHint") as LabelPanel;
    if (hint) {
        hint.text = extraShopCatalogMode
            ? "装备图鉴仅供查看 · 返回货架后购买本波 6 件装备"
            : "左键购买 · 点击已装备可全额回收 · 悬停查看说明 · 金币不足的卡片会变暗";
    }
    for (const c of extraShopCards) {
        if (c.panel) c.panel.SetHasClass("CantAfford", !c.sold && gold < c.cost);
        if (c.stateLbl) {
            c.stateLbl.text = c.sold ? "本波已购买" : (gold < c.cost ? "金币不足" : "点击购买");
        }
    }
}

function OnExtraShopTab(tab: string): void {
    extraShopTab = tab;
    const msg = $("#ExtraShopMsg") as LabelPanel;
    if (msg) msg.text = "";
    RenderExtraShop();
}

function OnExtraShopCodexToggle(): void {
    extraShopCatalogMode = !extraShopCatalogMode;
    const msg = $("#ExtraShopMsg") as LabelPanel;
    if (msg) msg.text = "";
    RenderExtraShop();
}

function OnExtraShopRefresh(): void {
    const now = Game.Time();
    if (now - lastExtraBuyAt < 0.25) return;
    lastExtraBuyAt = now;
    GameEvents.SendCustomGameEventToServer("rogue_shop_refresh", {});
}

function RenderExtraShelf(grid: Panel): void {
    extraShopCards = [];
    if (extraShopStock.length === 0) {
        const empty = $.CreatePanel("Label", grid, "") as LabelPanel;
        empty.AddClass("ExtraShopEmpty");
        empty.text = "货架加载中…";
        return;
    }
    const row = $.CreatePanel("Panel", grid, "") as Panel;
    row.AddClass("ExtraShopShelfRow");
    const gold = extraGold();
    for (const it of extraShopStock) {
        const sold = !!it.sold;
        const card = $.CreatePanel("Button", row, "") as Button;
        card.AddClass("ExtraShopShelfCard");
        if (sold) card.AddClass("SoldOut");
        else if (gold < it.cost) card.AddClass("CantAfford");
        const img = $.CreatePanel("Image", card, "") as ImagePanel;
        img.AddClass("ExtraShopShelfIcon");
        img.SetImage("s2r://panorama/images/items/" + it.icon + "_png.vtex");
        const name = $.CreatePanel("Label", card, "") as LabelPanel;
        name.AddClass("ExtraShopShelfName");
        name.text = shopItemDisplayName(it.id);
        const tags = $.CreatePanel("Label", card, "") as LabelPanel;
        tags.AddClass("ExtraShopShelfTags");
        const tagList: string[] = [];
        if (it.tags) for (const t of toList<string>(it.tags as unknown)) if (tagList.length < 2) tagList.push("" + t);
        tags.text = tagList.join(" · ");
        const price = $.CreatePanel("Label", card, "") as LabelPanel;
        price.AddClass("ExtraShopShelfPrice");
        price.text = sold ? "已售出" : "" + it.cost;
        const state = $.CreatePanel("Label", card, "") as LabelPanel;
        state.AddClass("ExtraShopShelfState");
        state.text = sold ? "本波已购买" : (gold < it.cost ? "金币不足" : "点击购买");
        const itemId = it.id;
        card.SetPanelEvent("onmouseover", () => {
            $.DispatchEvent("DOTAShowAbilityTooltip", card, itemId);
        });
        card.SetPanelEvent("onmouseout", () => {
            $.DispatchEvent("DOTAHideAbilityTooltip");
        });
        if (!sold) {
            card.SetPanelEvent("onactivate", () => BuyExtraItem(itemId));
        }
        extraShopCards.push({ cost: it.cost, panel: card, sold, stateLbl: state });
    }
}

function RenderCatalog(grid: Panel): void {
    extraShopCards = [];
    for (const t of EXTRA_TABS) {
        const lbl = $("#" + t.labelId) as LabelPanel;
        let n = 0;
        for (const it of extraShopItems) if (it.cat === t.key) n++;
        if (lbl) lbl.text = t.name + " (" + n + ")";
        const btn = $("#ExtraTab" + t.key.charAt(0).toUpperCase() + t.key.substring(1)) as Button;
        if (btn) btn.SetHasClass("Active", extraShopTab === t.key);
    }
    const filtered: RogueExtraShopItem[] = [];
    for (const it of extraShopItems) if (it.cat === extraShopTab) filtered.push(it);
    if (filtered.length === 0) {
        const empty = $.CreatePanel("Label", grid, "") as LabelPanel;
        empty.AddClass("ExtraShopEmpty");
        empty.text = extraShopItems.length === 0 ? "图鉴加载中…" : "这一页暂时没有装备";
        return;
    }
    const COLS = 12;
    let row: Panel | undefined = undefined;
    for (let i = 0; i < filtered.length; i++) {
        if (i % COLS === 0) {
            row = $.CreatePanel("Panel", grid, "") as Panel;
            row.AddClass("ExtraShopRow");
        }
        const it = filtered[i];
        const card = $.CreatePanel("Panel", row as Panel, "") as Panel;
        card.AddClass("ExtraShopCard");
        const img = $.CreatePanel("Image", card, "") as ImagePanel;
        img.AddClass("ExtraShopIcon");
        img.SetImage("s2r://panorama/images/items/" + it.icon + "_png.vtex");
        const price = $.CreatePanel("Label", card, "") as LabelPanel;
        price.AddClass("ExtraShopPrice");
        price.text = "" + it.cost;
        const itemId = it.id;
        card.SetPanelEvent("onmouseover", () => {
            $.DispatchEvent("DOTAShowAbilityTooltip", card, itemId);
        });
        card.SetPanelEvent("onmouseout", () => {
            $.DispatchEvent("DOTAHideAbilityTooltip");
        });
    }
}

function RenderExtraShop(): void {
    const grid = $("#ExtraShopGrid") as Panel;
    if (!grid) return;
    grid.RemoveAndDeleteChildren();
    extraShopCards = [];
    RenderOwnedStrip();
    if (extraShopCatalogMode) RenderCatalog(grid);
    else RenderExtraShelf(grid);
    UpdateExtraShopGold();
}

function RenderOwnedStrip(): void {
    const strip = $("#ExtraShopOwned") as Panel;
    if (!strip) return;
    strip.RemoveAndDeleteChildren();
    const show = !extraShopCatalogMode && extraShopOwned.length > 0;
    strip.SetHasClass("Hidden", !show);
    if (!show) return;
    const caption = $.CreatePanel("Label", strip, "") as LabelPanel;
    caption.AddClass("OwnedCaption");
    caption.text = "已装备（6 格）\n点击回收全价返还";
    for (const it of extraShopOwned) {
        const chip = $.CreatePanel("Button", strip, "") as Button;
        chip.AddClass("OwnedChip");
        const icon = $.CreatePanel("Image", chip, "") as ImagePanel;
        icon.AddClass("OwnedChipIcon");
        const def = extraShopItems.find(x => x.id === it.id);
        if (def) icon.SetImage("s2r://panorama/images/items/" + def.icon + "_png.vtex");
        const name = $.CreatePanel("Label", chip, "") as LabelPanel;
        name.AddClass("OwnedChipName");
        name.text = shopItemDisplayName(it.id);
        const sell = $.CreatePanel("Label", chip, "") as LabelPanel;
        sell.AddClass("OwnedChipSell");
        sell.text = "回收 +" + (it.cost || 0);
        const itemId = it.id;
        const slot = it.slot;
        chip.SetPanelEvent("onmouseover", () => {
            if (itemId) $.DispatchEvent("DOTAShowAbilityTooltip", chip, itemId);
        });
        chip.SetPanelEvent("onmouseout", () => {
            $.DispatchEvent("DOTAHideAbilityTooltip");
        });
        chip.SetPanelEvent("onactivate", () => {
            const now = Game.Time();
            if (now - lastExtraBuyAt < 0.25) return;
            lastExtraBuyAt = now;
            GameEvents.SendCustomGameEventToServer("rogue_extra_sell", { slot: slot });
        });
    }
}

function BuyExtraItem(id: string): void {
    const now = Game.Time();
    if (now - lastExtraBuyAt < 0.25) return;
    lastExtraBuyAt = now;
    GameEvents.SendCustomGameEventToServer("rogue_extra_buy", { id });
}

function OnExtraShopClicked(): void {
    const overlay = $("#ExtraShopOverlay") as Panel;
    if (!overlay) return;
    if (overlay.BHasClass("Hidden")) {
        extraShopCatalogMode = false;
        RenderExtraShop();
        overlay.RemoveClass("Hidden");
        GameEvents.SendCustomGameEventToServer("rogue_shop_ui", { open: 1 });
    } else {
        overlay.AddClass("Hidden");
        GameEvents.SendCustomGameEventToServer("rogue_shop_ui", { open: 0 });
    }
}

function OnExtraShopClose(): void {
    const overlay = $("#ExtraShopOverlay") as Panel;
    if (overlay) overlay.AddClass("Hidden");
    GameEvents.SendCustomGameEventToServer("rogue_shop_ui", { open: 0 });
}

// ---------------------------------------------------------------------------
// Damage numbers
// ---------------------------------------------------------------------------

let popupCount = 0;

function SpawnPopup(data: RoguePopupEvent): void {
    if (!data) return;
    const layer = $("#PopupLayer") as Panel;
    if (!layer) return;
    const x = Game.WorldToScreenX(data.x, data.y, data.z);
    const y = Game.WorldToScreenY(data.x, data.y, data.z);
    if (!isFinite(x) || !isFinite(y) || x <= 0 || y <= 0) return;
    if (popupCount > 60) return;
    popupCount += 1;

    const label = $.CreatePanel("Label", layer, "") as LabelPanel;
    label.AddClass("DamageNumber");
    if (data.crit) label.AddClass("Crit");
    label.text = "" + Math.round(data.amount);
    label.style.position = Math.round(x) + "px " + Math.round(y) + "px 0px 0px";
    label.style.opacity = "1";
    $.Schedule(0.55, () => {
        label.DeleteAsync(0);
        popupCount = Math.max(0, popupCount - 1);
    });
}

// ---------------------------------------------------------------------------
// Subscriptions
// ---------------------------------------------------------------------------

function ApplyExtraShopTable(raw: unknown): void {
    if (!raw) return;
    const table = raw as unknown as RogueExtraShopTable;
    extraShopItems = toList<RogueExtraShopItem>(table.items as unknown);
    extraShopStock = toList<RogueShopStockItem>(table.stock as unknown);
    extraShopOwned = toList<RogueShopOwnedItem>(table.owned as unknown);
    extraShopRefreshCost = table.refreshCost !== undefined ? table.refreshCost : 120;
    extraShopRefreshesLeft = table.refreshesLeft !== undefined ? table.refreshesLeft : 0;
    const overlay = $("#ExtraShopOverlay") as Panel;
    if (overlay && !overlay.BHasClass("Hidden")) RenderExtraShop();
    else UpdateExtraShopGold();
}

CustomNetTables.SubscribeNetTableListener("rogue_hud", (_table, key, value) => {
    if (!value) return;
    if (key === "state") OnState(value as RogueHudState);
    else if (key === "build") OnBuild(value as RogueHudBuild);
    else if (key === "extrashop") ApplyExtraShopTable(value);
});

const initialState = CustomNetTables.GetTableValue("rogue_hud", "state");
if (initialState) OnState(initialState as RogueHudState);
const initialBuild = CustomNetTables.GetTableValue("rogue_hud", "build");
if (initialBuild) OnBuild(initialBuild as RogueHudBuild);
const initialExtra = CustomNetTables.GetTableValue("rogue_hud", "extrashop");
if (initialExtra) ApplyExtraShopTable(initialExtra);

GameEvents.Subscribe("rogue_toast", data => {
    ShowBanner(data.text, false);
});
GameEvents.Subscribe("rogue_offer", data => {
    ShowOffer(data as unknown as NetworkedData<RogueOfferEvent>);
});
GameEvents.Subscribe("rogue_offer_clear", () => {
    HideOffer();
});
GameEvents.Subscribe("rogue_popup", data => {
    SpawnPopup(data as unknown as RoguePopupEvent);
});
GameEvents.Subscribe("rogue_codex", data => {
    codexEntries = toList<RogueCodexEntry>((data as unknown as RogueCodexEvent).entries as unknown);
    const overlay = $("#CodexOverlay") as Panel;
    if (overlay && !overlay.BHasClass("Hidden")) RenderCodex();
});
GameEvents.Subscribe("rogue_extra_result", data => {
    const d = data as unknown as NetworkedData<RogueExtraResultEvent>;
    const lbl = $("#ExtraShopMsg") as LabelPanel;
    if (!lbl || !d) return;
    lbl.text = d.text || "";
    lbl.SetHasClass("Bad", !d.ok);
});

// Handshake: tell the server we are subscribed. It re-sends the live state/build/offer.
GameEvents.SendCustomGameEventToServer("rogue_client_ready", {});
