"use strict";
/* Brite-Lite: Magento GraphQL by category. Public prices; 0 = unpublished -> null. */
const { fetchJSON, writeItems, loadAllItems } = require("./lib");
const ID = "brite-lite";
const CATS = [["led-lamps",8],["led-fixtures",21],["wiring-devices",10],["electrical-boxes",9],["fuses",23],["emt-couplings-connectors",263],["ev-chargers",233],["lamps",6],["ballasts",16],["smoke-alarms",14],["emergency-lighting",18],["distribution",11],["batteries",7],["led-fireplaces",28],["non-led-fixtures",22],["led-smart-wifi-products",235],["ventilation-fans",15],["wiring-accessories",19],["pipe",13],["surge-protection-devices",29]];
const q = (id, page) => "https://www.brite-lite.com/graphql?query=" + encodeURIComponent(`{products(filter:{category_id:{eq:"${id}"}},pageSize:50,currentPage:${page},sort:{name:ASC}){total_count items{name sku canonical_url manufacturer image{url} price_range{minimum_price{final_price{value}}}}}}`);
async function main() {
  const items = loadAllItems(ID);
  const meta = await fetchJSON("https://www.brite-lite.com/graphql?query=" + encodeURIComponent('{customAttributeMetadata(attributes:[{attribute_code:"manufacturer",entity_type:"catalog_product"}]){items{attribute_options{label value}}}}'));
  const brands = {};
  for (const o of meta.data.customAttributeMetadata.items[0].attribute_options) brands[o.value] = o.label.trim();
  for (const [slug, id] of CATS) {
    let page = 1, got = 0, total = Infinity;
    while (got < total) {
      const d = await fetchJSON(q(id, page));
      const p = d.data.products; total = p.total_count;
      for (const it of p.items) {
        const price = it.price_range?.minimum_price?.final_price?.value;
        items.push({ sku: it.sku, name: (it.name || "").trim(), brand: brands[it.manufacturer] || null, unit: "ea", price: price > 0 ? price : null, currency: "CAD", stock: "", image: it.image?.url || null, url: `https://www.brite-lite.com/${slug}/${it.canonical_url}`, category: slug });
        got++;
      }
      page++;
      if (!p.items.length) break;
    }
    console.log(slug, got, "/", total);
  }
  writeItems(ID, items, "Magento GraphQL, public prices");
}
main().catch((e) => { console.error(e); process.exit(1); });
