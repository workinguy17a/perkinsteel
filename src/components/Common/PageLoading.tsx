export default function PageLoading() {
  return (
    <div
      className="mx-auto flex min-h-[45vh] max-w-7xl items-center justify-center px-4"
      role="status"
      aria-live="polite"
      aria-label="Loading page"
    >
      <div className="flex items-center gap-3 text-gray-600">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-red-700" />
        <span>Loading…</span>
      </div>
    </div>
  );
}
