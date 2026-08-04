import { deletePriceAlertByToken } from "@/lib/configurator/price-history";

async function unsubscribe(request: Request): Promise<Response> {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const removed = token ? await deletePriceAlertByToken(token) : false;
  const message = removed
    ? "You're no longer watching this product. — TrophySim"
    : "That link has already been used or has expired. — TrophySim";
  return new Response(message, {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export async function GET(request: Request) {
  return unsubscribe(request);
}

/** RFC 8058 one-click unsubscribe (List-Unsubscribe-Post) — mail clients POST here. */
export async function POST(request: Request) {
  return unsubscribe(request);
}
