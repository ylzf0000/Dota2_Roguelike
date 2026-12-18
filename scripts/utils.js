const fs = require("fs");
const { findSteamAppByName, SteamNotFoundError } = require("@moddota/find-steam-app");
const packageJson = require("../package.json");

module.exports.getAddonName = () => {
    if (!/^[a-z][\d_a-z]+$/.test(packageJson.name)) {
        throw new Error(
            "Addon name may consist only of lowercase characters, digits, and underscores " +
                "and should start with a letter. Edit `name` field in `package.json` file.",
        );
    }

    return packageJson.name;
};

module.exports.getDotaPath = async () => {
    // Honor an explicit install path (the MCP sets DOTA2_PATH) before scanning Steam libraries.
    const fromEnv = process.env.DOTA2_PATH;
    if (fromEnv && fs.existsSync(fromEnv)) return fromEnv;
    try {
        return await findSteamAppByName("dota 2 beta");
    } catch (error) {
        if (!(error instanceof SteamNotFoundError)) {
            throw error;
        }
    }
};
