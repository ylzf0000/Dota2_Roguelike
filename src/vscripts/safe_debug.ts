/** @noSelfInFile */

// Dota's Lua sandbox in the Arcade / workshop path has NO `debug` library
// (while Workshop Tools mode does). TSTL-compiled code and the Dota TS adapter
// both rely on debug.getinfo / debug.traceback, so in the Arcade path the whole
// addon_game_mode.lua crashed at load with:
//   attempt to index global 'debug' (a nil value)
// This module installs a minimal stand-in ONLY when `debug` is missing, so
// modifier registration (getFileScope -> LinkLuaModifier file name) and timers
// keep working there.

const g = globalThis as unknown as { debug?: any };

// Plain functions (not object-method shorthand!) so TSTL does not add a `self`
// parameter — Lua code calls `debug.getinfo(level, "S")` with a dot.
function debugGetinfo(level: number, what?: string) {
    // Only the "S" (source) query is emulated: dota_ts_adapter's
    // getFileScope() expects an info table with what === "main" and a
    // source of "@scripts/vscripts/<file>".  All our @registerModifier
    // decorators live in modifiers/rogue_modifiers.ts.
    if (what === "S") {
        return {
            what: "main",
            source: "@scripts/vscripts/modifiers/rogue_modifiers.lua",
            short_src: "modifiers/rogue_modifiers.lua",
            currentline: 0,
            linedefined: 0,
            lastlinedefined: 0,
        };
    }
    return undefined;
}

function debugTraceback(message?: unknown) {
    return tostring(message ?? "");
}

if (g.debug === undefined || g.debug === null) {
    g.debug = {
        getinfo: debugGetinfo,
        traceback: debugTraceback,
    };
}
