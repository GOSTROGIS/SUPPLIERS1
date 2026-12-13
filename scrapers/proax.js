// Proax: public api-v2 products/list by id sweep, priced
const fs=require('fs');const lib=require('./lib.js');
const ID='proax-technologies-ltd';
const STATE='scrapers/state/proax.json';
let st={next:0};try{st=JSON.parse(fs.readFileSync(STATE))}catch(e){}
let items=[];try{items=lib.loadAllItems(ID)}catch(e){}
const seen=new Set(items.map(i=>i.sku));
async function batch(a){
 const ids=Array.from({length:1000},(_,i)=>a+i).join(',');
 for(let t=0;t<12;t++){try{
  const r=await fetch('https://proax.ca/api-v2/web/products/list?ids='+ids,{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131'},signal:AbortSignal.timeout(60000)});
  if(!r.ok)throw new Error(r.status);
  return (await r.json()).data||{};
 }catch(e){await lib.sleep(3000*(t+1))}}
 throw new Error('batch '+a+' failed');
}
(async()=>{
 const MAX=2600000,CONC=6;
 while(st.next<MAX){
  const starts=[];for(let k=0;k<CONC&&st.next+k*1000<MAX;k++)starts.push(st.next+k*1000);
  const datas=await Promise.all(starts.map(batch));
  let added=0;
  for(const d of datas)for(const v of Object.values(d)){
   if(!v.sku||seen.has(v.sku))continue;seen.add(v.sku);added++;
   const price=parseFloat(v.price);
   items.push({sku:v.sku,name:(v.short_description||v.name||v.sku).replace(/\s+/g,' ').trim(),brand:v.manufacturer_name||'n/a',unit:'ea',price:price>0?price:null,currency:'CAD',moq:null,packQty:v.packSize||null,stock:v.stock_total!=null?String(v.stock_total):'',image:v.image||null,url:'https://proax.ca/en/product/'+v.product_id+'/'+v.sku.toLowerCase(),category:'cat-'+v.category,mpn:v.mpn||'n/a'});
  }
  st.next+=starts.length*1000;
  fs.writeFileSync(STATE,JSON.stringify(st));
  if(st.next%60000===0||added>0&&st.next%30000===0){lib.writeItems(ID,items);console.log(st.next,items.length)}
 }
 lib.writeItems(ID,items);console.log('DONE',items.length);
})();
