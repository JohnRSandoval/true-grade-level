export function readOutclassEmailLink(hash: string) {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const type = params.get("type");
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  if ((type !== "invite" && type !== "recovery") || !accessToken || !refreshToken) return null;
  return { type, accessToken, refreshToken };
}
