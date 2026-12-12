"use strict";
// Sinclair Supply (Billtrust). BFS shop depts from top category pages, 60/page.
const { writeItems, loadAllItems, fetchText } = require("./lib");
const ID = "sinclair-supply-ltd";
const BASE = "https://www.sinclairsupply.ca";
const TOPS = ["Controls/dept-2B4","HVAC-Equipment/dept-29P","HVAC-OEM-Parts/dept-29S","Hydronics/dept-29Y","Motors/dept-2A2","Refrigeration/dept-2A8","Sheet-Metal/dept-5PP","Supplies/dept-2AK","Tools/dept-2AR","Ventilation/dept-2BH"];
const decode = s => s.replace(/&quot;/g,'"').replace(/&amp;/g,"&").replace(/&#39;/g,"'").trim();
(async () => {
  const shop = new Map(); // dept code -> path
  const queue = TOPS.map(t => "catalog/products/" + t);
  const visited = new Set();
  while (queue.length) {
    const path = queue.shift();
    if (visited.has(path)) continue;
    visited.add(path);
    let html;
    try { html = await fetchText(BASE + "/" + path, { signal: AbortSignal.timeout(60000) }); }
    catch (e) { console.log("cat fail", path, e.message); continue; }
    for (const m of html.matchAll(/catalog\/shop\/([A-Za-z0-9/_-]+)\/dept-([A-Za-z0-9]+)/g))
      if (!shop.has(m[2])) shop.set(m[2], `catalog/shop/${m[1]}/dept-${m[2]}`);
    for (const m of html.matchAll(/catalog\/products\/([A-Za-z0-9/_-]+)\/dept-([A-Za-z0-9]+)/g)) {
      const p = `catalog/products/${m[1]}/dept-${m[2]}`;
      if (!visited.has(p)) queue.push(p);
    }
  }
  console.log("shop depts", shop.size);
  const items = loadAllItems(ID);
  for (const [code, path] of shop) {
    const cat = path.split("/")[2];
    let page = 1;
    while (true) {
      const url = `${BASE}/${path}?itemsperpage=60&pagenum=${page}`;
      let html;
      try { html = await fetchText(url, { signal: AbortSignal.timeout(60000) }); }
      catch (e) { console.log("fail", path, page, e.message); break; }
      const re = /href="buy\/product\/([^"/]+)\/(\d+)[^"]*"\s+title="([^"]*)"/g;
      let m, found = 0; const seenPage = new Set();
      while ((m = re.exec(html))) {
        if (seenPage.has(m[2])) continue;
        seenPage.add(m[2]); found++;
        items.push({ sku: m[1].split("-")[0], name: decode(m[3]), brand: null, unit: "ea",
          price: null, currency: "CAD", stock: "", image: null,
          url: `${BASE}/catalog/buy/product/${m[1]}/${m[2]}`, category: cat });
      }
      console.log(path, "page", page, "found", found, "items", items.length);
      if (found < 60 || page > 200) break;
      page++;
    }
    writeItems(ID, items, "Billtrust BFS shop depts 60/page, prices login-walled");
  }
  writeItems(ID, items, "Billtrust BFS shop depts 60/page, prices login-walled");
})().catch(e => { console.error(e); process.exit(1); });
