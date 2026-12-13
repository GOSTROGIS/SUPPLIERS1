"use strict";
// Bartle & Gibson Optimizely Spire API /api/v1/products, 64/page, prices gated (0).
const { writeItems, loadAllItems } = require("./lib");
const ID = "bartle-gibson-co-ltd";
const BASE = "https://www.bartlegibson.com";
async function page(n) {
  for (let i = 0; i < 5; i++) {
    try {
      const r = await fetch(`${BASE}/api/v1/products?page=${n}&pageSize=64`,
        { headers: { "user-agent": "Mozilla/5.0 Chrome/120" }, signal: AbortSignal.timeout(60000) });
      return await r.json();
    } catch (e) { await new Promise(s => setTimeout(s, 3000)); }
  }
  throw new Error("page " + n);
}
(async () => {
  const all = loadAllItems(ID);
  const first = await page(1);
  const total = first.pagination.totalItemCount, pages = first.pagination.numberOfPages;
  console.log("total", total, "pages", pages);
  const add = ps => { for (const p of ps) all.push({
    sku: p.erpNumber || p.sku, name: p.name, brand: p.brand?.name || null,
    unit: (p.unitOfMeasure || "ea").toLowerCase(), price: null, currency: "CAD", stock: "",
    image: p.mediumImagePath || null, url: BASE + (p.productDetailUrl || "/Catalog/" + p.urlSegment),
    category: null, mpn: p.manufacturerItem || null }); };
  add(first.products);
  let next = 2, done = 1;
  async function worker() {
    while (next <= pages) {
      const n = next++;
      const j = await page(n);
      add(j.products || []);
      if (++done % 100 === 0) { console.log("pages", done, "/", pages, "items", all.length); writeItems(ID, all, "Spire API 64/page prices gated"); }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  writeItems(ID, all, "Spire API 64/page prices gated");
  console.log("ALL DONE", all.length);
})().catch(e => { console.error(e); process.exit(1); });
