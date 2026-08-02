import { deletePriceAlertByToken } from "@/lib/configurator/price-history";

export async function GET(request: Request) {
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
