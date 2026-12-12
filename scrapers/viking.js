"use strict";
// Viking SupplyNet (supplynet.com) Magento GraphQL, category 187 (Products).
// Prices login-walled -> null. Configurable variants expanded as items.
const { writeItems, loadAllItems, fetchJSON } = require("./lib");
const ID = "viking-supplynet";
const BASE = "https://www.supplynet.com";
async function gql(q) {
  const url = BASE + "/graphql?query=" + encodeURIComponent(q);
  const j = await fetchJSON(url);
  if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.data;
}
(async () => {
  const items = loadAllItems(ID);
  let page = 1, total = null, seen = 0;
  while (true) {
    const q = `{products(filter:{category_id:{eq:"187"}},pageSize:100,currentPage:${page},sort:{name:ASC}){total_count items{sku name url_key categories{name} ... on ConfigurableProduct{variants{product{sku name url_key}}}}}}`;
    const d = await gql(q);
    total = d.products.total_count;
    const rows = d.products.items;
    if (!rows.length) break;
    for (const p of rows) {
      seen++;
      const cats = (p.categories || []).map(c => c.name).filter(n => n !== "Brands" && n !== "Products");
      const cat = cats.length ? cats[cats.length - 1] : null;
      const brandCat = (p.categories || []).map(c => c.name);
      const push = (sku, name, urlKey) => items.push({
        sku, name, brand: null, unit: "ea", price: null, currency: "CAD",
        stock: "", image: null, url: `${BASE}/${urlKey}/`, category: cat,
      });
      if (p.variants && p.variants.length) {
        for (const v of p.variants) push(v.product.sku, v.product.name, v.product.url_key);
      } else {
        push(p.sku, p.name, p.url_key);
      }
    }
    console.log(`page ${page} seen ${seen}/${total} items ${items.length}`);
    if (seen >= total) break;
    page++;
  }
  writeItems(ID, items, "Magento GraphQL category 187, variants expanded, prices login-walled");
})().catch(e => { console.error(e); process.exit(1); });
