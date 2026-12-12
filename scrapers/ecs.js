"use strict";
/* ECS Electrical Cable Supply (Richmond/Victoria BC) — public catalogue,
   public CAD prices per MT/EA. Sitemap EN /products/<cat>/<slug>. */
const { fetchText, writeItems, loadAllItems, unescapeHtml } = require("./lib");
const ID = "ecs-electrical-cable-supply";
const BASE = "https://www.ecswire.com";
async function one(url) {
  const html = await fetchText(url);
  const name = (html.match(/<h2 class="font-weight-normal">([^<]+)<\/h2>/) || [])[1];
  const sku = (html.match(/<div class="partNumber"><span>Part #:<\/span>\s*([^<]+)<\/div>/) || [])[1];
  if (!name || !sku) return null;
  const pm = html.match(/<h2 class="text-darkCharcoal">CAD\$([0-9,]+\.[0-9]+)<\/h2>\s*<p[^>]*>per ([A-Z]+)<\/p>/);
  const cat = (html.match(/mb-item"><a href="\/products\/[^"]+">([^<]+)<\/a>/) || [])[1];
  const img = (html.match(/<img[^>]+class="[^"]*product[^"]*"[^>]+src="([^"]+)"/i) || [])[1];
  return {
    sku: sku.trim(), name: unescapeHtml(name), brand: null,
    unit: pm ? pm[2].toLowerCase() : "ea",
    price: pm ? parseFloat(pm[1].replace(/,/g, "")) : null,
    currency: "CAD", stock: "", image: img ? new URL(img, BASE).href : null,
    url, category: cat ? unescapeHtml(cat) : null,
  };
}
async function main() {
  const items = loadAllItems(ID);
  const sm = await fetchText(BASE + "/sitemap.xml");
  const urls = [...new Set([...sm.matchAll(/<loc>(https:\/\/www\.ecswire\.com\/products\/[^<]+\/[^<]+)<\/loc>/g)].map((m) => m[1]))];
  console.log("product urls:", urls.length);
  let ok = 0, fail = 0;
  for (let i = 0; i < urls.length; i += 8) {
    const batch = urls.slice(i, i + 8);
    const res = await Promise.allSettled(batch.map(one));
    for (const r of res) {
      if (r.status === "fulfilled" && r.value) { items.push(r.value); ok++; }
      else fail++;
    }
    if ((i / 8) % 25 === 0) console.log(i + batch.length, "/", urls.length, "ok", ok, "fail", fail);
  }
  console.log("ok", ok, "fail", fail);
  writeItems(ID, items, "Public catalogue, public CAD prices per MT/EA");
}
main().catch((e) => { console.error(e); process.exit(1); });
