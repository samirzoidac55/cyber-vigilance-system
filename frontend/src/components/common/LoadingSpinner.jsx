export default function LoadingSpinner({ size = 'md', text = '' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div
        className={`${sizes[size]} animate-spin rounded-full border-2 border-[#243044] border-t-[#3B82F6]`}
      />
      {text && <p className="text-sm text-gray-400">{text}</p>}
    </div>
  );
}

export function PageLoader({ text = 'Chargement...' }) {
  return (
    <div className="flex h-64 items-center justify-center">
      <LoadingSpinner size="lg" text={text} />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex gap-4 p-4">
      <div className="skeleton h-4 w-24 rounded" />
      <div className="skeleton h-4 flex-1 rounded" />
      <div className="skeleton h-4 w-20 rounded" />
      <div className="skeleton h-4 w-16 rounded" />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-[#243044] bg-[#111827] p-5">
      <div className="skeleton h-4 w-32 rounded mb-3" />
      <div className="skeleton h-8 w-20 rounded mb-2" />
      <div className="skeleton h-3 w-24 rounded" />
    </div>
  );
}
