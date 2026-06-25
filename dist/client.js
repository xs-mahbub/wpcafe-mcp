const BRIDGE_HINT = "This operation requires a WordPress security nonce.\n\n" +
    "Add this snippet to your WordPress functions.php to enable full write access:\n\n" +
    "add_action('rest_api_init', function() {\n" +
    "  register_rest_route('wpcafe/v2', '/nonce', [\n" +
    "    'methods'             => 'GET',\n" +
    "    'callback'            => fn() => ['nonce' => wp_create_nonce('wp_rest'), 'expires' => time() + 43200],\n" +
    "    'permission_callback' => 'is_user_logged_in',\n" +
    "  ]);\n" +
    "});\n\n" +
    "Alternatively, install the ready-made bridge plugin included in the repo at wordpress-plugin/wpcafe-mcp-bridge.php.";
export class WPCafeClient {
    baseUrl;
    authHeader;
    nonce = null;
    nonceExpiresAt = 0;
    bridgeAvailable = false;
    bridgeChecked = false;
    constructor({ siteUrl, username, applicationPassword }) {
        const parsed = new URL(siteUrl);
        this.baseUrl = parsed.origin + "/wp-json";
        // Strip spaces from Application Password (WP displays them for readability only)
        const password = applicationPassword.replace(/\s+/g, "");
        this.authHeader =
            "Basic " + Buffer.from(`${username}:${password}`).toString("base64");
    }
    // ── Nonce management ───────────────────────────────────────────────────────
    /**
     * Attempt to fetch a wp_rest nonce from the companion bridge plugin.
     * Returns true on success, false when the bridge is not installed (404).
     * Throws on auth failures or network errors.
     */
    async fetchNonce() {
        this.bridgeChecked = true;
        const url = `${this.baseUrl}/wpcafe/v2/nonce`;
        let res;
        try {
            res = await fetch(url, {
                method: "GET",
                headers: { Authorization: this.authHeader, Accept: "application/json" },
            });
        }
        catch (err) {
            throw new Error(`Cannot connect to WordPress at ${this.baseUrl}: ${err instanceof Error ? err.message : String(err)}`);
        }
        if (res.status === 404) {
            // Bridge plugin not installed — graceful degradation
            this.bridgeAvailable = false;
            return false;
        }
        if (res.status === 401 || res.status === 403) {
            throw new Error(`Authentication failed (HTTP ${res.status}). Check WPCAFE_USERNAME and WPCAFE_APP_PASSWORD.`);
        }
        if (!res.ok) {
            this.bridgeAvailable = false;
            return false;
        }
        const body = (await res.json());
        if (!body.nonce) {
            this.bridgeAvailable = false;
            return false;
        }
        this.nonce = body.nonce;
        this.nonceExpiresAt = body.expires
            ? body.expires * 1000 - 60_000
            : Date.now() + 11 * 60 * 60 * 1000;
        this.bridgeAvailable = true;
        return true;
    }
    async ensureNonce() {
        // Lazy: probe the bridge only on first actual need, not at startup
        if (!this.bridgeChecked) {
            await this.fetchNonce();
        }
        if (!this.bridgeAvailable)
            return null;
        if (!this.nonce || Date.now() >= this.nonceExpiresAt) {
            await this.fetchNonce();
        }
        return this.nonce;
    }
    // ── HTTP helpers ───────────────────────────────────────────────────────────
    buildUrl(path, params) {
        const url = new URL(`${this.baseUrl}${path}`);
        if (params) {
            for (const [k, v] of Object.entries(params)) {
                if (v !== undefined && v !== null && v !== "") {
                    url.searchParams.set(k, String(v));
                }
            }
        }
        return url.toString();
    }
    async request(method, path, opts = {}) {
        const url = this.buildUrl(path, opts.params);
        const headers = {
            Authorization: this.authHeader,
            "Content-Type": "application/json",
            Accept: "application/json",
        };
        const nonce = opts.needsNonce ? await this.ensureNonce() : null;
        if (nonce) {
            headers["X-WP-Nonce"] = nonce;
        }
        const doFetch = () => fetch(url, {
            method,
            headers,
            body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        });
        let res;
        try {
            res = await doFetch();
        }
        catch (err) {
            throw new Error(`Network error: ${err instanceof Error ? err.message : String(err)}`);
        }
        // 403 with no nonce sent → bridge plugin not installed
        if (res.status === 403 && opts.needsNonce && !nonce) {
            throw new Error(BRIDGE_HINT);
        }
        // 403 with nonce sent → nonce may have expired, retry once with a fresh one
        if (res.status === 403 && opts.needsNonce && nonce) {
            const ok = await this.fetchNonce();
            if (ok && this.nonce) {
                headers["X-WP-Nonce"] = this.nonce;
                try {
                    res = await doFetch();
                }
                catch (err) {
                    throw new Error(`Network error: ${err instanceof Error ? err.message : String(err)}`);
                }
            }
        }
        const text = await res.text();
        let parsed;
        try {
            parsed = JSON.parse(text);
        }
        catch {
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
            }
            throw new Error("Invalid JSON response from WordPress.");
        }
        // WPCafe wraps responses in { success, message, data }
        const wp = parsed;
        if (typeof wp === "object" && wp !== null && "success" in wp) {
            if (wp.success === 0) {
                throw new Error(wp.message || `HTTP ${res.status}`);
            }
            return (wp.data ?? parsed);
        }
        if (!res.ok) {
            const msg = typeof parsed === "object" &&
                parsed !== null &&
                "message" in parsed &&
                typeof parsed.message === "string"
                ? parsed.message
                : `HTTP ${res.status}`;
            throw new Error(msg);
        }
        return parsed;
    }
    // Public HTTP methods
    async get(path, params, needsNonce = false) {
        return this.request("GET", path, { params, needsNonce });
    }
    async post(path, body) {
        return this.request("POST", path, { body, needsNonce: true });
    }
    async put(path, body, needsNonce = true) {
        return this.request("PUT", path, { body, needsNonce });
    }
    async delete(path, body) {
        return this.request("DELETE", path, { body, needsNonce: true });
    }
}
//# sourceMappingURL=client.js.map