"use strict";
/* Generic WooCommerce Store API scraper: node scrapers/woo-generic.js <supplier-id> <base-url>
   Public /wp-json/wc/store/v1/products; unpublished/zero price -> null. */
const { fetchJSON, writeItems, loadAllItems, unescapeHtml } = require("./lib");
const [ID, BASE] = [process.argv[2], (process.argv[3] || "").replace(/\/$/, "")];
if (!ID || !BASE) { console.error("usage: woo-generic.js <supplier-id> <base-url>"); process.exit(1); }
async function main() {
  const items = loadAllItems(ID);
  let page = 1, fetched = 0;
  for (;;) {
    const products = await fetchJSON(`${BASE}/wp-json/wc/store/v1/products?per_page=100&page=${page}`);
    if (!Array.isArray(products) || !products.length) break;
    for (const p of products) {
      const minor = p.prices ? p.prices.currency_minor_unit ?? 2 : 2;
      const raw = p.prices ? parseFloat(p.prices.price) : NaN;
      const price = Number.isFinite(raw) && raw > 0 ? raw / Math.pow(10, minor) : null;
      items.push({
        sku: p.sku || p.slug,
        name: unescapeHtml(p.name),
        brand: (p.brands && p.brands[0] && unescapeHtml(p.brands[0].name)) || null,
        unit: "ea", price, currency: "CAD",
        stock: p.is_in_stock ? "available" : "",
        image: (p.images && p.images[0] && p.images[0].src) || null,
        url: p.permalink,
        category: (p.categories || []).map((c) => unescapeHtml(c.name)).join(" / ") || null,
      });
      fetched++;
    }
    console.log(`page ${page}: ${products.length} products`);
    if (products.length < 100) break;
    page++;
  }
  console.log("fetched:", fetched);
  writeItems(ID, items, "WooCommerce Store API");
}
main().catch((e) => { console.error(e); process.exit(1); });
