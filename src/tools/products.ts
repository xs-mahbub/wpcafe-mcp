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

export function registerProductTools(server: McpServer, client: WPCafeClient) {

  server.tool(
    "list_products",
    "List WooCommerce food menu products managed by WPCafe. Supports filtering by category, location, search, and pagination.",
    {
      per_page: z.number().int().min(1).max(100).optional().describe("Products per page (default 10)"),
      paged: z.number().int().min(1).optional().describe("Page number (default 1)"),
      search: z.string().optional().describe("Search products by name or SKU"),
      category: z.string().optional().describe("Filter by WooCommerce product category slug or ID"),
      location: z.number().int().positive().optional().describe("Filter by restaurant location taxonomy ID"),
      orderby: z.enum(["date", "title", "price", "popularity", "rating"]).optional().describe("Sort field"),
      order: z.enum(["asc", "desc"]).optional().describe("Sort direction"),
    },
    async ({ per_page, paged, search, category, location, orderby, order }) => {
      try {
        const data = await client.get("/wpcafe/v2/products", {
          per_page,
          paged,
          search,
          category,
          location,
          orderby,
          order,
        });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_product",
    "Get full details of a single food menu product including price, description, categories, labels, images, and WooCommerce meta.",
    {
      id: z.number().int().positive().describe("WooCommerce product ID"),
    },
    async ({ id }) => {
      try {
        const data = await client.get(`/wpcafe/v2/products/${id}`);
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "list_product_categories",
    "List WooCommerce product categories used in the WPCafe food menu.",
    {
      per_page: z.number().int().min(1).max(100).optional().describe("Categories per page"),
      search: z.string().optional().describe("Search category names"),
      parent: z.number().int().optional().describe("Filter by parent category ID (0 for top-level only)"),
    },
    async ({ per_page, search, parent }) => {
      try {
        const data = await client.get("/wpcafe/v2/products/categories", { per_page, search, parent });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );
}
