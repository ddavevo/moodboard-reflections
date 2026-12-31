/**
 * ErrorPage
 *
 * Offers a retry when the page fails to render.
 *
 * Receives:
 * - reset: Next.js gives the button a way to retry the failed route.
 *
 * Sends out:
 * - Calls reset() when the user chooses Try again.
 *
 * Used by:
 * - Next.js route error boundary
 */
'use client'

import { Button } from '@/app/_components/ui/button'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg p-8">
      <h1>Couldn’t open the board</h1>
      <p className="my-4">Check that your browser allows site storage and has space available. Clearing site data will erase local reflections.</p>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
