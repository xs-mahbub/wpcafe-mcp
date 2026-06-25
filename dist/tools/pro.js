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
/**
 * Pro-only tools — these only succeed when wpcafe-pro is installed and active.
 * Calling them on a site with only the free plugin returns a 404 from WordPress.
 */
export function registerProTools(server, client) {
    // ── Seat Plan / Table Layout ───────────────────────────────────────────────
    server.tool("list_seat_plans", "[WPCafe Pro] List visual seat plans / floor layouts for restaurant locations.", {
        location_id: z.number().int().positive().optional().describe("Filter seat plans by location ID"),
    }, async ({ location_id }) => {
        try {
            const data = await client.get("/wpcafe/v2/seat-plan", { location_id });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_seat_plan", "[WPCafe Pro] Get details of a specific seat plan including table positions, capacities, and shape data.", {
        id: z.number().int().positive().describe("Seat plan ID"),
    }, async ({ id }) => {
        try {
            const data = await client.get(`/wpcafe/v2/seat-plan/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("create_seat_plan", "[WPCafe Pro] Create a new seat plan layout for a restaurant location.", {
        name: z.string().min(1).describe("Seat plan name (e.g. 'Main Floor', 'Patio')"),
        location_id: z.number().int().positive().describe("Location this plan belongs to"),
        canvas_data: z.record(z.unknown()).optional().describe("Fabric.js canvas JSON describing table positions and shapes"),
    }, async (args) => {
        try {
            const data = await client.post("/wpcafe/v2/seat-plan", args);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("update_seat_plan", "[WPCafe Pro] Update an existing seat plan (rename or change canvas layout data).", {
        id: z.number().int().positive().describe("Seat plan ID"),
        name: z.string().optional().describe("New name"),
        canvas_data: z.record(z.unknown()).optional().describe("Updated Fabric.js canvas JSON"),
    }, async ({ id, ...fields }) => {
        try {
            const data = await client.put(`/wpcafe/v2/seat-plan/${id}`, fields);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("delete_seat_plan", "[WPCafe Pro] Delete a seat plan by ID.", {
        id: z.number().int().positive().describe("Seat plan ID to delete"),
    }, async ({ id }) => {
        try {
            const data = await client.delete(`/wpcafe/v2/seat-plan/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    // ── Discounts ──────────────────────────────────────────────────────────────
    server.tool("list_discounts", "[WPCafe Pro] List discount codes configured for food ordering.", {
        per_page: z.number().int().min(1).max(100).optional().describe("Discounts per page"),
        paged: z.number().int().min(1).optional().describe("Page number"),
    }, async ({ per_page, paged }) => {
        try {
            const data = await client.get("/wpcafe/v2/discount", { per_page, paged });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_discount", "[WPCafe Pro] Get details of a single discount code including type, amount, usage limits, and expiry.", {
        id: z.number().int().positive().describe("Discount ID"),
    }, async ({ id }) => {
        try {
            const data = await client.get(`/wpcafe/v2/discount/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("create_discount", "[WPCafe Pro] Create a new discount code for food orders.", {
        code: z.string().min(1).describe("Discount code customers enter at checkout"),
        type: z.enum(["percentage", "fixed"]).describe("Discount type: percentage off or fixed amount off"),
        amount: z.number().min(0).describe("Discount value (e.g. 10 for 10% or $10)"),
        description: z.string().optional().describe("Internal description of the discount"),
        min_order_amount: z.number().min(0).optional().describe("Minimum order total required to use this code"),
        max_uses: z.number().int().min(0).optional().describe("Maximum number of times this code can be used (0 = unlimited)"),
        expiry_date: z.string().optional().describe("Expiry date (YYYY-MM-DD), leave empty for no expiry"),
        location_id: z.number().int().positive().optional().describe("Restrict to a specific location"),
    }, async (args) => {
        try {
            const data = await client.post("/wpcafe/v2/discount", args);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("update_discount", "[WPCafe Pro] Update an existing discount code.", {
        id: z.number().int().positive().describe("Discount ID"),
        code: z.string().optional().describe("New code string"),
        type: z.enum(["percentage", "fixed"]).optional().describe("Discount type"),
        amount: z.number().min(0).optional().describe("New discount value"),
        max_uses: z.number().int().min(0).optional().describe("Updated usage limit"),
        expiry_date: z.string().optional().describe("New expiry date (YYYY-MM-DD)"),
    }, async ({ id, ...fields }) => {
        try {
            const data = await client.put(`/wpcafe/v2/discount/${id}`, fields);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("delete_discount", "[WPCafe Pro] Delete a discount code by ID.", {
        id: z.number().int().positive().describe("Discount ID to delete"),
    }, async ({ id }) => {
        try {
            const data = await client.delete(`/wpcafe/v2/discount/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    // ── Receipt Layouts ────────────────────────────────────────────────────────
    server.tool("list_receipt_layouts", "[WPCafe Pro] List custom receipt/bill layouts created with the Receipt Layout Builder.", {
        per_page: z.number().int().min(1).max(50).optional().describe("Layouts per page"),
    }, async ({ per_page }) => {
        try {
            const data = await client.get("/wpcafe/v2/receipt-layout", { per_page });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_receipt", "[WPCafe Pro] Get a generated receipt/bill for a specific order. Returns the receipt data or PDF download URL.", {
        order_id: z.number().int().positive().describe("WooCommerce order ID to generate receipt for"),
    }, async ({ order_id }) => {
        try {
            const data = await client.get("/wpcafe/v2/receipt", { order_id });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    // ── Timed Products ─────────────────────────────────────────────────────────
    server.tool("list_timed_products", "[WPCafe Pro] List products with time-based availability rules (e.g. breakfast items only available 6am-11am).", {
        per_page: z.number().int().min(1).max(100).optional().describe("Items per page"),
    }, async ({ per_page }) => {
        try {
            const data = await client.get("/wpcafe/v2/timed-product", { per_page });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("create_timed_product", "[WPCafe Pro] Create a time-availability rule for a product — restrict when it appears on the menu.", {
        product_id: z.number().int().positive().describe("WooCommerce product ID to apply the rule to"),
        schedule: z.record(z.unknown()).describe("Schedule object defining available days and time windows. Example: { monday: { enabled: true, start: '06:00', end: '11:00' } }"),
    }, async (args) => {
        try {
            const data = await client.post("/wpcafe/v2/timed-product", args);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
}
//# sourceMappingURL=pro.js.map