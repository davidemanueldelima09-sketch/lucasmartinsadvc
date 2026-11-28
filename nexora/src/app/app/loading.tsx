import { Skeleton, TableSkeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="animate-fade-in">
      <Skeleton className="mb-2 h-6 w-48" />
      <Skeleton className="mb-8 h-4 w-80" />
      <div className="rounded-xl border border-border bg-surface"><TableSkeleton /></div>
    </div>
  );
}
