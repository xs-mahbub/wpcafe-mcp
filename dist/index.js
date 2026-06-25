#!/usr/bin/env node
/**
 * WPCafe MCP Server
 *
 * Connects any MCP-compatible AI assistant (Claude, ChatGPT, etc.) to a
 * WordPress site running the WPCafe restaurant plugin.
 *
 * Authentication uses WordPress Application Passwords — no plugin API key
 * needed beyond the standard WordPress credential system.
 *
 * Requirements:
 *   1. WPCafe plugin active on the WordPress site
 *   2. wpcafe-mcp-bridge.php installed and active (provides /wpcafe/v2/nonce)
 *   3. WPCAFE_SITE_URL, WPCAFE_USERNAME, WPCAFE_APP_PASSWORD env vars set
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { WPCafeClient } from "./client.js";
import { registerReservationTools } from "./tools/reservations.js";
import { registerFoodOrderTools } from "./tools/food-orders.js";
import { registerProductTools } from "./tools/products.js";
import { registerLocationTools } from "./tools/locations.js";
import { registerQRCodeTools } from "./tools/qrcodes.js";
import { registerSettingsTools } from "./tools/settings.js";
import { registerDashboardTools } from "./tools/dashboard.js";
import { registerExtensionTools } from "./tools/extensions.js";
import { registerProTools } from "./tools/pro.js";
function getConfig() {
    const siteUrl = process.env.WPCAFE_SITE_URL?.trim();
    const username = process.env.WPCAFE_USERNAME?.trim();
    const appPassword = process.env.WPCAFE_APP_PASSWORD?.trim();
    const missing = [];
    if (!siteUrl)
        missing.push("WPCAFE_SITE_URL");
    if (!username)
        missing.push("WPCAFE_USERNAME");
    if (!appPassword)
        missing.push("WPCAFE_APP_PASSWORD");
    if (missing.length > 0) {
        throw new Error(`Missing required environment variables: ${missing.join(", ")}\n` +
            "See README.md for setup instructions.");
    }
    // Warn about HTTP in production — Application Passwords send credentials in
    // every request header, so HTTPS is mandatory outside of local development.
    const url = new URL(siteUrl);
    if (url.protocol === "http:" && !["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
        process.stderr.write("[wpcafe-mcp] WARNING: WPCAFE_SITE_URL uses HTTP. " +
            "Application Passwords transmit credentials in plain text over HTTP — " +
            "use HTTPS in production to prevent credential interception.\n");
    }
    return { siteUrl: siteUrl, username: username, appPassword: appPassword };
}
async function main() {
    const config = getConfig();
    const client = new WPCafeClient({
        siteUrl: config.siteUrl,
        username: config.username,
        applicationPassword: config.appPassword,
    });
    const server = new McpServer({
        name: "wpcafe",
        version: "1.0.0",
    });
    // Register tool groups — each file handles one domain
    registerReservationTools(server, client);
    registerFoodOrderTools(server, client);
    registerProductTools(server, client);
    registerLocationTools(server, client);
    registerQRCodeTools(server, client);
    registerSettingsTools(server, client);
    registerDashboardTools(server, client);
    registerExtensionTools(server, client);
    registerProTools(server, client); // Pro-only tools (safe to register — return 404 if pro not active)
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
main().catch((err) => {
    process.stderr.write(`[wpcafe-mcp] Fatal error: ${err.message}\n`);
    process.exit(1);
});
//# sourceMappingURL=index.js.map