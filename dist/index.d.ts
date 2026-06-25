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
export {};
