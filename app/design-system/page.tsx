/**
 * DesignSystemPage — development route for inspecting shared controls.
 * No props, state, refs or saves. Reads the theme and passes declarations to Playground.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { notFound } from 'next/navigation'
import { Playground } from './_components/playground'

export default async function DesignSystemPage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  const css = await readFile(join(process.cwd(), 'app/style.css'), 'utf8')
  const theme = css.match(/@theme static\s*\{([^}]*)\}/)?.[1] ?? ''
  const tokens = Array.from(theme.matchAll(/(--[\w-]+):\s*([^;]+);/g),
    ([, name, value]) => ({ name, value: value.trim() }))

  return <Playground tokens={tokens} />
}
