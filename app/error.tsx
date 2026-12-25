// Give the user a way to retry rendering after a route error.
'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg p-8">
      <h1>Couldn’t open the board</h1>
      <p className="my-4">Check that your browser allows site storage and has space available. Clearing site data will erase local reflections.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
