import type {Page} from "./store";

export type InventoryRow={variantId:string;productId:string;sku:string;nameEn:string;nameAr:string;stock:number;active:boolean;published:boolean};
export type InventoryView="active"|"low"|"inactive";
export const LOW_STOCK_LIMIT=5;
export const INVENTORY_KEY="inventory/index";
export const INVENTORY_ROUTE="/admin/inventory";
export const inventoryVariantHref=(productId:string,variantId:string)=>`${INVENTORY_ROUTE}/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}`;

// Read the inventory index before classifying or paginating it. The API sorts
// by stock, so deduplicate by variant ID, never by product name or SKU text.
export async function readOfficeInventory(load:(page:number)=>Promise<Page<InventoryRow>>){
  const first=await load(1);
  const rows=new Map(first.data.map(row=>[row.variantId,row]));
  for(let start=2;start<=first.totalPages;start+=4){
    const pages=await Promise.all(Array.from({length:Math.min(4,first.totalPages-start+1)},(_,i)=>load(start+i)));
    for(const page of pages)for(const row of page.data)rows.set(row.variantId,row);
  }
  return [...rows.values()];
}

export function officeInventoryPage(rows:readonly InventoryRow[],view:InventoryView,query:string,page:number,pageSize:number):Page<InventoryRow>{
  const term=query.trim().toLocaleLowerCase();
  const filtered=rows.filter(row=>{
    const active=row.active&&row.published;
    const matchView=view==="inactive"?!active:active&&(view!=="low"||row.stock<=LOW_STOCK_LIMIT);
    return matchView&&(!term||[row.nameAr,row.nameEn,row.sku].some(value=>value.toLocaleLowerCase().includes(term)));
  });
  const totalCount=filtered.length,totalPages=Math.max(1,Math.ceil(totalCount/pageSize));
  const pageNumber=Math.min(totalPages,Math.max(1,page)),start=(pageNumber-1)*pageSize;
  return {data:filtered.slice(start,start+pageSize),totalCount,totalPages,pageNumber,pageSize};
}
