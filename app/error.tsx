"use client";

export default function Error({ retry }: { retry: () => void }) {
  return (
    <main className="grid flex-1 place-content-center justify-items-center gap-4 px-6 py-24 text-center">
      <h1 className="text-2xl font-medium">Something went wrong</h1>
      <p className="text-bone-dim">Try again in a moment.</p>
      <button type="button" className="btn btn-gold" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
