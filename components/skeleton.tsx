type Shape="card"|"line"|"control"|"image";
export function Skeleton({shape="line"}:{shape?:Shape}){
  return <span className="skeleton" data-shape={shape} aria-hidden="true"/>;
}

export function CheckoutSkeleton({label="Loading checkout"}:{label?:string}){
  return <main className="container utility checkout-page" role="status" aria-label={label} aria-busy="true">
    <div className="checkout-heading"><Skeleton shape="line"/></div>
    <div className="checkout-grid">
      <section className="checkout-form"><div className="field-grid">{Array.from({length:6},(_,i)=><Skeleton shape="control" key={i}/>)}</div></section>
      <aside className="order-summary">
        <div className="summary-line"><Skeleton shape="image"/><Skeleton shape="line"/></div>
        <Skeleton shape="control"/><Skeleton shape="line"/>
      </aside>
    </div>
  </main>;
}
