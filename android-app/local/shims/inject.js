/* Variables globales de Node absentes d'un service worker : Buffer (avec l'encodage base64url) et process. */
import { Buffer as RawBuffer } from "buffer";
const B = RawBuffer, ts = B.prototype.toString, from = B.from;
B.prototype.toString = function (enc, a, b) { return enc === "base64url" ? ts.call(this, "base64", a, b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : ts.call(this, enc, a, b); };
B.from = function (v, enc, len) { if (enc === "base64url") { v = String(v).replace(/-/g, "+").replace(/_/g, "/"); enc = "base64"; } return from.call(B, v, enc, len); };
export const Buffer = B;
export const process = { env: { LOCAL_APP: "1" }, platform: "browser", cwd: () => "/", argv: [], on() {}, nextTick: (f, ...a) => queueMicrotask(() => f(...a)), hrtime: () => [0, 0], versions: {} };
