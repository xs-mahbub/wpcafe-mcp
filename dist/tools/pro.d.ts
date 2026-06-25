import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WPCafeClient } from "../client.js";
/**
 * Pro-only tools — these only succeed when wpcafe-pro is installed and active.
 * Calling them on a site with only the free plugin returns a 404 from WordPress.
 */
export declare function registerProTools(server: McpServer, client: WPCafeClient): void;
