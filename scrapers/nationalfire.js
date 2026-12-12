"use strict";
/* National Fire Equipment: BFS the /catalog/ hierarchy, collect /product/ pages.
   Informational catalogue, no SKU/price published -> sku = slug, price null. */
const { fetchText, writeItems, loadAllItems, unescapeHtml } = require("./lib");
const ID = "national-fire-equipment-ltd";
const BASE = "https://www.nationalfire.com";
function links(html, kind) {
  return [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((u) => u.startsWith(kind)))];
}
async function main() {
  const items = loadAllItems(ID);
  const seenCat = new Set(["/catalog/"]), queue = ["/catalog/"], products = new Map();
  while (queue.length) {
    const batch = queue.splice(0, 10);
    const pages = await Promise.allSettled(batch.map((u) => fetchText(BASE + u)));
    pages.forEach((r, i) => {
      if (r.status !== "fulfilled") { console.log("cat fail", batch[i]); return; }
      for (const u of links(r.value, "/catalog/")) if (!seenCat.has(u)) { seenCat.add(u); queue.push(u); }
      for (const u of links(r.value, "/product/")) {
        const parts = u.replace(/\/$/, "").split("/");
        if (!products.has(u)) products.set(u, parts.slice(2, -1).join(" / "));
      }
    });
    console.log("cats", seenCat.size, "queue", queue.length, "products", products.size);
  }
  console.log("total products:", products.size);
  const urls = [...products.keys()];
  let ok = 0, fail = 0;
  for (let i = 0; i < urls.length; i += 10) {
    const res = await Promise.allSettled(urls.slice(i, i + 10).map(async (u) => {
      const html = await fetchText(BASE + u);
      if (/Error 404/.test(html)) return null;
      const h = (html.match(/<h[12][^>]*>([^<]+)<\/h[12]>/) || [])[1];
      const slug = u.replace(/\/$/, "").split("/").pop();
      const name = h ? unescapeHtml(h).trim() : slug.replace(/-/g, " ").toUpperCase();
      const img = (html.match(/<img[^>]+src="(\/media\/[^"]+)"/) || [])[1];
      return { sku: slug, name, brand: null, unit: "ea", price: null, currency: "CAD", stock: "", image: img ? BASE + img : null, url: BASE + u, category: products.get(u) || null };
    }));
    for (const r of res) { if (r.status === "fulfilled" && r.value) { items.push(r.value); ok++; } else fail++; }
  }
  console.log("ok", ok, "fail/404", fail);
  writeItems(ID, items, "Catalogue crawl, no published prices");
}
main().catch((e) => { console.error(e); process.exit(1); });
