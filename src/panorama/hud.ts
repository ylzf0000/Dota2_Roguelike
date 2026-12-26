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

/** 统一图标等比缩放：物品图标是 88×64、技能图标是正方形，避免被方框拉扁。 */
function setIconScaling(img: ImagePanel): void {
    (img as unknown as { SetScaling(s: string): void }).SetScaling("stretch-to-fit-preserve-aspect");
}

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
    if (offerVisible && offerIsSupply) UpdateSupplyShopUI();
    if (offerVisible) UpdateRerollAffordability();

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
                setIconScaling(img);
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
// Offer modal: opening drafts / boss relic step / post-wave supply (cards + shop)
// ---------------------------------------------------------------------------

const RARITY_NAMES = ["普通", "稀有", "史诗"];

let offerVisible = false;
let offerIsSupply = false;
let offerIsBoss = false;
let offerLocked = false;
let offerOptions: RogueOfferOption[] = [];
let offerOwnedSkills: RogueSkillSlot[] = [];
let offerRerollCost = 100;
let offerRerollAllowed = false;
let offerCanReroll = false;
let selectedOfferId: string | undefined = undefined;
let selectedReplaceId: string | undefined = undefined;
let confirmPending = false;
let offerCardPanels: Record<string, Panel> = {};
let offerCardHints: Record<string, LabelPanel> = {};
let supplyShelfCards: { cost: number; panel: Panel; stateLbl: LabelPanel; sold: boolean; recipe: boolean }[] = [];

function UpdateRerollAffordability(): void {
    const btn = $("#RerollButton") as Button;
    const lbl = $("#RerollLabel") as LabelPanel;
    if (!btn || !lbl) return;
    if (!offerRerollAllowed || offerRerollCost < 0) {
        btn.AddClass("Hidden");
        offerCanReroll = false;
        return;
    }
    btn.RemoveClass("Hidden");
    lbl.text = offerRerollCost === 0
        ? "重抽强化（免费）"
        : "重抽强化（" + offerRerollCost + " 金）";
    offerCanReroll = offerRerollCost === 0 || extraGold() >= offerRerollCost;
    btn.SetHasClass("Disabled", !offerCanReroll);
}

function UpdateRerollButton(data: NetworkedData<RogueOfferEvent>): void {
    offerRerollCost = data.rerollCost !== undefined ? data.rerollCost : 100;
    offerRerollAllowed = offerRerollCost >= 0;
    UpdateRerollAffordability();
}

function optById(id: string | undefined): RogueOfferOption | undefined {
    if (!id) return undefined;
    for (const o of offerOptions) if (o.id === id) return o;
    return undefined;
}

function selectedNeedsReplace(opt: RogueOfferOption | undefined): boolean {
    return !!opt && !!opt.isSkill && (opt.level ?? 0) <= 0 && !!opt.needsReplace && offerOwnedSkills.length >= 4;
}

function UpdateSupplySelectionUI(): void {
    if (!offerVisible || !offerIsSupply) return;

    for (const id of Object.keys(offerCardPanels)) {
        const sel = id === selectedOfferId;
        offerCardPanels[id].SetHasClass("Selected", sel);
        const hint = offerCardHints[id];
        if (hint) hint.text = sel ? "已选中 ✓" : "点击选择";
    }

    const selected = optById(selectedOfferId);
    const needsReplace = selectedNeedsReplace(selected);
    const row = $("#ReplaceRow") as Panel;
    if (row) row.SetHasClass("Hidden", !needsReplace);
    if (needsReplace) RenderReplaceChoices();

    let ok = !!selected && !confirmPending;
    let text = "先选择一张强化卡";
    if (selected) {
        if (needsReplace) {
            const rep = offerOwnedSkills.find(s => s.id === selectedReplaceId);
            if (!rep) {
                ok = false;
                text = "已选「" + selected.name + "」· 请选择要替换的技能";
            } else {
                text = "已选「" + selected.name + "」· 替换「" + rep.name + "」· 点「出发」结算";
            }
        } else {
            text = "已选「" + selected.name + "」· 点「出发」结算并进入下一波";
        }
    }
    if (confirmPending) {
        ok = false;
        text = "正在结算…";
    }
    const btn = $("#SupplyConfirmButton") as Button;
    const hint = $("#SupplyConfirmHint") as LabelPanel;
    if (btn) btn.SetHasClass("Disabled", !ok);
    if (hint) hint.text = text;
}

function RenderReplaceChoices(): void {
    const list = $("#ReplaceList") as Panel;
    if (!list) return;
    list.RemoveAndDeleteChildren();
    for (let i = 0; i < offerOwnedSkills.length; i++) {
        const s = offerOwnedSkills[i];
        const btn = $.CreatePanel("Button", list, "") as Button;
        btn.AddClass("ReplaceCard");
        btn.SetHasClass("Selected", s.id === selectedReplaceId);
        if (s.icon) {
            const icon = $.CreatePanel("Image", btn, "") as ImagePanel;
            icon.AddClass("ReplaceIcon");
            setIconScaling(icon);
            icon.SetImage(s.icon);
        }
        const body = $.CreatePanel("Panel", btn, "") as Panel;
        body.AddClass("ReplaceBody");
        const name = $.CreatePanel("Label", body, "") as LabelPanel;
        name.AddClass("ReplaceName");
        name.text = s.name;
        const lv = $.CreatePanel("Label", body, "") as LabelPanel;
        lv.AddClass("ReplaceLv");
        lv.text = "Lv." + s.level + " · " + (s.kind === "active" ? "主动" : "被动");
        const sid = s.id;
        btn.SetPanelEvent("onactivate", () => SelectReplaceSkill(sid));
    }
}

function SelectReplaceSkill(id: string): void {
    if (!offerIsSupply || confirmPending) return;
    selectedReplaceId = selectedReplaceId === id ? undefined : id;
    UpdateSupplySelectionUI();
}

function SelectSupplyCard(id: string): void {
    if (!offerIsSupply || confirmPending) return;
    if (selectedOfferId === id) {
        selectedOfferId = undefined;
        selectedReplaceId = undefined;
    } else {
        selectedOfferId = id;
        selectedReplaceId = undefined;
    }
    UpdateSupplySelectionUI();
}

function OnSupplyConfirmClicked(): void {
    if (!offerVisible || !offerIsSupply || confirmPending) return;
    const selected = optById(selectedOfferId);
    if (!selected) return;
    if (selectedNeedsReplace(selected) && !selectedReplaceId) return;
    confirmPending = true;
    UpdateSupplySelectionUI();
    const payload: RogueSupplyConfirmEvent = { id: selected.id };
    if (selectedNeedsReplace(selected) && selectedReplaceId) payload.replaceId = selectedReplaceId;
    GameEvents.SendCustomGameEventToServer("rogue_supply_confirm", payload);
    // Safety: if the server rejects silently (e.g. hero no longer alive),
    // unlock the confirm button after a short grace period.
    $.Schedule(2.0, () => {
        if (offerVisible && offerIsSupply && confirmPending) {
            confirmPending = false;
            UpdateSupplySelectionUI();
        }
    });
}

function OnSupplyRefresh(): void {
    const now = Game.Time();
    if (now - lastExtraBuyAt < 0.25) return;
    lastExtraBuyAt = now;
    GameEvents.SendCustomGameEventToServer("rogue_shop_refresh", {});
}

function ShowOffer(data: NetworkedData<RogueOfferEvent>): void {
    const overlay = $("#OfferOverlay") as Panel;
    const cards = $("#OfferCards") as Panel;
    if (!overlay || !cards) return;

    const options = toList<RogueOfferOption>(data.options as unknown);
    const n = data.count || options.length;
    const firstTags = n > 0 && !!options[0] ? toList<string>(options[0].tags as unknown) : [];
    const isDifficulty = n > 0 && !!options[0] && options[0].id.indexOf("difficulty_") === 0;
    const isHero = !isDifficulty && firstTags.indexOf("英雄") >= 0;
    const isContract = !isDifficulty && firstTags.indexOf("契约") >= 0;
    const isStyle = !isDifficulty && !isHero && !isContract && firstTags.indexOf("流派") >= 0;
    offerIsSupply = !!data.supply && !isDifficulty && !isHero && !isStyle && !isContract;
    offerIsBoss = !offerIsSupply && firstTags.indexOf("Boss 遗物") >= 0;
    offerOptions = options;
    offerOwnedSkills = toList<RogueSkillSlot>(data.ownedSkills as unknown);
    selectedOfferId = undefined;
    selectedReplaceId = undefined;
    confirmPending = false;
    offerLocked = false;
    offerCardPanels = {};
    offerCardHints = {};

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
                        : offerIsBoss
                            ? "Boss 遗物"
                            : offerIsSupply
                                ? "战后补给"
                                : "选择一个强化";
    }
    const offerSub = $("#OfferSub") as LabelPanel;
    if (offerSub) {
        offerSub.text = isDifficulty
            ? "已暂停 · 决定本局的敌人强度与风险"
            : isHero
                ? "已暂停 · 每位英雄拥有专属流派；开局无技能，清怪抽取技能与强化"
                : isStyle
                    ? "已暂停 · 选择流派并免费获得初始装备"
                    : isContract
                        ? "已暂停 · 纯正面规则改变，三选一"
                        : offerIsBoss
                            ? "已暂停 · 选完遗物后继续本波强化 + 货架补给"
                            : offerIsSupply
                                ? "已暂停 · 点选强化，下方货架可购买，点「出发」才结算"
                                : "已暂停 · 点击卡片选择";
    }
    overlay.SetHasClass("Count3", n <= 3);
    overlay.SetHasClass("Count4", n >= 4);
    overlay.SetHasClass("OpeningDraft", isDifficulty || isHero || isStyle || isContract);
    overlay.SetHasClass("SupplyMode", offerIsSupply);
    overlay.RemoveClass("Hidden");
    offerVisible = true;

    const supplyRight = $("#SupplyRight") as Panel;
    const supplyBottom = $("#SupplyBottom") as Panel;
    const supplyFootnote = $("#SupplyFootnote") as Panel;
    const replaceRow = $("#ReplaceRow") as Panel;
    if (supplyRight) supplyRight.SetHasClass("Hidden", !offerIsSupply);
    if (supplyBottom) supplyBottom.SetHasClass("Hidden", !offerIsSupply);
    if (supplyFootnote) supplyFootnote.SetHasClass("Hidden", !offerIsSupply);
    if (replaceRow) replaceRow.SetHasClass("Hidden", true);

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
        const isSkill = !!opt.isSkill;
        if (isSkill) {
            card.AddClass("CardTypeSkill");
            if (optTags.indexOf("本命") >= 0) card.AddClass("OwnSkill");
        } else {
            card.AddClass(isDiffCard ? "CardTypeDifficulty" : isHeroCard ? "CardTypeHero" : isStyleCard ? "CardTypeStyle" : isContractCard ? "CardTypeContract" : "CardTypeUpgrade");
        }

        if (opt.icon) {
            const frame = $.CreatePanel("Panel", card, "") as Panel;
            frame.AddClass("CardIconFrame");
            const icon = $.CreatePanel("Image", frame, "") as ImagePanel;
            icon.AddClass("CardIcon");
            setIconScaling(icon);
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
        rarity.text = isSkill
            ? (optTags.indexOf("本命") >= 0 ? "本命技能" : "随机技能")
            : (isDiffCard ? "难度" : isHeroCard ? "英雄" : isStyleCard ? "流派" : isContractCard ? "契约" : (RARITY_NAMES[opt.rarity] || "普通"));
        const name = $.CreatePanel("Label", titleRow, "") as LabelPanel;
        name.AddClass("CardName");
        name.text = opt.name;

        const level = $.CreatePanel("Label", body, "") as LabelPanel;
        level.AddClass("CardLevel");
        if (isDiffCard || isHeroCard || isContractCard) {
            level.text = "选择后本局生效";
        } else if (isStyleCard) {
            level.text = "选择后赠送初始装备";
        } else if (isSkill) {
            level.text = (opt.level ?? 0) <= 0
                ? (opt.needsReplace ? "新技能 · 满槽需替换" : "新技能 · 获得 Lv.1")
                : "Lv." + opt.level + " → " + (opt.level + 1) + " / " + opt.maxLevel;
        } else {
            level.text = "Lv." + opt.level + " → " + (opt.level + 1) + " / " + opt.maxLevel;
        }

        const desc = $.CreatePanel("Label", body, "") as LabelPanel;
        desc.AddClass("CardDesc");
        desc.text = opt.desc;

        const tags = optTags;
        if (tags.length > 0) {
            const tagRow = $.CreatePanel("Panel", body, "") as Panel;
            tagRow.AddClass("CardTags");
            let shown = 0;
            const cap = offerIsSupply ? 3 : 4;
            for (const t of tags) {
                if (shown >= cap) break;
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

        if (offerIsSupply) {
            const hint = $.CreatePanel("Label", card, "") as LabelPanel;
            hint.AddClass("CardSelectHint");
            hint.text = "点击选择";
            offerCardPanels[optId] = card;
            offerCardHints[optId] = hint;
            card.SetPanelEvent("onactivate", () => SelectSupplyCard(optId));
        } else {
            card.SetPanelEvent("onactivate", () => PickUpgrade(optId));
        }
    }

    if (offerIsSupply) {
        const msg = $("#SupplyShopMsg") as LabelPanel;
        if (msg) { msg.text = ""; msg.RemoveClass("Bad"); }
        RenderSupplyShop();
        UpdateSupplySelectionUI();
    }
    UpdateRerollButton(data);
}

function HideOffer(): void {
    offerVisible = false;
    offerIsSupply = false;
    offerIsBoss = false;
    offerLocked = false;
    offerCanReroll = false;
    offerRerollAllowed = false;
    offerOptions = [];
    offerOwnedSkills = [];
    selectedOfferId = undefined;
    selectedReplaceId = undefined;
    confirmPending = false;
    offerCardPanels = {};
    offerCardHints = {};
    supplyShelfCards = [];
    const overlay = $("#OfferOverlay") as Panel;
    if (overlay) {
        overlay.AddClass("Hidden");
        overlay.RemoveClass("SupplyMode");
    }
    const cards = $("#OfferCards") as Panel;
    if (cards) cards.RemoveAndDeleteChildren();
    const shelf = $("#SupplyShelf") as Panel;
    if (shelf) shelf.RemoveAndDeleteChildren();
    const owned = $("#SupplyOwned") as Panel;
    if (owned) owned.RemoveAndDeleteChildren();
    const replaceList = $("#ReplaceList") as Panel;
    if (replaceList) replaceList.RemoveAndDeleteChildren();
    const replaceRow = $("#ReplaceRow") as Panel;
    if (replaceRow) replaceRow.AddClass("Hidden");
    const msg = $("#SupplyShopMsg") as LabelPanel;
    if (msg) { msg.text = ""; msg.RemoveClass("Bad"); }
}

function PickUpgrade(id: string): void {
    if (offerLocked) return;
    offerLocked = true;
    // Keep the overlay mounted while the server swaps to the next draft step
    // (boss relic → supply → close), avoiding a double-modal flicker.
    GameEvents.SendCustomGameEventToServer("rogue_pick", { id });
}

function OnRerollClicked(): void {
    if (!offerCanReroll || offerLocked || confirmPending) return;
    // Do not lock the modal: a rejected reroll sends no new offer event.
    // Disable locally until the next offer or state update arrives.
    offerCanReroll = false;
    const btn = $("#RerollButton") as Button;
    if (btn) btn.SetHasClass("Disabled", true);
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
    "【随机技能】开局没有任何原生技能，只保留自动普攻、闪避与开局流派被动。每波清完的补给三选一里会混入技能卡：36 个技能池（狙击手 / 剑圣 / 幻影刺客各 4 个本命技能权重 ×3，另有 24 个跨英雄精选技能）。",
    "",
    "【技能槽】最多 4 个技能槽；主动技能需手动释放（Q / W / E / R 或点击目标），被动技能自动生效；技能只受冷却限制，不耗蓝、不缺蓝。重复抽到同一技能升级，最高 Lv.4；满 4 槽后抽到新技能必须选择替换一个已有技能（新技能从 Lv.1 开始）。",
    "",
    "【技能卡概率】第 1 波清完必出至少 1 张技能卡；第 2 波起技能卡约占 40%~50%，若连续 2 波没有技能卡则下一波保底 1 张。每次三选一最多 2 张技能卡，且至少 1 张普通强化卡。",
    "",
    "【战后补给】清完一波只暂停一次：左侧三选一（技能或强化，点击仅选中可改选），右侧是当波 6 件货架与金币，底部是 6 格已装备栏（点击原价出售）。点「出发」才结算强化并进入下一波；未购买的货架在关窗后作废，只能等下一波清完再买。没有倒计时，不用急。",
    "",
    "【刷新】货架刷新 120 金（黄金契约 60 金），每波 1 次；强化重抽每局 1 次免费（命运宠儿 +1），之后 100 金——两者互相独立、分别标注。",
    "",
    "【普通攻击 / 触发】普通攻击是英雄自己完成的一次完整普攻；暴击、吸血、溅射、连锁闪电、灼烧、榴霰弹、暗杀都从这里触发。由强化追加的伤害属于触发类伤害，会受到触发专精加成。",
    "",
    "【Boss 波】每 5 波出现 Boss，击败后掉落的遗物选择、本波强化三选一与货架补给会在同一次战后停顿里按顺序处理，不会连续弹窗。",
    "",
    "【英雄与契约】开局依次选择：难度 → 英雄（狙击手远程 / 剑圣近战 / 幻影刺客近战）→ 流派 → 本局契约。流派是被动骨架、不占技能槽；契约是纯正面的规则改变（续航 / 生存 / 经济），不附带任何负面效果。",
    "",
    "【闪避】屏幕下方「闪避」按钮：瞬间远离最近敌人 380 码并获得 0.5 秒 60% 减伤，冷却 6 秒。",
    "",
    "【装备栏】只有 6 格（0..5）：每波 6 件精选纯正面货架，无任何负面词条；高阶装备随波次逐步出现。已装备可随时在补给弹窗里原价出售换成金币。",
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
            setIconScaling(img);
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
// In-modal shop: per-wave 6-item shelf + 6-slot inventory inside supply modal
// ---------------------------------------------------------------------------

let extraShopItems: RogueExtraShopItem[] = [];
let extraShopStock: RogueShopStockItem[] = [];
let extraShopOwned: RogueShopOwnedItem[] = [];
let extraShopRefreshCost = 120;
let extraShopRefreshesLeft = 0;
let lastExtraBuyAt = -1;

const SHOP_CAT_NAMES: Record<string, string> = {
    basic: "基础装备",
    neutral: "中立装备",
    event: "活动装备",
    custom: "自创装备",
};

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

function ShowSupplyShopMsg(text: string, bad: boolean): void {
    const msg = $("#SupplyShopMsg") as LabelPanel;
    if (!msg) return;
    msg.text = text;
    msg.SetHasClass("Bad", bad);
}

function UpdateSupplyShopUI(): void {
    const gold = extraGold();

    const goldLbl = $("#SupplyGold") as LabelPanel;
    if (goldLbl) goldLbl.text = "金币 " + gold;

    const refreshBtn = $("#SupplyRefreshButton") as Button;
    const refreshLbl = $("#SupplyRefreshLabel") as LabelPanel;
    if (refreshLbl) {
        refreshLbl.text = "刷新货架 " + extraShopRefreshCost + " 金（剩 " + extraShopRefreshesLeft + "）";
    }
    if (refreshBtn) {
        refreshBtn.SetHasClass("Disabled", extraShopRefreshesLeft <= 0 || gold < extraShopRefreshCost);
    }

    const bagFull = extraShopOwned.length >= 6;
    for (const c of supplyShelfCards) {
        if (c.sold) {
            c.panel.SetHasClass("SoldOut", true);
            c.panel.SetHasClass("CantAfford", false);
            c.panel.SetHasClass("BagFull", false);
            c.stateLbl.text = c.recipe ? "已合成" : "已购买";
            c.stateLbl.SetHasClass("Bad", false);
            c.stateLbl.SetHasClass("Good", true);
            continue;
        }
        const cant = gold < c.cost;
        // 合成卡消耗 2~3 件组件换 1 件神装，净腾格子，所以背包满也能合。
        const bagBlocked = !c.recipe && bagFull;
        c.panel.SetHasClass("CantAfford", cant);
        c.panel.SetHasClass("BagFull", !cant && bagBlocked);
        c.stateLbl.RemoveClass("Bad");
        c.stateLbl.RemoveClass("Good");
        if (cant) {
            c.stateLbl.text = "金币不足";
            c.stateLbl.AddClass("Bad");
        } else if (bagBlocked) {
            c.stateLbl.text = "背包已满 · 先出售";
            c.stateLbl.AddClass("Bad");
        } else {
            c.stateLbl.text = c.recipe ? "点击合成" : "点击购买";
        }
    }
}

function RenderSupplyShop(): void {
    const shelf = $("#SupplyShelf") as Panel;
    const owned = $("#SupplyOwned") as Panel;
    if (!shelf || !owned) return;
    shelf.RemoveAndDeleteChildren();
    owned.RemoveAndDeleteChildren();
    supplyShelfCards = [];

    if (extraShopStock.length === 0) {
        const empty = $.CreatePanel("Label", shelf, "") as LabelPanel;
        empty.AddClass("ShelfCardState");
        empty.text = "货架加载中…";
    } else {
        let row: Panel | undefined = undefined;
        for (let i = 0; i < extraShopStock.length; i++) {
            if (i % 3 === 0) {
                row = $.CreatePanel("Panel", shelf, "") as Panel;
                row.AddClass("SupplyShelfRow");
            }
            const it = extraShopStock[i];
            const sold = !!it.sold;
            const isRecipe = !!it.recipe;
            const itemId = it.id;

            const card = $.CreatePanel("Button", row as Panel, "") as Button;
            card.AddClass("SupplyShelfCard");
            if (isRecipe) card.AddClass("RecipeCard");
            if (sold) card.AddClass("SoldOut");

            const top = $.CreatePanel("Panel", card, "") as Panel;
            top.AddClass("ShelfCardTop");
            const img = $.CreatePanel("Image", top, "") as ImagePanel;
            img.AddClass("ShelfCardIcon");
            setIconScaling(img);
            img.SetImage("s2r://panorama/images/items/" + it.icon + "_png.vtex");

            const titleBox = $.CreatePanel("Panel", top, "") as Panel;
            titleBox.AddClass("ShelfCardTitleBox");
            const name = $.CreatePanel("Label", titleBox, "") as LabelPanel;
            name.AddClass("ShelfCardName");
            name.text = shopItemDisplayName(itemId);
            const meta = $.CreatePanel("Label", titleBox, "") as LabelPanel;
            meta.AddClass("ShelfCardMeta");
            const catName = SHOP_CAT_NAMES[it.cat] || "装备";
            meta.text = isRecipe ? "神话进阶 · 可合成" : (it.tier ? catName + " · 等阶 " + it.tier : catName);

            const tagsLbl = $.CreatePanel("Label", card, "") as LabelPanel;
            tagsLbl.AddClass("ShelfCardTags");
            const tagList: string[] = [];
            if (isRecipe) {
                tagsLbl.AddClass("RecipeNeed");
                tagsLbl.text = it.needText || "组件齐全";
            } else {
                if (it.tags) {
                    for (const t of toList<string>(it.tags as unknown)) {
                        if (tagList.length >= 3) break;
                        tagList.push("" + t);
                    }
                }
                tagsLbl.text = tagList.length > 0 ? tagList.join(" · ") : "纯正面装备";
            }

            const bottom = $.CreatePanel("Panel", card, "") as Panel;
            bottom.AddClass("ShelfCardBottom");
            const price = $.CreatePanel("Label", bottom, "") as LabelPanel;
            price.AddClass("ShelfCardPrice");
            price.text = sold ? (isRecipe ? "已合" : "已购") : "" + it.cost;
            const state = $.CreatePanel("Label", bottom, "") as LabelPanel;
            state.AddClass("ShelfCardState");
            state.text = sold ? (isRecipe ? "已合成" : "已购买") : (isRecipe ? "点击合成" : "点击购买");

            card.SetPanelEvent("onmouseover", () => {
                $.DispatchEvent("DOTAShowAbilityTooltip", card, itemId);
            });
            card.SetPanelEvent("onmouseout", () => {
                $.DispatchEvent("DOTAHideAbilityTooltip");
            });
            if (!sold) {
                card.SetPanelEvent("onactivate", () => BuyExtraItem(itemId));
            }
            supplyShelfCards.push({ cost: it.cost, panel: card, stateLbl: state, sold, recipe: isRecipe });
        }
    }

    for (let slot = 0; slot < 6; slot++) {
        let found: RogueShopOwnedItem | undefined = undefined;
        for (const o of extraShopOwned) {
            if (o.slot === slot) { found = o; break; }
        }
        if (!found) {
            const empty = $.CreatePanel("Panel", owned, "") as Panel;
            empty.AddClass("OwnedSlot");
            empty.AddClass("Empty");
            const lbl = $.CreatePanel("Label", empty, "") as LabelPanel;
            lbl.AddClass("OwnedEmptyLabel");
            lbl.text = "空槽位";
            continue;
        }
        const itemId = found.id;
        const sellCost = found.cost || 0;
        const chip = $.CreatePanel("Button", owned, "") as Button;
        chip.AddClass("OwnedSlot");

        const def = extraShopItems.find(x => x.id === itemId);
        if (def) {
            const icon = $.CreatePanel("Image", chip, "") as ImagePanel;
            icon.AddClass("OwnedSlotIcon");
            setIconScaling(icon);
            icon.SetImage("s2r://panorama/images/items/" + def.icon + "_png.vtex");
        }
        const body = $.CreatePanel("Panel", chip, "") as Panel;
        body.AddClass("OwnedSlotBody");
        const name = $.CreatePanel("Label", body, "") as LabelPanel;
        name.AddClass("OwnedSlotName");
        name.text = shopItemDisplayName(itemId);
        const sell = $.CreatePanel("Label", body, "") as LabelPanel;
        sell.AddClass("OwnedSlotSell");
        sell.text = "出售 +" + sellCost;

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

    UpdateSupplyShopUI();
}

function BuyExtraItem(id: string): void {
    const now = Game.Time();
    if (now - lastExtraBuyAt < 0.25) return;
    lastExtraBuyAt = now;
    GameEvents.SendCustomGameEventToServer("rogue_extra_buy", { id });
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
    if (offerVisible && offerIsSupply) RenderSupplyShop();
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
    if (!d) return;
    ShowSupplyShopMsg(d.text || "", !d.ok);
});

// Handshake: tell the server we are subscribed. It re-sends the live state/build/offer.
GameEvents.SendCustomGameEventToServer("rogue_client_ready", {});

// The Arcana PA look is assembled from server scripts, which can only delete
// SERVER-side wearables. Ask the client to render the player's wearables
// server-side (dota_clientside_wearables 0) so the stock scythe/player loadout
// can be swept away instead of stacking on the Arcana blades.
try {
    (Game as any).RunConsoleCommand("dota_clientside_wearables", "0");
    (Game as any).RunConsoleCommand("dota_wearables_clientside", "0");
} catch (_e) {
    // convar not available on this build
}
