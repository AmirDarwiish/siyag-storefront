"use client";

import {commerce} from "@/lib/commerce";
import Link from "next/link";
import {StoreImage} from "./store-image";
import {imageSizes} from "@/lib/image-sizes";
import {useRouter} from "next/navigation";
import {track,itemData} from "@/lib/analytics";
import {useEffect,useRef,useState} from "react";
import {ArrowUpRight,Heart,Minus,Plus,ShoppingBag,Mars,Venus,Users} from "lucide-react";
import {Accordion,AccordionContent,AccordionItem,AccordionTrigger} from "@/components/ui/accordion";
import {api,concentrations,families,formats,imageUrl,money,name,productUrl,variantFor,type Page,type Product,type Variant} from "@/lib/store";
import {useStore} from "./store-context";
import {Modal} from "./shell";
import {Reviews} from "./reviews";
import {noteName} from "@/lib/scent-profile";
import {variantImage,recommendations} from "@/lib/catalog-experience";
import {FragranceNotes} from "./fragrance-notes";
import {ScentSignature} from "./scent-signature";

function AudienceLabel({product}:{product:Product}){
  const {tr}=useStore();
  const Icon=product.audience==="men"?Mars:product.audience==="women"?Venus:Users;
  return <div className="product-audience" data-audience={product.audience}><Icon aria-hidden="true"/><span>{product.audience==="men"?tr("For men","للرجال"):product.audience==="women"?tr("For women","للنساء"):tr("Unisex","للجميع")}</span></div>;
}

function Price({variant}:{variant:Variant}){
  const {lang}=useStore();
  if(!commerce.showPrices)return null;
  return <span className="price"><strong>{money(variant.priceMinor,lang)}</strong>
    {variant.compareAtMinor&&variant.compareAtMinor>variant.priceMinor?<del>{money(variant.compareAtMinor,lang)}</del>:null}
  </span>;
}


function Sizes({product,selected,onSelect,compact=false}:{product:Product;selected:Variant;onSelect:(v:Variant)=>void;compact?:boolean}){
  const {ar,tr}=useStore();
  return <div className={compact?"sizes sizes-compact":"sizes"} role="group" aria-label={tr("Choose a size","اختر الحجم")}>
    {product.variants.map(v=><button type="button" aria-pressed={v.id===selected.id}
      disabled={!v.inStock&&product.inventoryStatus!=="pending"} aria-label={tr(`${v.sizeMl} ml · ${formats[v.format][0]}${commerce.showPrices?" · "+money(v.priceMinor,"en"):""}`,`${v.sizeMl} مل · ${formats[v.format][1]}${commerce.showPrices?" · "+money(v.priceMinor,"ar"):""}`)} title={formats[v.format][ar?1:0]} key={v.id} onClick={()=>{track("select_variant",itemData(product,v));onSelect(v)}}>
      <span>{v.sizeMl} {tr("ml","مل")}</span>{product.variants.some(other=>other.id!==v.id&&other.sizeMl===v.sizeMl)?<small>{formats[v.format][ar?1:0]}</small>:null}
    </button>)}
  </div>;
}

export function ProductCard({product,preferred,photoSizes=imageSizes.card}:{product:Product;preferred?:string;photoSizes?:string}){
  const {lang,ar,tr,pendingVariants,add,saved,toggleSaved}=useStore();
  const busy=product.variants.some(v=>pendingVariants.includes(v.id));
  const initial=variantFor(product,preferred);
  const [selection,setSelection]=useState(initial?.id);
  const [quick,setQuick]=useState(false);
  useEffect(()=>{if(product.inventoryStatus==="ready")setSelection(current=>product.variants.some(v=>v.id===current&&v.inStock)?current:variantFor(product)?.id)},[product]);
  const v=variantFor(product,selection);
  if(!v)return null;
  const title=name(product,lang);
  const inventoryPending=product.inventoryStatus==="pending";
  const availability=inventoryPending?tr("Add to bag","أضف للحقيبة"):product.inventoryStatus==="unavailable"?tr("Availability check unavailable","تعذّر التحقق من التوفر"):tr("Sold out","نفد المخزون");
  const liked=saved.includes(product.slug);
  return <article className="product-card" data-unavailable={!v.inStock&&!inventoryPending}>
    <div className="product-visual">
      <Link onClick={()=>track("select_item",itemData(product,v))} href={productUrl(product,v)} className="product-photo" aria-label={title}>
        <StoreImage sizes={photoSizes} src={imageUrl(variantImage(product,v))} alt={title} loading="lazy" width={520} height={560}/>
        {!v.imageUrl&&product.images[1]&&<StoreImage sizes={photoSizes} className="product-hover" src={imageUrl(product.images[1])} alt="" loading="lazy" width={520} height={560}/>}
      </Link>
      <div className="product-labels">{!v.inStock&&!inventoryPending?<span className="product-badge" data-state="unavailable">{availability}</span>:commerce.showPrices&&(v.compareAtMinor??0)>v.priceMinor?<span className="product-badge" data-state="sale"><strong>{tr(`${Math.round((1-v.priceMinor/v.compareAtMinor!)*100)}% off`,`خصم ${Math.round((1-v.priceMinor/v.compareAtMinor!)*100)}٪`)}</strong></span>:product.featured?<span className="product-badge" data-state="featured">{tr('SIYAG edit','مختاراتنا')}</span>:null}</div>
      <button type="button" className="icon favorite" aria-pressed={liked} aria-label={liked?tr("Remove from wishlist","إزالة من المفضلة"):tr("Save to wishlist","حفظ في المفضلة")} onClick={()=>toggleSaved(product.slug)}><Heart size={17} fill={liked?"currentColor":"none"}/></button>
      {(v.inStock||inventoryPending)&&<button type="button" className="photo-quick" onClick={()=>setQuick(true)}>{tr("Quick view","عرض سريع")}</button>}
    </div>
    <div className="product-card-body">
      <div className="product-meta"><span className="family-tag" data-family={product.family}>{product.family!=="other"&&(families[product.family]?.[ar?1:0]??product.family)}</span><span>{concentrations[product.concentration]?.[ar?1:0]??product.concentration}</span></div>
      <div className="product-title"><Link onClick={()=>track("select_item",itemData(product,v))} href={productUrl(product,v)}>{title}</Link><Price variant={v}/></div>
      <AudienceLabel product={product}/>
      <p className="product-card-notes">{(product.topNotes.length?product.topNotes.slice(0,3).map(note=>noteName(note,ar)).join(" · "):(ar?product.descriptionAr:product.descriptionEn))||" "}</p>
      <div className="card-options">
        <span>{tr("Choose your size","اختر الحجم")}</span>
        <Sizes product={product} selected={v} onSelect={choice=>setSelection(choice.id)} compact/>
      </div>
      <button className="card-add" type="button" data-inventory-pending={product.inventoryStatus==="pending"} aria-busy={busy||product.inventoryStatus==="pending"} disabled={!commerce.purchasingEnabled||busy||!v.inStock} onClick={()=>add(product,v,1)}><ShoppingBag size={15}/>{busy?tr("Adding…","جاري الإضافة…"):v.inStock?tr("Add to bag","أضف للحقيبة"):availability}</button>
    </div>
    <Modal open={quick} onOpenChange={setQuick} title={title} className="quick-modal">
      <StoreImage className="quick-image" sizes="(max-width:767px) 100vw,385px" width={600} height={600} src={imageUrl(variantImage(product,v))} alt={title}/>
      <div className="quick-copy"><div className="eyebrow">SIYAG PARFUMS</div><h2>{title}</h2><AudienceLabel product={product}/><Price variant={v}/>
        <p className="quick-description" tabIndex={0} role="region" aria-label={tr('Fragrance description','وصف العطر')}>{ar?product.descriptionAr:product.descriptionEn}</p>
        <div className="quick-actions">
        <Sizes product={product} selected={v} onSelect={choice=>setSelection(choice.id)}/>
        <button className="action ink" type="button" data-inventory-pending={product.inventoryStatus==="pending"} aria-busy={busy||product.inventoryStatus==="pending"} disabled={!commerce.purchasingEnabled||busy||!v.inStock} onClick={async()=>{setQuick(false);await add(product,v,1)}}><ShoppingBag size={16}/>{busy?tr("Adding…","جاري الإضافة…"):v.inStock?tr("Add to bag","أضف للحقيبة"):availability}</button>
        <Link className="text-link" href={productUrl(product,v)} onClick={()=>setQuick(false)}>{tr("View fragrance details","تفاصيل العطر")}<ArrowUpRight size={15}/></Link>
        </div>
      </div>
    </Modal>
  </article>;
}

export function ProductDetail({product,variantId}:{product:Product;variantId?:string}){
  const {tr,ar,lang,add,buyNow,pendingVariants,saved,toggleSaved}=useStore();
  const busy=product.variants.some(v=>pendingVariants.includes(v.id));
  const router=useRouter();
  async function express(){if(v&&await buyNow(product,v,quantity))router.push("/checkout?express=1")}
  useEffect(()=>{const selected=variantFor(product,variantId);if(selected)track("view_item",itemData(product,selected))},[product,variantId]);
  const initial=variantFor(product,variantId);
  const [selection,setSelection]=useState(initial?.id);
  const [activeImage,setActiveImage]=useState<string>();
  const [previewIndex,setPreviewIndex]=useState<number|null>(null);
  const [quantity,setQuantity]=useState(1);
  const [sticky,setSticky]=useState(true);
  const [keyboardOpen,setKeyboardOpen]=useState(false);
  const [related,setRelated]=useState<Product[]>([]);
  const buy=useRef<HTMLButtonElement>(null);
  const v=variantFor(product,selection);
  useEffect(()=>{
    const viewport=window.visualViewport;
    const update=()=>setKeyboardOpen(!!viewport&&window.innerHeight-viewport.height>150);
    viewport?.addEventListener("resize",update);
    update();
    return()=>viewport?.removeEventListener("resize",update);
  },[]);
  useEffect(()=>{
    if(!buy.current)return;
    const observer=new IntersectionObserver(([entry])=>setSticky(entry.intersectionRatio<.98),{threshold:[0,1],rootMargin:"0px 0px -12px 0px"});
    observer.observe(buy.current);
    return()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    const options={signal:controller.signal};
    api<Page<Product>>("store/products?inStock=true&pageSize=100",options)
      .then(data=>setRelated(recommendations(product,data.data))).catch(()=>{});
    return()=>controller.abort();
  },[product]);
  if(!v)return null;
  const title=name(product,lang);
  const availability=product.inventoryStatus==="pending"?tr("Add to bag","أضف للحقيبة"):product.inventoryStatus==="unavailable"?tr("Availability check unavailable","تعذّر التحقق من التوفر"):tr("Sold out","نفد المخزون");
  function choose(value:Variant){
    setSelection(value.id);setActiveImage(undefined);
    const url=new URL(window.location.href);
    url.searchParams.set("variant",value.id);
    window.history.replaceState(window.history.state,"",url);
  }
  const gallery=[...new Set([variantImage(product,v),...product.images].filter((src):src is string=>!!src))];
  return <main className="product-detail-main" data-fragrance={product.slug==="siyag-13"&&product.inspiration?.nameEn==="Narciso Rodriguez Narciso Poudrée"?"poudree":undefined}>
    <div className="container product-page">
      <div className="crumb"><Link href="/">{tr("Home","الرئيسية")}</Link><span>/</span><Link href="/shop">{tr("Fragrances","العطور")}</Link><span>/</span><span>{title}</span></div>
      <div className="product-layout">
        <div className="gallery">
          <button type="button" className="gallery-main" aria-label={tr("Enlarge product image","تكبير صورة العطر")} onClick={()=>setPreviewIndex(Math.max(0,gallery.indexOf(activeImage||gallery[0])))}><StoreImage sizes={imageSizes.half} src={imageUrl(activeImage&&gallery.includes(activeImage)?activeImage:gallery[0])} alt={title} width={800} height={840} fetchPriority="high"/></button>
          {gallery.length>1&&<div className="gallery-thumbs">{gallery.map((src,i)=><button type="button" key={src+i} aria-pressed={src===(activeImage||gallery[0])} aria-label={tr(`Show image ${i+1}`,`اعرض صورة ${i+1}`)} onClick={()=>setActiveImage(src)}><StoreImage src={imageUrl(src)} alt="" sizes="64px" width={64} height={70} loading="lazy"/></button>)}</div>}
        </div>
        <div className="product-info">
          {product.slug==="siyag-13"&&product.inspiration?.nameEn==="Narciso Rodriguez Narciso Poudrée"&&<div className="product-glitter" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div>}
          <div className="eyebrow">SIYAG PARFUMS</div><h1>{title}</h1><AudienceLabel product={product}/>
          <div className="product-detail-meta">{concentrations[product.concentration]?.[ar?1:0]} {product.family!=="other"&&<><span>·</span> {families[product.family]?.[ar?1:0]}</>}</div>
          <Price variant={v}/>
          <FragranceNotes product={product}/>
          <p>{ar?product.descriptionAr:product.descriptionEn}</p>
          {product.inspiration&&<section className="product-inspiration" aria-labelledby="product-inspiration-title">
            <div className="product-inspiration-copy"><span className="eyebrow">{tr('THE INSPIRATION','مصدر الإلهام')}</span>
            <h2 id="product-inspiration-title">{tr('Inspired by','مستوحى من')}</h2>
            <strong dir="auto">{ar?product.inspiration.nameAr:product.inspiration.nameEn}</strong>
            </div>
            {product.inspiration.imageUrl&&<div className="product-inspiration-bottle"><StoreImage src={imageUrl(product.inspiration.imageUrl)} alt={ar?product.inspiration.nameAr:product.inspiration.nameEn} width={160} height={208} sizes="(max-width: 600px) 80px, 104px" loading="lazy"/></div>}
            {!(ar?product.inspiration.descriptionAr:product.inspiration.descriptionEn).startsWith(ar?"مستوحى من "+product.inspiration.nameAr:"Inspired by "+product.inspiration.nameEn)&&<p>{ar?product.inspiration.descriptionAr:product.inspiration.descriptionEn}</p>}
          </section>}
          <div className="buy-zone">
            <div className="variant-label">{tr("Select size","اختر الحجم")} <span>{formats[v.format][ar?1:0]}</span></div>
            <Sizes product={product} selected={v} onSelect={choose}/>
            {v.format!=="fullBottle"&&<p className="muted">{tr("A smaller format for discovering the fragrance.","حجم أصغر لتجربة العطر.")}</p>}
            <div className="buy-row">
              {commerce.purchasingEnabled&&<div className="quantity"><button type="button" aria-label={tr("Decrease quantity","تقليل الكمية")} disabled={quantity===1} onClick={()=>setQuantity(quantity-1)}><Minus size={16}/></button><span>{quantity}</span><button type="button" aria-label={tr("Increase quantity","زيادة الكمية")} disabled={quantity===20} onClick={()=>setQuantity(quantity+1)}><Plus size={16}/></button></div>}
              <button ref={buy} type="button" className="action ink" data-inventory-pending={product.inventoryStatus==="pending"} aria-busy={busy||product.inventoryStatus==="pending"} disabled={!commerce.purchasingEnabled||busy||!v.inStock} onClick={()=>add(product,v,quantity)}><ShoppingBag size={17}/>{busy?tr("Adding…","جاري الإضافة…"):v.inStock?tr("Add to bag","أضف للحقيبة"):availability}</button>
              <button type="button" className="icon detail-heart" aria-label={tr("Toggle wishlist","تغيير حالة المفضلة")} aria-pressed={saved.includes(product.slug)} onClick={()=>toggleSaved(product.slug)}><Heart size={20} fill={saved.includes(product.slug)?"currentColor":"none"}/></button>
            </div>
            <button type="button" className="action buy-now" data-inventory-pending={product.inventoryStatus==="pending"} aria-busy={busy||product.inventoryStatus==="pending"} disabled={!commerce.purchasingEnabled||busy||!v.inStock} onClick={express}>{busy?tr("Please wait…","لحظة…"):tr("Buy now","اشتري الآن")}<ArrowUpRight size={17}/></button>
            {!v.inStock&&product.inventoryStatus!=="pending"&&<div className="unavailable-help">{product.inventoryStatus==="unavailable"?<><p>{tr("We could not check availability right now. Please try again.","مش قادرين نتحقق من التوفر دلوقتي. جرّب مرة تانية.")}</p><button type="button" className="text-link" onClick={()=>router.refresh()}>{tr("Check again","تحقق مرة تانية")}</button></>:<><p>{tr("This size is currently unavailable. Choose another available size or explore these alternatives.","الحجم ده غير متاح حاليًا. اختار حجم متوفر أو شوف البدائل المتاحة.")}</p><Link className="text-link" href={related.length?"#available-alternatives":"/shop?inStock=true"}>{tr("Shop available alternatives","شوف البدائل المتاحة")}</Link></>}</div>}
            {commerce.purchasingEnabled&&<p className="purchase-note">{tr("Guest checkout · delivery calculated before you order","اطلب بدون حساب · تكلفة التوصيل بتظهر قبل التأكيد")}</p>}
          </div>
          <Accordion type="multiple" className="product-accordion">
            <AccordionItem value="shipping"><AccordionTrigger>{tr("Shipping & delivery","الشحن والتوصيل")}</AccordionTrigger><AccordionContent>{tr("Available delivery options and charges are shown at checkout for your governorate.","خيارات التوصيل وتكلفته بتظهر عند إتمام الطلب حسب محافظتك.")}</AccordionContent></AccordionItem>
            <AccordionItem value="returns"><AccordionTrigger>{tr("Returns","الاسترجاع")}</AccordionTrigger><AccordionContent>{tr("Review the returns information, then use your secure receipt to request a review when eligible.","راجع معلومات الاسترجاع، واستخدم إيصالك الآمن لطلب المراجعة لو الطلب مؤهل.")}<Link className="text-link" href="/policies/returns">{tr("Returns information","معلومات الاسترجاع")}</Link></AccordionContent></AccordionItem>
          </Accordion>
        </div>
      </div>
    </div>
    <Modal open={previewIndex!==null} onOpenChange={open=>{if(!open)setPreviewIndex(null)}} title={tr('Product photos','صور العطر')} className="product-photo-modal">
      {previewIndex!==null&&<div className="product-photo-preview" onKeyDown={event=>{
        if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
          event.preventDefault();const step=(event.key==='ArrowRight'?1:-1)*(ar?-1:1);
          setPreviewIndex(index=>((index??0)+step+gallery.length)%gallery.length);
        }
      }}>
        <p className="eyebrow">{title} · {previewIndex+1} / {gallery.length}</p>
        <StoreImage className="product-photo-large" src={imageUrl(gallery[previewIndex])} alt={tr(`${title}, image ${previewIndex+1}`,`${title}، صورة ${previewIndex+1}`)} width={1200} height={1260} sizes="(max-width: 1000px) 95vw, 960px"/>
        <div className="product-photo-controls">
          <button type="button" className="action" disabled={gallery.length<2} onClick={()=>setPreviewIndex((previewIndex-1+gallery.length)%gallery.length)}>{tr('Previous photo','الصورة السابقة')}</button>
          <button type="button" className="action" disabled={gallery.length<2} onClick={()=>setPreviewIndex((previewIndex+1)%gallery.length)}>{tr('Next photo','الصورة التالية')}</button>
        </div>
      </div>}
    </Modal>
    {product.slug==="siyag-7"?<ScentSignature key={product.slug+"-signature"} product={product}/>:null}
    {product.slug==="siyag-7"&&<Reviews key={product.slug} product={product.slug}/>}
    {related.length>0&&<section id="available-alternatives" className="container section"><div className="section-head"><div><span className="eyebrow">SIYAG PARFUMS</span><h2>{tr("Available fragrances you may like","عطور متاحة ممكن تعجبك")}</h2></div></div><div className="product-grid">{related.map(p=><ProductCard key={p.id} product={p}/>)}</div></section>}
    {commerce.purchasingEnabled&&sticky&&!keyboardOpen&&<section className="product-purchase-dock" aria-label={tr("Purchase options","خيارات الشراء")}>
      <div className="dock-selection"><strong>{title}</strong><small>{v.sizeMl} {tr("ml","مل")} · {money(v.priceMinor,lang)}</small></div>
      <button type="button" className="dock-add" data-inventory-pending={product.inventoryStatus==="pending"} aria-busy={busy||product.inventoryStatus==="pending"} disabled={!commerce.purchasingEnabled||busy||!v.inStock} onClick={()=>add(product,v,quantity)}><ShoppingBag size={16}/>{busy?tr("Adding…","جاري الإضافة…"):v.inStock?tr("Add to bag","أضف للحقيبة"):availability}</button>
      {v.inStock||product.inventoryStatus==="pending"?<button type="button" className="dock-buy" data-inventory-pending={product.inventoryStatus==="pending"} aria-busy={product.inventoryStatus==="pending"} disabled={!commerce.purchasingEnabled||busy||!v.inStock} onClick={express}>{tr("Buy now","اشتري الآن")}<ArrowUpRight size={15}/></button>:<Link className="dock-buy" href={related.length?"#available-alternatives":"/shop?inStock=true"}>{tr("Alternatives","البدائل")}</Link>}
    </section>}
  </main>;
}
