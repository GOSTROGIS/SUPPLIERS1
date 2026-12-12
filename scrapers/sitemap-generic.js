"use strict";
/* Generic sitemap product-page scraper:
   node scrapers/sitemap-generic.js <supplier-id> <sitemap-url> <url-contains> <title-suffix>
   Name from <title> minus suffix, sku = URL slug, image = og:image/thumbnailUrl.
   Prices are not published on these brochure catalogues -> null. */
const { fetchText, writeItems, loadAllItems, unescapeHtml } = require("./lib");
const [ID, SITEMAP, CONTAINS, SUFFIX] = process.argv.slice(2);
if (!ID || !SITEMAP || !CONTAINS) { console.error("usage: sitemap-generic.js <id> <sitemap> <contains> [title-suffix]"); process.exit(1); }
async function one(url) {
  const html = await fetchText(url);
  let name = (html.match(/<title>([^<]+)<\/title>/) || [])[1];
  if (!name) return null;
  name = unescapeHtml(name);
  if (SUFFIX && name.endsWith(SUFFIX)) name = name.slice(0, -SUFFIX.length).trim();
  const img = (html.match(/property="og:image" content="([^"]+)"/) || html.match(/"thumbnailUrl":"([^"]+)"/) || [])[1];
  const slug = url.replace(/\/$/, "").split("/").pop();
  return { sku: slug, name, brand: null, unit: "ea", price: null, currency: "CAD", stock: "", image: img ? img.replace(/\\\//g, "/") : null, url, category: null };
}
async function main() {
  const items = loadAllItems(ID);
  const sm = await fetchText(SITEMAP);
  const urls = [...new Set([...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.includes(CONTAINS)))];
  console.log("product urls:", urls.length);
  let ok = 0, fail = 0;
  for (let i = 0; i < urls.length; i += 12) {
    const res = await Promise.allSettled(urls.slice(i, i + 12).map(one));
    for (const r of res) { if (r.status === "fulfilled" && r.value) { items.push(r.value); ok++; } else fail++; }
    if ((i / 12) % 20 === 0) console.log(i + 12, "/", urls.length, "ok", ok, "fail", fail);
  }
  console.log("ok", ok, "fail", fail);
  writeItems(ID, items, "Sitemap product pages, no published prices");
}
main().catch((e) => { console.error(e); process.exit(1); });
