function Skeleton({ className }: { className: string }) {
  return <div aria-hidden="true" className={`rounded-lg bg-stone-200 motion-safe:animate-pulse motion-reduce:animate-none ${className}`} />;
}

export default function ConsoleLoading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
