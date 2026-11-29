import type {Product} from './store';
/** Preserve curated presentation; never invent operational prices, inventory or purchasable IDs. */
export function mergeCatalogInventory(publishedProducts:Product[],live:Product[]):Product[]{
 return publishedProducts.map(product=>{
  const current=live.find(row=>row.id===product.id);
  const imported=current?.slug===product.slug&&current?.nameEn===product.nameEn;
  const variants=product.variants.map(variant=>{
   const actual=current?.variants.find(row=>row.sizeMl===variant.sizeMl&&row.format===variant.format);
   // Before the approved backend import, old Naxos prices/stock must not be sold as the new catalogue.
   return imported&&actual?{...variant,id:actual.id,priceMinor:actual.priceMinor,compareAtMinor:actual.compareAtMinor,inStock:actual.inStock}:{...variant,inStock:false};
  });
  return {...product,inventoryStatus:imported?"ready" as const:"unavailable" as const,
   inStock:(current?.inStock??true)&&variants.some(v=>v.inStock),variants};
 });
}
