"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <h1 className="text-3xl font-semibold">Something went wrong</h1>
        <p className="mt-3 text-muted">Please try again. If the problem continues, contact support.</p>
        <div className="mt-7 flex justify-center gap-3"><button className="btn btn-primary" onClick={reset}>Try again</button><a href="/" className="btn btn-outline">Go home</a></div>
      </div>
    </main>
  );
}
