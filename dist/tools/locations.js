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
export function registerLocationTools(server, client) {
    server.tool("list_locations", "List all restaurant locations/branches configured in WPCafe.", {
        per_page: z.number().int().min(1).max(100).optional().describe("Locations per page (default 20)"),
        paged: z.number().int().min(1).optional().describe("Page number"),
        search: z.string().optional().describe("Search by location name or address"),
    }, async ({ per_page, paged, search }) => {
        try {
            const data = await client.get("/wpcafe/v2/locations", { per_page, paged, search });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("get_location", "Get details of a single restaurant location including address, coordinates, schedule, and capacity.", {
        id: z.number().int().positive().describe("Location ID"),
    }, async ({ id }) => {
        try {
            const data = await client.get(`/wpcafe/v2/locations/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("create_location", "Create a new restaurant location/branch. Requires a name and location coordinates (lat/lng object).", {
        restaurant_name: z.string().min(1).describe("Location/branch name"),
        location: z.object({
            lat: z.number().describe("Latitude"),
            lng: z.number().describe("Longitude"),
            address: z.string().optional().describe("Human-readable address"),
        }).describe("GPS coordinates and address"),
        restaurant_email: z.string().email().optional().describe("Location contact email"),
        restaurant_phone: z.string().optional().describe("Location phone number"),
        restaurant_type: z.string().optional().describe("Type of restaurant (e.g. 'cafe', 'restaurant')"),
        restaurant_schedule: z.record(z.unknown()).optional().describe("Opening hours schedule object"),
        reservation_capacity: z.number().int().min(0).optional().describe("Maximum guest capacity for reservations"),
    }, async (args) => {
        try {
            const data = await client.post("/wpcafe/v2/locations", args);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("update_location", "Update an existing restaurant location. Only provide fields you want to change.", {
        id: z.number().int().positive().describe("Location ID to update"),
        restaurant_name: z.string().optional().describe("Location name"),
        location: z.object({
            lat: z.number(),
            lng: z.number(),
            address: z.string().optional(),
        }).optional().describe("Updated coordinates/address"),
        restaurant_email: z.string().email().optional().describe("Contact email"),
        restaurant_phone: z.string().optional().describe("Phone number"),
        restaurant_schedule: z.record(z.unknown()).optional().describe("Opening hours"),
        reservation_capacity: z.number().int().min(0).optional().describe("Max reservation capacity"),
    }, async ({ id, ...fields }) => {
        try {
            const data = await client.put(`/wpcafe/v2/locations/${id}`, fields);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("delete_location", "Delete a single restaurant location by ID.", {
        id: z.number().int().positive().describe("Location ID to delete"),
    }, async ({ id }) => {
        try {
            const data = await client.delete(`/wpcafe/v2/locations/${id}`);
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
    server.tool("bulk_delete_locations", "Delete multiple restaurant locations at once.", {
        ids: z.array(z.number().int().positive()).min(1).describe("Array of location IDs to delete"),
    }, async ({ ids }) => {
        try {
            const data = await client.delete("/wpcafe/v2/locations", { ids });
            return ok(data);
        }
        catch (e) {
            return err(e);
        }
    });
}
//# sourceMappingURL=locations.js.map