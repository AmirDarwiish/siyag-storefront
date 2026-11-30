import {createCatalogLoader} from "./catalog-loader";
import type { Product } from "./store";
import {publishedProduct} from "./published-catalog";

// Published numbered fragrances are shared by product pages and the public catalog.
export const DEMO = false;
const origin = process.env.SIYAG_API_ORIGIN || "https://siyag.runasp.net";

export async function requestStore(path:string, query="", init?:RequestInit) {
  const base = new URL(origin);
  const url = new URL(path, base.origin);
  url.search = query;
  return fetch(url,{...init,cache:"no-store",signal:init?.signal??AbortSignal.timeout(12000),redirect:"error"});
}

export async function loadProduct(slug:string):Promise<Product|null> {
  const approved=publishedProduct(slug);
  if(!approved)return null;
  const {livePublishedProducts}=await import("./server-catalog");
  return (await livePublishedProducts()).find(p=>p.id===approved.id)??null;
}


// Only public checkout configuration is reused. Cart quotes and orders always reach commerce.
const checkoutOptions=new Map(["settings","shipping"].map(name=>[name,createCatalogLoader(async()=>{
  const response=await requestStore("/api/v1/store/"+name);
  if(!response.ok)throw new Error("Checkout options unavailable");
  return response.json();
},{ttlMs:15000,retryMs:0})]));
export async function checkoutOptionsResponse(name:string){
  return Response.json(await checkoutOptions.get(name)!(),{headers:{"Cache-Control":"no-store"}});
}
