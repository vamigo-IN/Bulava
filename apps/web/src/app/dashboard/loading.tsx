function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`rounded-xl bg-gold-200/60 motion-safe:animate-pulse motion-reduce:animate-none ${className}`} />;
}

export default function DashboardLoading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-28 w-full rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    </div>
  );
}
