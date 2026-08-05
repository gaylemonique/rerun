const staggerClasses = [
  "stagger-1",
  "stagger-2",
  "stagger-3",
  "stagger-4",
  "stagger-5",
  "stagger-6",
] as const

type SkeletonProps = {
  className?: string
}

export const Skeleton = ({ className = "" }: SkeletonProps) => (
  <div
    className={`animate-shimmer rounded-md bg-rule ${className}`}
    aria-hidden="true"
  />
)

export const PosterGridSkeleton = ({ count = 6 }: { count?: number }) => (
  <div
    className="grid grid-cols-2 gap-3 px-4 pb-6 lg:grid-cols-4 lg:gap-4 lg:px-6 xl:grid-cols-5"
    aria-label="Loading shows"
  >
    {Array.from({ length: count }).map((_, i) => (
      <Skeleton
        key={i}
        className={`aspect-[2/3] animate-scale-in ${staggerClasses[Math.min(i, 5)]}`}
      />
    ))}
  </div>
)

export const ActivitySkeleton = () => (
  <div className="mt-3 flex flex-col gap-3 px-4" aria-label="Loading activity">
    {Array.from({ length: 3 }).map((_, i) => (
      <div
        key={i}
        className={`flex items-start gap-3 rounded-lg border border-rule bg-bg p-3 animate-scale-in ${staggerClasses[i]}`}
      >
        <Skeleton className="h-12 w-9 shrink-0 rounded" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-2 w-1/4" />
        </div>
      </div>
    ))}
  </div>
)
