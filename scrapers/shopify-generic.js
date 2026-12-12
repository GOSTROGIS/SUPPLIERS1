"use strict";
/* Generic Shopify catalogue scraper: node scrapers/shopify-generic.js <supplier-id> <base-url>
   Public /products.json; price 0.00 publishes as null, never 0. */
const { fetchJSON, writeItems, loadAllItems } = require("./lib");
const [ID, BASE] = [process.argv[2], (process.argv[3] || "").replace(/\/$/, "")];
if (!ID || !BASE) { console.error("usage: shopify-generic.js <supplier-id> <base-url>"); process.exit(1); }
async function main() {
  const items = loadAllItems(ID);
  let page = 1, fetched = 0;
  for (;;) {
    const d = await fetchJSON(`${BASE}/products.json?limit=250&page=${page}`);
    const products = d.products || [];
    if (!products.length) break;
    for (const p of products) {
      const img = p.images && p.images[0] ? p.images[0].src : null;
      const cat = (p.tags && p.tags.length ? p.tags.join(" / ") : p.product_type) || null;
      for (const v of p.variants || [{}]) {
        const price = parseFloat(v.price);
        items.push({
          sku: v.sku || p.handle,
          name: p.title + (v.title && v.title !== "Default Title" ? " — " + v.title : ""),
          brand: p.vendor || null, unit: "ea",
          price: Number.isFinite(price) && price > 0 ? price : null,
          currency: "CAD", stock: v.available ? "available" : "",
          image: (v.featured_image && v.featured_image.src) || img,
          url: `${BASE}/products/${p.handle}`, category: cat,
        });
        fetched++;
      }
    }
    console.log(`page ${page}: ${products.length} products`);
    if (products.length < 250) break;
    page++;
  }
  console.log("fetched variants:", fetched);
  writeItems(ID, items, "Shopify /products.json");
}
main().catch((e) => { console.error(e); process.exit(1); });
