import assert from "node:assert/strict";
import {LOW_STOCK_LIMIT,inventoryVariantHref,officeInventoryPage,readOfficeInventory} from "../lib/office-inventory.ts";

const row=(variantId,stock,active=true,published=true)=>({variantId,stock,active,published,productId:"one-perfume",sku:"SIYAG-"+variantId,nameEn:"Amber",nameAr:"عنبر"});
const regular=row("30ML",12),low=row("50ML",LOW_STOCK_LIMIT),soldOut=row("100ML",0),stopped=row("2ML",0,false),draft=row("10ML",2,true,false);
const calls=[];
const rows=await readOfficeInventory(async page=>{
  calls.push(page);
  return {data:page===1?[regular,stopped,draft]:[low,soldOut,regular],totalCount:6,totalPages:2,pageNumber:page,pageSize:3};
});
const page=(view,query="",number=1,size=20)=>officeInventoryPage(rows,view,query,number,size);
const variants=(result)=>result.data.map(row=>row.variantId);
assert.deepEqual(calls,[1,2]);
assert.equal(rows.length,5);
assert.deepEqual(variants(page("active")),["30ML","50ML","100ML"]);
assert.deepEqual(variants(page("low")),["50ML","100ML"]);
assert.deepEqual(variants(page("inactive")),["2ML","10ML"]);
assert.deepEqual(variants(page("active"," siyag-50ml ")),["50ML"]);
assert.equal(page("low","عنبر").totalCount,2);
assert.equal(page("active","not-found").totalCount,0);
assert.deepEqual(variants(page("active","",9,2)),["100ML"]);
assert.equal(page("active","",9,2).pageNumber,2);
assert.equal(inventoryVariantHref("product","v/50"),"/admin/inventory/product/variants/v%2F50");
console.log("SIYAG inventory tabs, deduplication, active low stock, search and pagination passed");
