/**
 * Root layout
 *
 * Wraps every page in the same document.
 *
 * Receives:
 * - children: The active page supplied by Next.js.
 *
 * Sends out:
 * - Renders the page and adds Agentation during development.
 *
 * Used by:
 * - Next.js App Router
 */
import { Agentation } from 'agentation'
import './style.css'
export const metadata = {title:'Moodboard Reflections'}
export default function Layout({children}: {children:React.ReactNode}) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.NODE_ENV === 'development' && <Agentation endpoint="http://localhost:4747" />}
      </body>
    </html>
  );
}
