import {createCatalogLoader} from './catalog-loader';
import {homeCatalogPolicy} from './home-catalog';
import {mergeCatalogInventory} from './catalog-inventory';
import {publishedPage,publishedProducts} from './published-catalog';
import {defaultVariantImages} from './variant-image-defaults';
import {requestStore} from './server-store';
import {storefrontProduct,applyVariantImages,parseVariantImages,type VariantImages} from './catalog-experience';
import type {Product,Content,Cart} from './store';
import {unstable_cache} from 'next/cache';
import {productInspirations,type ProductInspiration} from './product-inspiration';
import {moodAnswersFromQuery,moodCatalogProducts,closestMoodProducts} from './fragrance-journeys';

const cachedCatalogPresentation=unstable_cache(async()=>{
 const response=await requestStore('/api/v1/store/content');
 if(!response.ok)throw new Error('Variant media unavailable');
 const rows=await response.json() as Content[];
 return {images:{...defaultVariantImages,...parseVariantImages(rows.filter(row=>row.slug.startsWith('variant-media-')))},inspirations:productInspirations(rows)};
},['store-catalog-presentation'],{revalidate:60,tags:['store-variant-media']});
export async function loadCatalogPresentation():Promise<{images:VariantImages;inspirations:Record<string,ProductInspiration>}>{
 try{return await cachedCatalogPresentation()}catch{return {images:{...defaultVariantImages},inspirations:{}}}
}
export async function loadVariantImages():Promise<VariantImages>{
 return (await loadCatalogPresentation()).images;
}
/** Sort the full matching result before slicing, so stocked products never hide on later pages. */
export async function catalogPage(query:URLSearchParams){
 const products=await livePublishedProducts(),answers=moodAnswersFromQuery(query);
 const exact=publishedPage(query,moodCatalogProducts(products,answers));
 if(exact.totalCount||!Object.keys(answers).length)return Response.json(exact,{headers:{'Cache-Control':'no-store'}});
 // Keep explicit catalogue filters, then relax only mood choices when no exact combination exists.
 const poolQuery=new URLSearchParams(query);poolQuery.set('pageNumber','1');poolQuery.set('pageSize','100');
 const pool=publishedPage(poolQuery,products).data;
 const alternatives=closestMoodProducts(pool,answers).map(match=>match.product);
 const page=publishedPage(query,alternatives);
 return Response.json({...page,moodFallback:page.totalCount>0},{headers:{'Cache-Control':'no-store'}});
}
export async function catalogProduct(response:Response){
 if(!response.ok)return response;
 const [raw,images]=await Promise.all([response.json() as Promise<Product>,loadVariantImages()]);
 const product=storefrontProduct(raw);
 if(!product.variants.length)return Response.json({detail:"Product not found."},{status:404});
 return Response.json(applyVariantImages(product,images),{headers:{'Cache-Control':'no-store'}});
}
export async function cartImages(response:Response){
 if(!response.ok||response.status===204)return response;
 const cart=await response.json() as Cart;
 const primaryImages=cart.lines.map(line=>publishedProducts.find(product=>product.variants.some(variant=>variant.id===line.variantId))?.images[0]);
 // Numbered catalogue lines already have their approved photo. Avoid an extra content request on every cart mutation.
 const images=primaryImages.some(image=>!image)?await loadVariantImages():{};
 return Response.json({...cart,lines:cart.lines.map((line,index)=>({...line,image:primaryImages[index]||images[line.variantId]||line.image}))},{headers:{'Cache-Control':'no-store'}});
}

/** Published copy/media remain curated; live IDs, prices and inventory always come from commerce. */
const loadLiveInventory=createCatalogLoader(async()=>{
 const response=await requestStore('/api/v1/store/products','pageSize=100',{signal:AbortSignal.timeout(homeCatalogPolicy.inventoryTimeoutMs)});
 if(!response.ok)throw new Error('Inventory unavailable');
 const result=await response.json();
 if(!Array.isArray(result.data))throw new Error('Invalid inventory');
 return result.data as Product[];
},{ttlMs:homeCatalogPolicy.inventoryTtlMs,retryMs:homeCatalogPolicy.inventoryRetryMs});
export async function livePublishedProducts():Promise<Product[]>{
 try{return mergeCatalogInventory(publishedProducts,await loadLiveInventory())}catch{return mergeCatalogInventory(publishedProducts,[])}
}
