export interface ClientOptions {
    siteUrl: string;
    username: string;
    applicationPassword: string;
}
export interface WPCafeResponse<T = unknown> {
    success: 0 | 1;
    message: string;
    data?: T;
    error?: {
        code: number;
        type: string;
        details: string;
    };
}
export declare class WPCafeClient {
    private readonly baseUrl;
    private readonly authHeader;
    private nonce;
    private nonceExpiresAt;
    private bridgeAvailable;
    private bridgeChecked;
    constructor({ siteUrl, username, applicationPassword }: ClientOptions);
    /**
     * Attempt to fetch a wp_rest nonce from the companion bridge plugin.
     * Returns true on success, false when the bridge is not installed (404).
     * Throws on auth failures or network errors.
     */
    fetchNonce(): Promise<boolean>;
    private ensureNonce;
    private buildUrl;
    private request;
    get<T>(path: string, params?: Record<string, string | number | boolean | undefined | null>, needsNonce?: boolean): Promise<T>;
    post<T>(path: string, body: unknown): Promise<T>;
    put<T>(path: string, body: unknown, needsNonce?: boolean): Promise<T>;
    delete<T>(path: string, body?: unknown): Promise<T>;
}
