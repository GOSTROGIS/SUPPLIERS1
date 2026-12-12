"use strict";
/* Commercial Lighting Products Ltd (Delta/Victoria BC) — Webflow catalogue.
   Sitemap lists /product/<slug>; each page carries schema.org Product
   JSON-LD with sku/brand/category/image. Prices publish $0.00, so null. */
const { fetchText, writeItems, loadAllItems, unescapeHtml } = require("./lib");
const ID = "commercial-lighting-products-ltd";
const BASE = "https://www.comlight.com";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function main() {
  const items = loadAllItems(ID);
  const sm = await fetchText(BASE + "/sitemap.xml");
  const urls = [...sm.matchAll(/<loc>([^<]*\/product\/[^<]+)<\/loc>/g)].map((m) => m[1]);
  console.log("product urls:", urls.length);
  let ok = 0, fail = 0;
  for (const url of urls) {
    try {
      const html = await fetchText(url);
      const m = html.match(/application\/ld\+json[^>]*>([\s\S]*?)<\/script>/);
      if (!m) { fail++; continue; }
      const d = JSON.parse(m[1].replace(/&amp;/g, "&").replace(/[\u0000-\u001f]/g, " "));
      const price = d.offers ? parseFloat(String(d.offers.price).replace(/[^0-9.]/g, "")) : NaN;
      items.push({
        sku: d.sku || url.split("/product/")[1],
        name: unescapeHtml(d.name),
        brand: (d.brand && d.brand.name) || null,
        unit: "ea",
        price: Number.isFinite(price) && price > 0 ? price : null,
        currency: "CAD",
        stock: d.offers && /InStock/.test(d.offers.availability || "") ? "available" : "",
        image: (d.image && d.image.url) || null,
        url,
        category: d.category || null,
      });
      ok++;
    } catch (e) { fail++; console.log("fail", url, e.message); }
    if ((ok + fail) % 100 === 0) console.log(ok + fail, "/", urls.length);
    await sleep(120);
  }
  console.log("ok", ok, "fail", fail);
  writeItems(ID, items, "Webflow sitemap + JSON-LD, prices publish 0.00 so null");
}
main().catch((e) => { console.error(e); process.exit(1); });
