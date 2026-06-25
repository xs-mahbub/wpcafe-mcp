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

const dateRangeParams = {
  start_date: z.string().optional().describe("Start date (YYYY-MM-DD, defaults to today)"),
  end_date: z.string().optional().describe("End date (YYYY-MM-DD, defaults to tomorrow)"),
  branch: z.string().optional().describe("Filter by branch ID or 'all' (default: all)"),
};

export function registerDashboardTools(server: McpServer, client: WPCafeClient) {

  server.tool(
    "get_dashboard_overview",
    "Get a high-level overview of restaurant performance: total revenue, orders, reservations, and new customers for a date range.",
    dateRangeParams,
    async ({ start_date, end_date, branch }) => {
      try {
        const data = await client.get("/wpcafe/v2/dashboard/overview", { start_date, end_date, branch });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_dashboard_food_orders",
    "Get a paginated list of food orders from the dashboard analytics view, optionally filtered by status and branch.",
    {
      per_page: z.number().int().min(1).max(100).optional().describe("Orders per page (default 10)"),
      paged: z.number().int().min(1).optional().describe("Page number"),
      status: z.string().optional().describe("Filter by WC order status"),
      branch: z.string().optional().describe("Branch ID or 'all'"),
    },
    async ({ per_page, paged, status, branch }) => {
      try {
        const data = await client.get("/wpcafe/v2/dashboard/food-orders", { per_page, paged, status, branch });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_dashboard_reservations",
    "Get a paginated list of reservations from the dashboard analytics view, optionally filtered by status and branch.",
    {
      per_page: z.number().int().min(1).max(100).optional().describe("Reservations per page (default 10)"),
      paged: z.number().int().min(1).optional().describe("Page number"),
      status: z.string().optional().describe("Filter by reservation status"),
      branch: z.string().optional().describe("Branch ID or 'all'"),
    },
    async ({ per_page, paged, status, branch }) => {
      try {
        const data = await client.get("/wpcafe/v2/dashboard/reservations", { per_page, paged, status, branch });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );

  server.tool(
    "get_top_selling_products",
    "Get the top selling food menu items for a given time period and branch. Useful for menu optimization and promotions.",
    {
      per_page: z.number().int().min(1).max(50).optional().describe("Number of top products to return (default 10)"),
      period: z.enum(["week", "month", "quarter", "year"]).optional().describe("Time period to analyze (default: month)"),
      branch: z.string().optional().describe("Branch ID or 'all'"),
    },
    async ({ per_page, period, branch }) => {
      try {
        const data = await client.get("/wpcafe/v2/dashboard/top-sales", { per_page, period, branch });
        return ok(data);
      } catch (e) { return err(e); }
    }
  );
}
