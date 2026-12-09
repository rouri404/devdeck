import { randomBytes } from "node:crypto";
import type { Notifier } from "./service";

const REST = "https://rest.ably.io";
export const ablyChannel = (matchId: string) => `devdeck:match:${matchId}`;
export const fxChannel = (matchId: string) => `${ablyChannel(matchId)}:fx`;
const SERVER_ID = Buffer.from("devdeck").toString("base64");
const auth = (key: string) => "Basic " + Buffer.from(key).toString("base64");

export function ablyNotifier(apiKey: string, fetcher: typeof fetch = fetch): Notifier {
  return {
    async changed(id, version) {
      try {
        const res = await fetcher(`${REST}/channels/${encodeURIComponent(ablyChannel(id))}/messages`, {
          method: "POST",
          headers: { Authorization: auth(apiKey), "Content-Type": "application/json", "X-Ably-ClientId": SERVER_ID },
          body: JSON.stringify({ name: "changed", data: { version } }),
          signal: AbortSignal.timeout(3000),
        });
        if (!res.ok) console.error("ably respondeu", res.status, res.headers.get("x-ably-errorcode"), res.headers.get("x-ably-errormessage"));
      } catch (e) {
        console.error("ably fora do ar", e);
      }
    },
  };
}

export async function ablyToken(apiKey: string, login: string | null, matchId: string, fetcher: typeof fetch = fetch) {
  const keyName = apiKey.split(":")[0];
  const res = await fetcher(`${REST}/keys/${keyName}/requestToken`, {
    method: "POST",
    headers: { Authorization: auth(apiKey), "Content-Type": "application/json" },
    body: JSON.stringify({
      keyName,
      // O Ably recusa o stream de cliente sem id; ":" não existe em login do GitHub.
      clientId: login ?? `visitante:${randomBytes(6).toString("hex")}`,
      ttl: 3_600_000,
      timestamp: Date.now(),
      capability: JSON.stringify({ [ablyChannel(matchId)]: ["subscribe"], [fxChannel(matchId)]: login ? ["publish", "subscribe"] : ["subscribe"] }),
    }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`ably token ${res.status}`);
  const t = (await res.json()) as { token: string; expires: number };
  return { token: t.token, expires: t.expires };
}
