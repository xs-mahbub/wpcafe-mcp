import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { WPCafeClient } from "../client.js";

function ok(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}
function err(e: unknown) {
  return {
    content: [{ type: "text" as const, text: `Error: ${e instanceof Error ? e.message : String(e)}` }],
    isError: true as const,
  };
}

export function registerExtensionTools(server: McpServer, client: WPCafeClient) {

  server.tool(
    "list_extensions",
    "List all WPCafe modules/extensions with their current on/off status. Includes both free modules (Reservation, Food Ordering, QR Code, Tipping, Mini Cart) and Pro modules (Delivery, Pickup, Discounts, Dine-In, Seat Plan, etc.).",
    {},
    async () => {
      try {
        // Note: the WPCafe endpoint uses 'extentions' (intentional typo in plugin)
        const data = await client.get("/wpcafe/v2/extentions");
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "toggle_extension",
    "Enable or disable a WPCafe module by its slug. Affects which features are active on the site.",
    {
      slug: z.string().describe(
        "Module slug to toggle. Known slugs: reservation, food_ordering, qr_code, tipping, mini_cart, email_automation, restaurant_management, delivery, pickup, discount, timed_product, pause_orders, dine_in, table_layout, notifications"
      ),
      status: z.enum(["on", "off"]).describe("Enable ('on') or disable ('off') the module"),
    },
    async ({ slug, status }) => {
      try {
        const data = await client.put("/wpcafe/v2/extentions", { slug, status });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_integrations",
    "Get the status and configuration of WPCafe third-party integrations (WooCommerce, FluentCRM, Mailmint, WhatsApp, etc.).",
    {},
    async () => {
      try {
        const data = await client.get("/wpcafe/v2/integrations");
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_addon_plugins",
    "Get the list of available WPCafe addon plugins (Elementor Addons, Bricks Builder, Multivendor) and whether they are installed and active.",
    {},
    async () => {
      try {
        const data = await client.get("/wpcafe/v2/plugins");
        return ok(data);
      } catch (e) { return err(e); }
    }
  );
}
