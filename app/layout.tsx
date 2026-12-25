// Wrap each page in the shared document and enable feedback tools during development.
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
