"use strict";
// ADI Global Canada via public Coveo Commerce API (token /api/v2/coveotoken).
// Result cap ~5000/query: drill category -> sub_category -> brand facets.
const { writeItems, loadAllItems } = require("./lib");
const ID = "adi-global-distribution-inc";
const BASE = "https://www.en.adiglobaldistribution.ca";
let tok, org;
async function api(facets, page, perPage) {
  const body = { query: "", page, perPage, currency: "CAD", language: "en", country: "CA",
    context: { language: "en", country: "CA", currency: "CAD", view: { url: BASE + "/search" } },
    trackingId: "adi_ca", clientId: "adi-harvest",
    facets: facets.map(f => ({ facetId: f.field, field: f.field, type: "regular", numberOfValues: 500,
      ...(f.value ? { values: [{ value: f.value, state: "selected" }] } : {}) })) };
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`https://${org}.org.coveo.com/rest/organizations/${org}/commerce/v2/search`,
        { method: "POST", headers: { Authorization: "Bearer " + tok.token, "content-type": "application/json" },
          body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
      return await r.json();
    } catch (e) { console.log("retry", e.message); await new Promise(s => setTimeout(s, 3000)); }
  }
  throw new Error("api fail");
}
const items = () => loadAllItems(ID);
let all = [];
function addProducts(products) {
  for (const p of products) {
    const a = p.additionalFields || {};
    const sku = (a.ec_canonical_url || "").replace("/product/", "") || a.ec_url_segment || p.ec_product_id;
    all.push({ sku, name: p.ec_name || a.ec_product_name, brand: p.ec_brand || null,
      unit: (a.ec_unit_measure || "ea").toLowerCase(), price: p.ec_price > 0 ? p.ec_price : null,
      currency: "CAD", stock: "", image: a.mediumimagepath || null,
      url: BASE + (a.ec_canonical_url || "/product/" + sku),
      category: (p.ec_category || [])[0] || null, mpn: a.ec_model_number || null });
  }
}
async function harvest(facets, label) {
  const first = await api(facets, 0, 1000);
  const total = first.pagination?.totalEntries ?? 0;
  console.log(label, "total", total);
  if (total > 4500) {
    const drillField = facets.length === 1 ? "ec_sub_category" : "ec_brand";
    const body = { query: "", currency: "CAD", language: "en", country: "CA",
      context: { language: "en", country: "CA", currency: "CAD", view: { url: BASE + "/search" } },
      trackingId: "adi_ca", clientId: "adi-harvest", facetId: drillField, numberOfValues: 500,
      facets: facets.map(f => ({ facetId: f.field, field: f.field, type: "regular",
        values: [{ value: f.value, state: "selected" }] })) };
    const r = await fetch(`https://${org}.org.coveo.com/rest/organizations/${org}/commerce/v2/facet`,
      { method: "POST", headers: { Authorization: "Bearer " + tok.token, "content-type": "application/json" },
        body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
    const j = await r.json();
    const vals = j.values || [];
    console.log(label, "drill", drillField, vals.length, "sum", vals.reduce((s, v) => s + v.count, 0));
    for (const v of vals) await harvest([...facets, { field: drillField, value: v.rawValue }], label + " > " + v.rawValue);
    return;
  }
  addProducts(first.products || []);
  for (let page = 1; page * 1000 < total; page++) {
    const j = await api(facets, page, 1000);
    addProducts(j.products || []);
  }
  writeItems(ID, all, "Coveo Commerce API public, list prices");
  console.log(label, "done items", all.length);
}
(async () => {
  tok = await (await fetch(BASE + "/api/v2/coveotoken", { headers: { "user-agent": "Mozilla/5.0 Chrome/120" }, signal: AbortSignal.timeout(30000) })).json();
  org = tok.coveoOrgId;
  all = items();
  const cats = ["Video Surveillance","Fire","Access Control","Intrusion","Wire & Cable","Data Comm & Networking","Pro AV","Residential AV","Communications","Tools & Hardware","Batteries & Power Supplies","Smart Home"];
  for (const c of cats) await harvest([{ field: "ec_category_name", value: c }], c);
  writeItems(ID, all, "Coveo Commerce API public, list prices");
  console.log("ALL DONE", all.length);
})().catch(e => { console.error(e); process.exit(1); });
