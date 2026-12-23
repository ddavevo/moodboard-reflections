import { readFile } from 'node:fs/promises'

// Keep the prototype's pointer handlers and global CSS inside a sandbox.
export async function GET() {
  if (process.env.NODE_ENV !== 'development') return new Response(null,{status:404})
  const [html,css,js] = await Promise.all(['index.html','style.css','app.js'].map(file =>
    readFile(process.cwd()+'/app/reflection/simulate/studio/'+file,'utf8')))
  return new Response(html.replace('/* styles */',()=>css).replace('/* script */',()=>js),{
    headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
  })
}
