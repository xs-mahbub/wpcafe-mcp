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
export function registerReservationTools(server, client) {
    server.tool("list_reservations", "List table reservations with optional filters. Returns paginated results including guest info, date/time, status, and branch.", {
        per_page: z.number().int().min(1).max(100).optional().describe("Items per page (default 10)"),
        paged: z.number().int().min(1).optional().describe("Page number (default 1)"),
        search: z.string().optional().describe("Search by guest name, email, or invoice"),
        status: z.enum(["any", "pending", "confirmed", "cancelled"]).optional().describe("Filter by status"),
        branch: z.string().optional().describe("Filter by branch/location ID"),
        food_order: z.enum(["yes", "no"]).optional().describe("Filter by whether a food order is attached"),
        date_range_start: z.string().optional().describe("Start date filter (YYYY-MM-DD)"),
        date_range_end: z.string().optional().describe("End date filter (YYYY-MM-DD)"),
    }, async ({ per_page, paged, search, status, branch, food_order, date_range_start, date_range_end }) => {
        try {
            const params = {
                per_page,
                paged,
                search,
                status,
                branch,
                food_order,
            };
            if (date_range_start)
                params["date_range[0]"] = date_range_start;
            if (date_range_end)
                params["date_range[1]"] = date_range_end;
            const data = await client.get("/wpcafe/v2/reservations", params);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_reservation", "Get full details of a single reservation by its ID.", {
        id: z.number().int().positive().describe("Reservation ID"),
    }, async ({ id }) => {
        try {
            const data = await client.get(`/wpcafe/v2/reservations/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("create_reservation", "Create a new table reservation. Requires guest name, email, date, start_time, end_time, and total_guest. The booking price is calculated server-side.", {
        name: z.string().min(1).describe("Guest full name"),
        email: z.string().email().describe("Guest email address"),
        phone: z.string().optional().describe("Guest phone number"),
        date: z.string().describe("Reservation date (YYYY-MM-DD or site date format)"),
        start_time: z.string().describe("Start time (e.g. '07:00 PM' matching site time format)"),
        end_time: z.string().describe("End time (e.g. '09:00 PM' matching site time format)"),
        total_guest: z.number().int().min(1).describe("Number of guests"),
        branch_id: z.number().int().positive().optional().describe("Location/branch ID"),
        branch_name: z.string().optional().describe("Location/branch name"),
        table_name: z.string().optional().describe("Table identifier or seat number"),
        notes: z.string().optional().describe("Special requests or notes"),
        status: z.enum(["pending", "confirmed"]).optional().describe("Initial status (defaults to site setting)"),
        payment_method: z.enum(["wc", "local"]).optional().describe("Payment method: wc (WooCommerce) or local (pay at venue)"),
    }, async (args) => {
        try {
            const data = await client.post("/wpcafe/v2/reservations", args);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("update_reservation", "Update an existing reservation. Only provide fields you want to change.", {
        id: z.number().int().positive().describe("Reservation ID to update"),
        name: z.string().optional().describe("Guest full name"),
        email: z.string().email().optional().describe("Guest email"),
        phone: z.string().optional().describe("Guest phone"),
        date: z.string().optional().describe("New date (YYYY-MM-DD)"),
        start_time: z.string().optional().describe("New start time"),
        end_time: z.string().optional().describe("New end time"),
        total_guest: z.number().int().min(1).optional().describe("Number of guests"),
        status: z.enum(["pending", "confirmed", "cancelled"]).optional().describe("New status"),
        branch_id: z.number().int().positive().optional().describe("Location/branch ID"),
        table_name: z.string().optional().describe("Table identifier"),
        notes: z.string().optional().describe("Updated notes"),
    }, async ({ id, ...fields }) => {
        try {
            const data = await client.put(`/wpcafe/v2/reservations/${id}`, fields);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("delete_reservation", "Permanently delete a reservation by ID.", {
        id: z.number().int().positive().describe("Reservation ID to delete"),
    }, async ({ id }) => {
        try {
            const data = await client.delete(`/wpcafe/v2/reservations/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("bulk_delete_reservations", "Delete multiple reservations at once by providing an array of IDs.", {
        ids: z.array(z.number().int().positive()).min(1).describe("Array of reservation IDs to delete"),
    }, async ({ ids }) => {
        try {
            const data = await client.delete("/wpcafe/v2/reservations", { ids });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("cancel_reservation", "Cancel a reservation using invoice number and guest email (public-facing cancellation, no admin login required).", {
        invoice: z.string().describe("Reservation invoice number (e.g. WPC3F9A2B7C1D4)"),
        email: z.string().email().describe("Email address used when the reservation was made"),
        notes: z.string().optional().describe("Reason for cancellation"),
    }, async (args) => {
        try {
            const data = await client.put("/wpcafe/v2/reservations/reservation-cancel", args);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_reservation_time_slots", "Get available reservation time slots for a date range. Used to show a calendar of open and blocked slots.", {
        start_date: z.string().describe("Start of date range (YYYY-MM-DD)"),
        end_date: z.string().describe("End of date range (YYYY-MM-DD)"),
        location_id: z.number().int().positive().optional().describe("Location ID to filter slots for a specific branch"),
    }, async ({ start_date, end_date, location_id }) => {
        try {
            const data = await client.get("/wpcafe/v2/reservations/time-slots", {
                start_date,
                end_date,
                location_id,
            });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_reservation_capacity", "Check how many seats are available, booked, and total for a specific date/time slot.", {
        date: z.string().describe("Date to check (YYYY-MM-DD)"),
        start_time: z.string().describe("Slot start time"),
        end_time: z.string().describe("Slot end time"),
        branch_id: z.number().int().positive().optional().describe("Location ID (omit for global capacity)"),
    }, async ({ date, start_time, end_time, branch_id }) => {
        try {
            const data = await client.get("/wpcafe/v2/reservations/reservation-capacity", {
                date,
                start_time,
                end_time,
                branch_id,
            });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
}
//# sourceMappingURL=reservations.js.map