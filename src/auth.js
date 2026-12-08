import { createAuthClient } from "@neon/auth";
const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
export const authClient = authUrl && !authUrl.includes("PASTE_YOUR")
  ? createAuthClient(authUrl)
  : null;