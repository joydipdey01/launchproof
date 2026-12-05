"use client";
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap section text-center">
      <h1 className="text-3xl">Something went wrong</h1>
      <p className="mt-3 text-ink-soft">Please try again. If it keeps happening, come back in a few minutes.</p>
      <button onClick={reset} className="btn-primary mt-6">Try again</button>
    </div>
  );
}
