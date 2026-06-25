<?php
/**
 * Plugin Name:       WPCafe MCP Bridge
 * Plugin URI:        https://github.com/your-org/wpcafe-mcp
 * Description:       REST API bridge for the WPCafe MCP server. Provides a nonce endpoint so the MCP server can authenticate write operations via WordPress Application Passwords.
 * Version:           1.0.0
 * Author:            WPCafe
 * Requires at least: 6.2
 * Requires PHP:      8.0
 * License:           GPL-2.0-or-later
 *
 * This plugin must be installed alongside the WPCafe plugin.
 * It exposes a single authenticated endpoint:
 *   GET /wp-json/wpcafe/v2/nonce
 *
 * The MCP server calls this endpoint at startup (using Application Password auth)
 * to obtain a WordPress REST nonce, which it then sends with every write request
 * as the X-WP-Nonce header.
 *
 * Security notes:
 * - The nonce endpoint requires the caller to be logged in (Application Password auth).
 * - Nonces are user-scoped and time-limited (~12–24 hours).
 * - This plugin does NOT bypass any WPCafe permission checks.
 * - All WPCafe capability requirements (manage_options, manage_woocommerce, etc.)
 *   still apply to every endpoint; this only solves CSRF token acquisition.
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

add_action( 'rest_api_init', 'wpcafe_mcp_bridge_register_routes' );

/**
 * Register the nonce endpoint used by the MCP server.
 */
function wpcafe_mcp_bridge_register_routes(): void {
    register_rest_route(
        'wpcafe/v2',
        '/nonce',
        [
            'methods'             => WP_REST_Server::READABLE,
            'callback'            => 'wpcafe_mcp_bridge_get_nonce',
            'permission_callback' => 'wpcafe_mcp_bridge_nonce_permissions',
        ]
    );
}

/**
 * Only authenticated users may fetch a nonce.
 * Application Password auth sets is_user_logged_in() to true, so this works.
 */
function wpcafe_mcp_bridge_nonce_permissions(): bool {
    return is_user_logged_in();
}

/**
 * Return a wp_rest nonce for the current authenticated user.
 *
 * @return \WP_REST_Response
 */
function wpcafe_mcp_bridge_get_nonce(): \WP_REST_Response {
    return rest_ensure_response( [
        'nonce'   => wp_create_nonce( 'wp_rest' ),
        'expires' => time() + ( 12 * HOUR_IN_SECONDS ),
    ] );
}
