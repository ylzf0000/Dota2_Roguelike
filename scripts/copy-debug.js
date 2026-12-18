// Copies the hand-written Lua DebugSDK (src/vscripts/mcp_debug.lua) into the
// compiled addon tree. tstl only compiles .ts files, so without this step a
// fresh clone would lose mcp_debug.lua from game/scripts/vscripts after a build
// (the game tolerates it: pcall(require, "mcp_debug") just skips the SDK).
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const src = path.join(root, "src", "vscripts", "mcp_debug.lua");
const destDir = path.join(root, "game", "scripts", "vscripts");

if (!fs.existsSync(src)) {
    console.log("[copy-debug] src/vscripts/mcp_debug.lua not found; skipping");
    process.exit(0);
}

fs.mkdirSync(destDir, { recursive: true });
const dst = path.join(destDir, "mcp_debug.lua");
fs.copyFileSync(src, dst);
console.log("[copy-debug] copied -> " + dst);
