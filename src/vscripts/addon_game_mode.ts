// [MCP DebugSDK] auto-attached; remove these two lines to detach
declare function require(this: void, module: string): unknown;
// NOTE: a plain require("mcp_debug") call is rewritten by tstl into require(nil, "mcp_debug");
// calling it through pcall keeps it a plain Lua require.
pcall(require, "mcp_debug");

import "./safe_debug";
import "./lib/timers";
import { GameMode } from "./gamemode";

// Connect GameMode.Activate and GameMode.Precache to the dota engine
Object.assign(getfenv(), {
    Activate: GameMode.Activate,
    Precache: GameMode.Precache,
});

if (GameRules.Addon !== undefined) {
    // This code is only run after script_reload, not at startup
    GameRules.Addon.Reload();
}
