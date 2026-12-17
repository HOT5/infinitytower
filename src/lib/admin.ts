/**
 * Dev-only admin gate (owner request — grant console in Settings).
 *
 * Double trust boundary: the build-time `import.meta.env.DEV` flag (Vite
 * replaces it with `false` in production builds, so the panel is never
 * rendered there) AND a runtime localhost hostname check. Both must hold —
 * a production build never shows or accepts grants, even when served from
 * localhost. The store dispatch guard (src/state/store.ts) re-checks this
 * flag before reducing any `adminGrant` action.
 */
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const ADMIN_ENABLED =
  import.meta.env.DEV && LOCAL_HOSTNAMES.has(window.location.hostname);