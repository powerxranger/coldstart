export default function AppLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="space-y-3 border-b border-ink/10 pb-7">
        <div className="h-2.5 w-28 rounded-full bg-ink/8" />
        <div className="h-9 w-2/3 max-w-md rounded-lg bg-ink/8" />
        <div className="h-3 w-full max-w-xl rounded-full bg-ink/6" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-20 rounded-xl border border-ink/8 bg-ink/[0.02]" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="h-48 rounded-2xl border border-ink/8 bg-ink/[0.02]" />
        ))}
      </div>
    </div>
  );
}
