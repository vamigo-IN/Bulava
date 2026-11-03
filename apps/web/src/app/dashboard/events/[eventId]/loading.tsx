function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`rounded-xl bg-gold-200/60 motion-safe:animate-pulse motion-reduce:animate-none ${className}`} />;
}

export default function EventLoading() {
  return (
    <div aria-busy="true" className="space-y-5">
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
      <Skeleton className="h-64 w-full rounded-3xl" />
    </div>
  );
}
