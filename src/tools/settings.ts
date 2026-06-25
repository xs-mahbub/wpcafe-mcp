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

export function registerSettingsTools(server: McpServer, client: WPCafeClient) {

  server.tool(
    "get_settings",
    "Get all WPCafe plugin settings. Requires administrator or shop manager role. Sensitive credentials (WhatsApp token, webhook URLs) are only returned for administrators with manage_options capability.",
    {},
    async () => {
      try {
        const data = await client.get("/wpcafe/v2/settings", undefined, true);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_public_settings",
    "Get public (non-sensitive) WPCafe settings. Safe to call without admin credentials. Returns reservation form config, colors, schedule, currency, and UI settings.",
    {},
    async () => {
      try {
        const data = await client.get("/wpcafe/v2/settings/public");
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "update_settings",
    "Update one or more WPCafe settings. Only provide the keys you want to change — all other settings remain unchanged. Requires administrator role.",
    {
      // Reservation settings
      reservation_status: z.enum(["pending", "confirmed"]).optional().describe("Default status for new reservations"),
      reservation_maximum_guest: z.number().int().min(1).optional().describe("Maximum guests per reservation"),
      reservation_minimum_guest: z.number().int().min(1).optional().describe("Minimum guests per reservation"),
      reservation_booking_amount: z.number().min(0).optional().describe("Booking fee amount"),
      multiply_booking_amount_with_guests: z.boolean().optional().describe("Multiply booking fee by guest count"),
      slot_interval: z.number().int().min(1).optional().describe("Time slot interval in minutes"),
      // UI / Branding
      primary_color: z.string().optional().describe("Primary brand color (hex, e.g. #FF5722)"),
      secondary_color: z.string().optional().describe("Secondary brand color (hex)"),
      calendar_language: z.string().optional().describe("Language code for the reservation calendar (e.g. 'en', 'fr')"),
      // Currency
      currency: z.string().optional().describe("ISO 4217 currency code (e.g. 'USD', 'EUR')"),
      currency_symbol_position: z.enum(["left", "right", "left_space", "right_space"]).optional().describe("Currency symbol position"),
      currency_decimals: z.number().int().min(0).max(4).optional().describe("Number of decimal places for prices"),
      // Feature toggles
      wc_status: z.boolean().optional().describe("Enable/disable WooCommerce food ordering integration"),
      enable_local_payment: z.boolean().optional().describe("Allow 'Pay at Venue' payment option"),
      enable_woocommerce_payments: z.boolean().optional().describe("Allow WooCommerce payment gateway for reservations"),
      require_location: z.boolean().optional().describe("Require customers to select a location before ordering"),
      display_location_selector: z.boolean().optional().describe("Show location selector on the frontend"),
      enable_order_tip: z.boolean().optional().describe("Enable tipping on food orders"),
      // Notifications
      enable_order_notification: z.boolean().optional().describe("Send email notifications for new orders"),
      // Custom fields passed as a generic object for any other setting
      extra: z.record(z.unknown()).optional().describe("Any additional settings not listed above — pass as key-value pairs"),
    },
    async ({ extra, ...knownFields }) => {
      try {
        const payload = { ...knownFields, ...(extra ?? {}) };
        const data = await client.put("/wpcafe/v2/settings", payload, false);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );
}
