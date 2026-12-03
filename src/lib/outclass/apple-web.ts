export const appleScript = "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";
const clientId = process.env.NEXT_PUBLIC_OUTCLASS_APPLE_WEB_CLIENT_ID;
const redirectURI = process.env.NEXT_PUBLIC_OUTCLASS_APPLE_WEB_REDIRECT_URI;
export const appleWebConfigured = Boolean(clientId && redirectURI);

type AppleAuth = {
  init(options: { clientId: string; redirectURI: string; state: string; nonce?: string; scope?: string; usePopup: boolean }): void;
  signIn(): Promise<{ authorization: { code: string; state: string; id_token: string } }>;
};

export async function authorizeApple(nonce?: string) {
  const auth = (window as Window & { AppleID?: { auth: AppleAuth } }).AppleID?.auth;
  if (!auth || !clientId || !redirectURI) throw new Error("Apple verification is unavailable in this browser.");
  const state = crypto.randomUUID();
  auth.init({ clientId, redirectURI, state, ...(nonce && { nonce, scope: "email" }), usePopup: true });
  const { authorization } = await auth.signIn();
  if (authorization.state !== state || !authorization.code) throw new Error("Apple verification was interrupted.");
  return authorization;
}
