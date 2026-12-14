import { imageDirectory } from '../../storage.ts'
import { readFile } from 'node:fs/promises'

export async function GET(_: Request, {params}: {params: Promise<{file:string}>}) {
  const {file} = await params
  const match = /^\d+\.(jpeg|png|webp|gif|avif)$/.exec(file)
  if (!match) return new Response(null, {status:404})
  try {
    const bytes = await readFile(imageDirectory + '/' + file)
    return new Response(new Uint8Array(bytes), {headers:{'Content-Type':'image/' + match[1]}})
  } catch {
    return new Response(null, {status:404})
  }
}
