"use client";
import {Skeleton} from "./skeleton";
import {StorePhoto} from "@/components/store-image";
import {commerce} from "@/lib/commerce";

import Link from "next/link";
import {track} from "@/lib/analytics";
import {useRouter,usePathname} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowDownLeft,ArrowRight,ArrowUpRight,Heart,Menu,Minus,Plus,Search,ShoppingBag,X} from "lucide-react";
import {Dialog,DialogContent,DialogTitle,DialogDescription} from "@/components/ui/dialog";
import {api,imageUrl,money,name,productUrl,variantFor,type Page,type Product,type Content,type Collection} from "@/lib/store";
import {useStore} from "./store-context";

export function Wordmark(){return <span className="wordmark"><span>SIYAG</span><small>PARFUMS</small></span>}

export function Modal({open,onOpenChange,title,description,className,placement,children}:{open:boolean;onOpenChange:(v:boolean)=>void;title:string;description?:string;className?:string;placement?:"center"|"side";children:ReactNode}){
  const {tr,dismissNotice}=useStore();
  useEffect(()=>{if(open)dismissNotice()},[open,dismissNotice]);
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={`store-modal ${className??""}`} showCloseButton={false} placement={placement??(className==="impression-modal"||className==="filter-modal"?"side":"center")}>
    <DialogTitle className="sr-only">{title}</DialogTitle><DialogDescription className="sr-only">{description??title}</DialogDescription>
    <button type="button" className="icon modal-close" aria-label={tr("Close","إغلاق")} onClick={()=>onOpenChange(false)}><X size={20}/></button>{children}
  </DialogContent></Dialog>;
}

const offerCode="SIYAG4";
function Campaign(){
  const {tr}=useStore();
  const [open,setOpen]=useState(false);
  const [copied,setCopied]=useState(false);
  useEffect(()=>{
    try{if(sessionStorage.getItem("siyag4-seen"))return}catch{}
    setOpen(true);
  },[]);
  function changeOpen(value:boolean){
    setOpen(value);
    if(!value){try{sessionStorage.setItem("siyag4-seen","1")}catch{}}
  }
  async function copyCode(){
    try{await navigator.clipboard.writeText(offerCode);setCopied(true)}catch{setCopied(false)}
  }
  const title=tr("Choose 4 perfumes. Pay for just 3.","اختار ٤ عطور وهتدفع تمن ٣ بس");
  return <>
    <button type="button" className="campaign-strip" onClick={()=>changeOpen(true)} aria-haspopup="dialog" aria-label={`${title} · ${offerCode}`}>
      <span className="campaign-track" aria-hidden="true">{[0,1].map(group=><span className="campaign-track-group" key={group}>{[0,1,2,3].map(item=><span className="campaign-item" dir="auto" key={item}><span>{title}</span><bdi>{offerCode}</bdi></span>)}</span>)}</span>
    </button>
    <Modal open={open} onOpenChange={changeOpen} title={title} className="campaign-modal">
      <Wordmark/>
      <h2>{title}</h2>
      <button type="button" className="campaign-code" onClick={()=>void copyCode()} aria-label={tr("Copy code SIYAG4","نسخ كود SIYAG4")}><bdi>{offerCode}</bdi><span className="campaign-copy" aria-live="polite">{copied?tr("Copied","تم النسخ"):tr("Copy code","انسخ الكود")}</span></button>
      <small className="campaign-note">{tr("30 & 50 ml · Applied automatically.","٣٠ و٥٠ مل · الخصم تلقائي.")}</small>
      <Link href="/shop?collection=signature" className="action gold" onClick={()=>changeOpen(false)}>{tr("Explore the collection","اكتشف المجموعة")}</Link>
    </Modal>
  </>;
}

export function Header(){
  const {tr,ar,toggleLanguage,cart,cartOpen,setCartOpen,demo}=useStore();
  const router=useRouter();
  const path=usePathname();
  const [navigationCollections,setNavigationCollections]=useState<Collection[]>([]);
  useEffect(()=>{const controller=new AbortController();api<Collection[]>("store/collections",{signal:controller.signal}).then(items=>setNavigationCollections(items.filter(item=>["bestsellers","new-arrivals"].includes(item.slug)))).catch(()=>{});return()=>controller.abort()},[]);
  const checkoutRoute=path==="/checkout"||path==="/payment/result";
  const headerRef=useRef<HTMLElement>(null);
  useEffect(()=>{const element=headerRef.current;if(!element)return;const update=()=>document.documentElement.style.setProperty("--store-header-height",`${element.getBoundingClientRect().height}px`);update();const observer=new ResizeObserver(update);observer.observe(element);return()=>{observer.disconnect();document.documentElement.style.removeProperty("--store-header-height")}},[]);
  const [search,setSearch]=useState(false);
  const [menu,setMenu]=useState(false);
  const [hidden,setHidden]=useState(false);
  useEffect(()=>{
    setHidden(false);
    if(menu||search||cartOpen||checkoutRoute)return;
    let anchor=Math.max(0,window.scrollY),frame=0;
    const update=()=>{frame=0;const y=Math.max(0,window.scrollY);const delta=y-anchor;
      const focused=headerRef.current?.contains(document.activeElement)&&document.activeElement?.matches(":focus-visible");
      if(y<80||focused){setHidden(false);anchor=y;return}
      if(Math.abs(delta)<8)return;
      setHidden(delta>0&&y>(headerRef.current?.offsetHeight??120)+80);anchor=y;
    };
    const scroll=()=>{if(!frame)frame=requestAnimationFrame(update)};
    window.addEventListener("scroll",scroll,{passive:true});
    return()=>{window.removeEventListener("scroll",scroll);cancelAnimationFrame(frame)};
  },[path,menu,search,cartOpen,checkoutRoute]);
  useEffect(()=>{document.documentElement.dataset.headerHidden=String(hidden);return()=>{delete document.documentElement.dataset.headerHidden}},[hidden]);
  const [query,setQuery]=useState("");
  const [results,setResults]=useState<Product[]>([]);
  const [searchState,setSearchState]=useState<"idle"|"loading"|"done"|"error">("idle");
  const resultsUrl="/shop?q="+encodeURIComponent(query.trim());
  const searchRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!search)return;
    const closeOutside=(event:Event)=>{
      if(event.target instanceof Node&&!searchRef.current?.contains(event.target))setSearch(false);
    };
    document.addEventListener("pointerdown",closeOutside);
    document.addEventListener("focusin",closeOutside);
    return()=>{
      document.removeEventListener("pointerdown",closeOutside);
      document.removeEventListener("focusin",closeOutside);
    };
  },[search]);
  useEffect(()=>{
    if(!search||query.trim().length<2)return;
    const controller=new AbortController();
    const timer=setTimeout(()=>{
      setSearchState("loading");
      api<Page<Product>>("store/products?"+new URLSearchParams({q:query.trim(),pageSize:"5"}),{signal:controller.signal})
        .then(data=>{setResults(data.data);setSearchState("done")})
        .catch(()=>{if(!controller.signal.aborted)setSearchState("error")});
    },250);
    return()=>{controller.abort();clearTimeout(timer)};
  },[query,search]);
  const quantity=cart.lines.reduce((sum,line)=>sum+line.quantity,0);
  return <header ref={headerRef} className="site-header" data-hidden={hidden} data-checkout={checkoutRoute} onFocusCapture={()=>setHidden(false)}>
    {demo&&<div className="preview-notice">{tr("PRIVATE DESIGN PREVIEW · SAMPLE PRODUCTS","معاينة خاصة · منتجات تجريبية")}</div>}
    <Campaign/>
    <div className="nav-wrap">
      <button type="button" className="icon mobile-menu" aria-label={tr("Menu","القائمة")} onClick={()=>setMenu(true)}><Menu size={22}/></button>
      <Link href="/" className="nav-brand" aria-label="SIYAG"><Wordmark/></Link>
      <nav aria-label={tr("Store navigation","تصفح المتجر")}><Link href="/shop">{tr("All fragrances","كل العطور")}</Link>{navigationCollections.map(collection=><Link key={collection.slug} href={"/shop?collection="+encodeURIComponent(collection.slug)}>{name(collection,ar?"ar":"en")}</Link>)}
      </nav>
      <div className="nav-tools">
        <button type="button" className="language-switch" onClick={toggleLanguage} aria-label={tr("Switch to Arabic","التبديل للإنجليزية")}>{ar?"EN":"العربية"}</button>
        <Link className="icon desktop-heart" href="/shop?saved=1" aria-label={tr("Wishlist","المفضلة")}><Heart size={19}/></Link>
        <button type="button" className="icon bag-icon" disabled={!commerce.purchasingEnabled} aria-label={tr(`Bag, ${quantity} items`,`الحقيبة، ${quantity} منتجات`)} onClick={()=>setCartOpen(true)}><ShoppingBag size={20}/>{quantity>0&&<span>{quantity}</span>}</button>
      </div>
    </div>
    <Modal open={menu} onOpenChange={setMenu} title={tr("Menu","القائمة")} className="nav-modal" placement="side">
      <Wordmark/>{navigationCollections.map(collection=><Link key={collection.slug} href={"/shop?collection="+encodeURIComponent(collection.slug)} onClick={()=>setMenu(false)}>{name(collection,ar?"ar":"en")}</Link>)}<Link href="/shop" onClick={()=>setMenu(false)}>{tr("Fragrances","العطور")}</Link><Link href="/about" onClick={()=>setMenu(false)}>{tr("The house","دار SIYAG")}</Link><Link href="/shop?saved=1" onClick={()=>setMenu(false)}>{tr("Wishlist","المفضلة")}</Link><Link href="/track" onClick={()=>setMenu(false)}>{tr("Track your order","تتبّع طلبك")}</Link><Link href="/contact" onClick={()=>setMenu(false)}>{tr("Client care","خدمة العملاء")}</Link>
    </Modal>
    <div ref={searchRef} className="container header-search"
      onKeyDown={event=>{if(event.key==="Escape")setSearch(false)}}>
      <form className="header-search-form" role="search" onSubmit={event=>{
        event.preventDefault();
        setSearch(false);track("search",{result:query.trim()?"submitted":"empty"});
        router.push(query.trim()?resultsUrl:"/shop");
      }}>
        <Search size={19} aria-hidden="true"/>
        <input type="search" enterKeyHint="search" maxLength={100} placeholder={tr("Search fragrances","ابحث عن عطر")}
          aria-label={tr("Search fragrances","البحث في العطور")} value={query} onFocus={()=>setSearch(true)}
          onChange={event=>{setQuery(event.target.value);setSearch(true);setResults([]);setSearchState("idle")}}/>
        <button type="submit" aria-label={tr("Search","بحث")}><ArrowRight size={19}/></button>
      </form>
      {search&&query.trim().length>=2&&<div className="header-suggestions">
        <div className="search-results" aria-live="polite">
          {(searchState==="loading"||searchState==="idle")&&<p>{tr("Searching…","جاري البحث…")}</p>}
          {searchState==="error"&&<p>{tr("Search is temporarily unavailable.","البحث غير متاح مؤقتًا.")}</p>}
          {searchState==="done"&&!results.length&&<p>{tr("No fragrances found.","لا توجد نتائج. جرّب اسم عطر آخر.")}</p>}
          {results.map(product=>{
            const variant=variantFor(product);
            return <a key={product.id} href={productUrl(product,variant)}>
              <StorePhoto src={imageUrl(product.images[0])} alt=""/><span>{name(product,ar?"ar":"en")}</span>
              {commerce.showPrices&&variant&&<small>{money(variant.priceMinor,ar?"ar":"en")}</small>}
            </a>;
          })}
        </div>
        {results.length>0&&<a className="text-link" href={resultsUrl}>{tr("View all results","عرض كل النتائج")}<ArrowUpRight size={14}/></a>}
      </div>}
    </div>
  </header>;
}

export function BagContents({page=false}:{page?:boolean}){
  const {cart,setCartOpen,busy,setQuantity,tr,lang,demo,bagNotice}=useStore();
  const itemCount=cart.lines.reduce((count,line)=>count+line.quantity,0);
  if(!commerce.purchasingEnabled)return null;
  return <div className={page?"cart-content":"bag-content"}>
    <div className="bag-heading"><div className="eyebrow">SIYAG</div><div className="bag-title-row">{page?<h1>{tr("Your bag","حقيبتك")}</h1>:<h2>{tr("Your bag","حقيبتك")}</h2>}{itemCount>0&&<span className="bag-item-count"><ShoppingBag size={14} aria-hidden="true"/><span className="sr-only">{tr("Items in your bag","عدد القطع في الحقيبة")}: </span><bdi>{new Intl.NumberFormat(lang==="ar"?"ar-EG":"en-EG").format(itemCount)}</bdi></span>}</div><div role="status">{bagNotice&&<p className="bag-notice" data-kind={bagNotice.kind}>{bagNotice.text}</p>}</div></div>
    {!cart.lines.length&&busy?<div className="bag-empty" role="status" aria-label={tr("Updating bag","جاري تحديث الحقيبة")}><Skeleton shape="image"/><Skeleton shape="line"/></div>:!cart.lines.length?<div className="bag-empty"><div className="bag-empty-mark"><ShoppingBag size={28} aria-hidden="true"/></div><strong>{tr("Your bag is empty","حقيبتك فاضية")}</strong><p>{tr("Explore the collection and find a fragrance that feels like you.","اكتشف التشكيلة واختار العطر اللي يشبهك.")}</p><Link href="/shop" className="action ink" onClick={()=>setCartOpen(false)}>{tr("Explore the collection","استكشف التشكيلة")}</Link></div>:<>
      <div className="bag-lines" aria-busy={busy}>{cart.lines.map(line=><div className="bag-line" key={line.variantId}>
        <Link href={"/products/"+line.slug+"?variant="+line.variantId} aria-label={name(line,lang)} onClick={()=>setCartOpen(false)}><StorePhoto src={imageUrl(line.image)} alt=""/></Link>
        <div><strong>{name(line,lang)}</strong><small>{line.sizeMl} {tr("ml","مل")}</small>{!line.available&&<small className="form-error">{tr("Currently unavailable. Remove this item to continue.","غير متاح حاليًا. احذف المنتج عشان تكمل الطلب.")}</small>}
          <div className="quantity"><button type="button" onClick={()=>setQuantity(line.variantId,line.quantity-1)} aria-label={tr("Decrease quantity","تقليل الكمية")}><Minus size={15}/></button><span>{line.quantity}</span><button type="button" disabled={line.quantity>=20||!line.available} onClick={()=>setQuantity(line.variantId,line.quantity+1)} aria-label={tr("Increase quantity","زيادة الكمية")}><Plus size={15}/></button></div>
        </div>
        <div className="bag-line-end"><strong><bdi>{money(line.quantity*line.unitPriceMinor,lang)}</bdi></strong><button className="text-link remove" type="button" aria-label={tr(`Remove ${line.nameEn}`,`حذف ${line.nameAr}`)} onClick={()=>setQuantity(line.variantId,0)}>{tr("Remove","حذف")}</button></div>
      </div>)}</div>
      <div className="bag-footer"><div className="bag-total"><span>{tr("Subtotal","المجموع الفرعي")}</span><strong><bdi>{money(cart.subtotalMinor,lang)}</bdi></strong></div>
      <p className="muted bag-delivery-note">{demo?tr("Sample products are for design review.","المنتجات التجريبية لمراجعة التصميم."):tr("Shipping and eligible offers are calculated at checkout.","تُحسب رسوم التوصيل والعروض المتاحة عند إتمام الطلب.")}</p>
      <Link href="/checkout" className="action ink" onClick={()=>setCartOpen(false)}>{demo?tr("Preview checkout","عاين إتمام الطلب"):tr("Checkout","إتمام الطلب")}<ArrowRight size={16}/></Link>
      <div className="bag-secondary-actions">{!page&&<Link className="text-link" href="/cart" onClick={()=>setCartOpen(false)}>{tr("View full bag","عرض الحقيبة كاملة")}</Link>}<Link className="text-link" href="/shop" onClick={()=>setCartOpen(false)}>{tr("Continue shopping","كمّل التسوق")}</Link></div>
      </div>
    </>}
  </div>;
}

export function Bag(){const {cartOpen,setCartOpen,tr}=useStore();return <Modal open={cartOpen} onOpenChange={setCartOpen} title={tr("Your bag","حقيبتك")} className="bag-modal" placement="side"><BagContents/></Modal>}
export function CartPage(){return <main className="container section cart-page"><BagContents page/></main>}

function FooterGroup({id,title,children}:{id:string;title:string;children:ReactNode}){
  return <section className="footer-group"><h3 id={id+"-title"}>{title}</h3><nav id={id} aria-labelledby={id+"-title"}>{children}</nav></section>;
}

export function Footer(){
  const {tr}=useStore();
  return <footer className="site-footer"><div className="footer-inner">
    <div className="footer-brand"><Link href="/" aria-label="SIYAG"><Wordmark/></Link><p>{tr("An Egyptian fragrance house.","دار عطور مصرية.")}</p></div>
    <FooterGroup id="footer-explore" title={tr("Explore","استكشف")}><Link href="/shop">{tr("The collection","التشكيلة")}</Link><Link href="/about">{tr("The house of SIYAG","دار SIYAG")}</Link>{commerce.purchasingEnabled&&<Link href="/cart">{tr("Your bag","حقيبتك")}</Link>}</FooterGroup>
    <FooterGroup id="footer-care" title={tr("Client care","خدمة العملاء")}><Link href="/track">{tr("Track your order","تتبّع طلبك")}</Link><Link href="/reviews">{tr("Store reviews","تقييمات المتجر")}</Link><Link href="/shop?saved=1">{tr("Your wishlist","مفضلتك")}</Link><Link href="/contact">{tr("Contact us","تواصل معنا")}</Link><Link href="/faq">{tr("FAQ","الأسئلة الشائعة")}</Link></FooterGroup>
    <FooterGroup id="footer-information" title={tr("The details","المعلومات")}><Link href="/policies/shipping">{tr("Shipping & delivery","الشحن والتوصيل")}</Link><Link href="/policies/returns">{tr("Returns & refunds","الاسترجاع")}</Link><Link href="/policies/privacy">{tr("Privacy","الخصوصية")}</Link><Link href="/policies/terms">{tr("Terms","شروط التسوق")}</Link></FooterGroup>
  </div><div className="footer-end"><span>© {new Date().getFullYear()} SIYAG PARFUMS</span><span>{tr("EGYPT","مصر")}</span><button className="footer-privacy" type="button" onClick={()=>window.dispatchEvent(new Event("siyag-open-privacy"))}>{tr("Privacy preferences","إعدادات الخصوصية")}</button><button type="button" className="back-to-top" aria-label={tr("Back to top","العودة لأعلى")} onClick={()=>window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}><ArrowDownLeft size={17}/></button></div></footer>;
}
