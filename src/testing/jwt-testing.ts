function base64Url(value: object) {
  return btoa(JSON.stringify(value)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function createJwt(payload: Record<string, unknown>) {
  return `${base64Url({ alg: "HS256", typ: "JWT" })}.${base64Url(payload)}.signature`;
}

export function createJwtExpiringIn(seconds: number) {
  return createJwt({ sub: "1", exp: Math.floor(Date.now() / 1000) + seconds });
}
