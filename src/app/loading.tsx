export default function Loading() {
  return (
    <div className="wrap grid min-h-[50vh] place-items-center py-20" aria-busy="true">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-700" role="status" aria-label="Loading" />
    </div>
  );
}
