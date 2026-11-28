export default function Loading() {
  return <main className="route-loading" aria-busy="true" aria-label="Loading SpendDesk">
    <div className="skeleton-line skeleton-kicker" />
    <div className="skeleton-line skeleton-title" />
    <div className="skeleton-line skeleton-copy" />
    <div className="skeleton-grid">{[0,1,2,3].map((item)=><div className="skeleton-block" key={item}/>)}</div>
    <div className="skeleton-block skeleton-table" />
  </main>;
}
