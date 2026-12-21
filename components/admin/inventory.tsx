"use client";
import {useCallback,useState} from "react";
import {useRouter} from "next/navigation";
import {Boxes,RefreshCw,Search,SlidersHorizontal} from "lucide-react";
import {formats} from "@/lib/store";
import {loadCatalogDetails} from "@/lib/admin-queries";
import {loadInventoryIndex} from "@/lib/office-inventory-query";
import {INVENTORY_KEY,LOW_STOCK_LIMIT,inventoryVariantHref,officeInventoryPage,type InventoryRow,type InventoryView} from "@/lib/office-inventory";
import {RowAction,TableFrame,Message,Pagination,useOfficeData} from "./shared";
import {InventoryVariantPanel} from "./catalog";
import {useOfficePathname} from "./office-route";

const views:ReadonlyArray<readonly [InventoryView,string]>=[
 ["active","المخزون النشط"],["low","مخزون منخفض"],["inactive","الموقوف والمسودات"],
];
const formatNumber=(value:number)=>value.toLocaleString("ar-EG");

export function Inventory(){
 const router=useRouter(),parts=useOfficePathname().split("/");
 const editing=parts[4]==="variants"&&!!parts[3]&&!!parts[5];
 const [view,setView]=useState<InventoryView>("active"),[query,setQuery]=useState("");
 const [page,setPage]=useState(1),[pageSize,setPageSize]=useState(20),[revision,setRevision]=useState(0);
 const {data:rows,error,refreshing}=useOfficeData<InventoryRow[]>(editing?null:INVENTORY_KEY,revision,30_000,loadInventoryIndex);
 const data=rows&&officeInventoryPage(rows,view,query,page,pageSize);
 const ids=JSON.stringify([...new Set(data?.data.map(row=>row.productId))].sort());
 const detailsLoader=useCallback((signal:AbortSignal)=>loadCatalogDetails(JSON.parse(ids),signal),[ids]);
 const details=useOfficeData<Awaited<ReturnType<typeof loadCatalogDetails>>>(!editing&&ids!=="[]"?"catalog-details/"+ids:null,revision,60_000,detailsLoader);
 if(editing)return <InventoryVariantPanel id={parts[3]}/>;
 const detailError=details.error||(details.data?.failed?"تعذّر تحميل مقاسات بعض الأصناف؛ رمز SKU ما زال متاحًا.":"");
 return <>
  <div className="office-page-actions">
   <p className="office-help" aria-live="polite">{data?`${formatNumber(data.totalCount)} صنف في العرض الحالي`:error?"المخزون غير متاح الآن":"جارٍ تحميل الأصناف…"}</p>
   <button type="button" className="office-button secondary" disabled={refreshing} onClick={()=>setRevision(v=>v+1)}><RefreshCw size={16}/> تحديث</button>
  </div>
  <div className="office-list-controls">
   <div className="office-tabs" role="group" aria-label="عرض المخزون">
    {views.map(([key,label])=><button key={key} type="button" aria-pressed={view===key} onClick={()=>{setView(key);setPage(1)}}>{label}</button>)}
   </div>
   <label className="office-search"><Search size={17}/><input aria-label="البحث في المخزون" placeholder="اسم العطر أو رمز SKU…" value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label>
  </div>
  {view==="low"&&<p className="office-help">الأصناف المفعّلة للمنتجات المنشورة وفي المخزون {formatNumber(LOW_STOCK_LIMIT)} قطع أو أقل.</p>}
  <Message message={error} error/>
  <Message message={detailError} error/>
  <TableFrame label="كميات المخزون" actions total={data?.totalCount} offset={((data?.pageNumber??1)-1)*pageSize} scope={JSON.stringify([view,query,data?.pageNumber])}>
   <table className="office-table">
    <thead><tr><th>المنتج والمقاس</th><th>رمز SKU</th><th>المتاح</th><th>الحالة</th><th>الإجراء</th></tr></thead>
    <tbody>{data?.data.map(row=>{
     const variant=details.data?.products[row.productId]?.variants.find(item=>item.id===row.variantId);
     const name=row.nameAr||row.nameEn;
     const status=!row.published?"المنتج مسودة":!row.active?"حجم غير مفعّل":"نشط";
     return <tr key={row.variantId}>
      <td><strong><bdi>{name}</bdi></strong>{variant&&<small><bdi>{formatNumber(variant.sizeMl)} مل · {formats[variant.format]?.[1]||"مقاس عطر"}</bdi></small>}</td>
      <td dir="ltr"><bdi>{row.sku}</bdi></td>
      <td data-sort-value={row.stock}><span className="office-badge" data-status={row.stock===0?"cancelled":row.stock<=LOW_STOCK_LIMIT?"pending":"confirmed"}>{formatNumber(row.stock)}</span></td>
      <td>{status}</td>
      <td><RowAction label={`إدارة مخزون ${name} — ${row.sku}`} icon={SlidersHorizontal} onClick={()=>router.push(inventoryVariantHref(row.productId,row.variantId))}/></td>
     </tr>;
    })}</tbody>
   </table>
   {!data?.data.length&&!error&&<div className="office-empty"><Boxes size={28}/><p>{!data?"جارٍ تحميل المخزون…":query.trim()?"لا توجد أصناف تطابق البحث.":view==="active"?"لا توجد أحجام مفعّلة لعطور منشورة.":view==="low"?"لا يوجد مخزون منخفض في العطور المنشورة.":"لا توجد مسودات أو أحجام موقوفة."}</p></div>}
  </TableFrame>
  <Pagination data={data} go={setPage} changeSize={setPageSize}/>
 </>;
}
