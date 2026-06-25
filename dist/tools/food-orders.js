import { z } from "zod";
function ok(data) {
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}
function err(e) {
    return {
        content: [{ type: "text", text: `Error: ${e instanceof Error ? e.message : String(e)}` }],
        isError: true,
    };
}
export function registerFoodOrderTools(server, client) {
    server.tool("list_food_orders", "List WooCommerce food orders managed by WPCafe. Returns order summaries including customer, items count, total, and status.", {
        per_page: z.number().int().min(1).max(100).optional().describe("Orders per page (default 10, max 100)"),
        paged: z.number().int().min(1).optional().describe("Page number (default 1)"),
        search: z.string().optional().describe("Search by customer name, email, or order number"),
        status: z.string().optional().describe("Filter by WC order status (e.g. 'processing', 'completed', 'on-hold')"),
        location: z.number().int().positive().optional().describe("Filter by restaurant location ID"),
        date_from: z.string().optional().describe("Filter orders created on or after this date (YYYY-MM-DD)"),
        date_to: z.string().optional().describe("Filter orders created on or before this date (YYYY-MM-DD)"),
    }, async ({ per_page, paged, search, status, location, date_from, date_to }) => {
        try {
            const data = await client.get("/wpcafe/v2/food-orders", {
                per_page,
                paged,
                search,
                status,
                location,
                date_from,
                date_to,
            }, true); // needs nonce for authenticated access
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_food_order", "Get full details of a single food order including line items, billing/shipping address, totals, and customer notes.", {
        id: z.number().int().positive().describe("WooCommerce order ID"),
    }, async ({ id }) => {
        try {
            const data = await client.get(`/wpcafe/v2/food-orders/${id}`, undefined, true);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("update_food_order_status", "Update the WooCommerce status of a food order (e.g. mark as processing, completed, cancelled).", {
        id: z.number().int().positive().describe("WooCommerce order ID"),
        status: z.string().describe("New order status. Valid values: pending, processing, on-hold, completed, cancelled, refunded, failed"),
    }, async ({ id, status }) => {
        try {
            const data = await client.put(`/wpcafe/v2/food-orders/${id}`, { status });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("delete_food_order", "Move a food order to trash. The order is not permanently deleted — it can be restored from the WooCommerce orders screen.", {
        id: z.number().int().positive().describe("WooCommerce order ID to trash"),
    }, async ({ id }) => {
        try {
            const data = await client.delete(`/wpcafe/v2/food-orders/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("update_dashboard_order_status", "Update the status of an order directly from the dashboard analytics view (shortcut for the restaurant management panel).", {
        id: z.number().int().positive().describe("Order ID"),
        status: z.string().describe("New status (e.g. processing, completed, cancelled)"),
    }, async ({ id, status }) => {
        try {
            const data = await client.put(`/wpcafe/v2/dashboard/orders/${id}/status`, { status });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
}
//# sourceMappingURL=food-orders.js.map