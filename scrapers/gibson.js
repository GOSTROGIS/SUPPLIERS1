"use strict";
/* Gibson Electrical Supply: BFS /store/category/, collect /store/product/.
   Public prices $0.00 -> null. */
const { fetchText, writeItems, loadAllItems, unescapeHtml } = require("./lib");
const ID = "gibson-electrical-supply";
const BASE = "https://gibson.supply";
function links(html, kind) {
  return [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    .map((u) => u.startsWith("http") ? new URL(u).pathname : u)
    .filter((u) => u.startsWith(kind) && !u.includes("search")))];
}
async function main() {
  const items = loadAllItems(ID);
  const seed = "/store/category/lights/";
  const seenCat = new Set([seed]), queue = [seed], products = new Map();
  while (queue.length) {
    const batch = queue.splice(0, 8);
    const pages = await Promise.allSettled(batch.map((u) => fetchText(BASE + u, { signal: AbortSignal.timeout(30000) })));
    pages.forEach((r, i) => {
      if (r.status !== "fulfilled") { console.log("cat fail", batch[i]); return; }
      for (const u of links(r.value, "/store/category/")) if (!seenCat.has(u)) { seenCat.add(u); queue.push(u); }
      for (const u of links(r.value, "/store/product/")) if (!products.has(u)) products.set(u, batch[i].split("/")[3]);
    });
    console.log("cats", seenCat.size, "queue", queue.length, "products", products.size);
  }
  console.log("total products:", products.size);
  const urls = [...products.keys()];
  let ok = 0, fail = 0;
  for (let i = 0; i < urls.length; i += 8) {
    const res = await Promise.allSettled(urls.slice(i, i + 8).map(async (u) => {
      const html = await fetchText(BASE + u, { signal: AbortSignal.timeout(30000) });
      const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1];
      const model = (html.match(/Model:\s*([^<]+)</) || [])[1];
      const slug = u.replace(/\/$/, "").split("/").pop();
      const img = (html.match(/<img[^>]+src="([^"]+)"/) || [])[1];
      return { sku: model ? model.trim() : slug, name: title ? unescapeHtml(title).trim() : slug, brand: null, unit: "ea", price: null, currency: "CAD", stock: "", image: img ? (img.startsWith("http") ? img : BASE + img) : null, url: BASE + u, category: products.get(u) || null };
    }));
    console.log("batch", i, "ok", ok, "fail", fail);
    for (const r of res) { if (r.status === "fulfilled" && r.value) { items.push(r.value); ok++; } else fail++; }
  }
  console.log("ok", ok, "fail", fail);
  writeItems(ID, items, "Catalogue crawl, public prices $0.00");
}
main().catch((e) => { console.error(e); process.exit(1); });
