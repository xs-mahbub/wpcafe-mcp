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

export function registerQRCodeTools(server: McpServer, client: WPCafeClient) {

  server.tool(
    "list_qrcodes",
    "List all QR codes created in WPCafe. Each QR code links to a specific table or location for scan-to-order functionality.",
    {
      per_page: z.number().int().min(1).max(100).optional().describe("Items per page"),
      paged: z.number().int().min(1).optional().describe("Page number"),
      search: z.string().optional().describe("Search by QR code name or table identifier"),
    },
    async ({ per_page, paged, search }) => {
      try {
        const data = await client.get("/wpcafe/v2/qrcode", { per_page, paged, search });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_qrcode",
    "Get details of a single QR code including the image URL, linked table/location, and scan statistics.",
    {
      id: z.number().int().positive().describe("QR code ID"),
    },
    async ({ id }) => {
      try {
        const data = await client.get(`/wpcafe/v2/qrcode/${id}`);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "create_qrcode",
    "Create a new QR code for a table or location. The QR encodes a URL that customers scan to open the food ordering page.",
    {
      name: z.string().min(1).describe("Descriptive name for this QR code (e.g. 'Table 5', 'Counter 1')"),
      location_id: z.number().int().positive().optional().describe("Link to a specific restaurant location ID"),
      table_id: z.string().optional().describe("Table identifier (e.g. 'T5', 'BAR-2')"),
      redirect_url: z.string().url().optional().describe("Custom URL the QR code should point to (defaults to site food order page)"),
    },
    async (args) => {
      try {
        const data = await client.post("/wpcafe/v2/qrcode", args);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "update_qrcode",
    "Update an existing QR code — rename it or change its linked table/location.",
    {
      id: z.number().int().positive().describe("QR code ID to update"),
      name: z.string().optional().describe("New name"),
      location_id: z.number().int().positive().optional().describe("New location ID"),
      table_id: z.string().optional().describe("New table identifier"),
      redirect_url: z.string().url().optional().describe("New redirect URL"),
    },
    async ({ id, ...fields }) => {
      try {
        const data = await client.put(`/wpcafe/v2/qrcode/${id}`, fields);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "delete_qrcode",
    "Delete a QR code by ID. Scanning the deleted QR code will no longer open the ordering page.",
    {
      id: z.number().int().positive().describe("QR code ID to delete"),
    },
    async ({ id }) => {
      try {
        const data = await client.delete(`/wpcafe/v2/qrcode/${id}`);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );
}
