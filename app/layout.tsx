import { temporaryStorage } from './storage'
import { Agentation } from 'agentation'
import './style.css'
export const metadata = {title:'Friday reflection'}
export default function Layout({children}: {children:React.ReactNode}) {
  return <html lang="en">
    <body>
      {temporaryStorage && <aside>Temporary preview. Imports and reflections may disappear between requests.</aside>}
      {children}
      {process.env.NODE_ENV === 'development' && <Agentation endpoint="http://localhost:4747" />}
    </body>
  </html>
}
