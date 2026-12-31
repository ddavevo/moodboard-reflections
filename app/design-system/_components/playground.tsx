/**
 * Playground — DesignSystemPage supplies theme names and CSS values.
 * Keeps the view, search and temporary token edits here. No refs, callbacks or saves.
 * Restores the page theme on exit, including controls rendered outside the preview.
 */
'use client'

import { PageLayout } from '@/app/_components/page-layout'
import { useEffect, useState } from 'react'
import { Button } from '@/app/_components/ui/button'
import { Input } from '@/app/_components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/app/_components/ui/toggle-group'
import { ApplicationExamples } from './application/application-examples'
import { Examples } from './examples'

export function Playground({ tokens }: { tokens: { name: string, value: string }[] }) {
  const [view, setView] = useState('components')
  const [search, setSearch] = useState('')
  const [edits, setEdits] = useState<Record<string, string>>({})
  const matches = tokens.filter(({ name, value }) =>
    [name, value, edits[name] ?? ''].some(text => text.toLowerCase().includes(search.trim().toLowerCase())))

  useEffect(() => {
    // Radix menus and dialogs are mounted under body.
    const style = document.documentElement.style
    const previous = Object.keys(edits).map(name => [name, style.getPropertyValue(name)])
    for (const [name, value] of Object.entries(edits)) style.setProperty(name, value)
    return () => {
      for (const [name, value] of previous) style.setProperty(name, value)
    }
  }, [edits])

  return (
    <PageLayout data-slot="design-system" className="mx-auto grid max-w-6xl gap-8 px-5 py-10"
      headerClassName="grid gap-3"
      contentClassName="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)]"
      header={
        <>
          <p>Development / UI reference</p>
          <h1>Design system</h1>
          <ToggleGroup label="Reference view" value={view} onValueChange={setView} className="flex-wrap gap-2">
            <ToggleGroupItem value="components">UI Components</ToggleGroupItem>
            <ToggleGroupItem value="application">Application Components</ToggleGroupItem>
            <ToggleGroupItem value="tokens">Theme tokens ({tokens.length})</ToggleGroupItem>
          </ToggleGroup>
        </>
      }>
      <aside data-slot="theme-preview" className="grid gap-4 rounded-xl border border-border bg-surface p-5 md:sticky md:top-6">
        <h2>Live theme</h2>
        {tokens.filter(token => ['--color-primary', '--color-background', '--color-selection', '--radius-md'].includes(token.name))
          .map(({ name, value }) => {
            const current = edits[name] ?? value
            const radius = name === '--radius-md'
            return (
              <label key={name} className="grid gap-1">
                <code className="text-xs">{name}</code>
                <span className="flex items-center justify-between gap-2">
                  <input aria-label={name} type={radius ? 'range' : 'color'} min={0} max={32}
                    value={radius ? parseFloat(current) : current}
                    onChange={event => setEdits({ ...edits, [name]: event.target.value + (radius ? 'px' : '') })} />
                  {current}
                </span>
              </label>
            )
          })}
        <Button variant="secondary" onClick={() => setEdits({})}>Reset theme</Button>
        <p>Preview only. Edit <code>app/style.css</code> to keep changes.</p>
      </aside>
      <section hidden={view !== 'components'} className="min-w-0">
        <p>Find these files in <code>app/_components/ui/</code></p>
        <Examples />
      </section>
      {view === 'application' && <ApplicationExamples />}
      <section hidden={view !== 'tokens'} className="min-w-0">
        <Input type="search" aria-label="Search tokens" placeholder="Search by name or value"
          value={search} onChange={event => setSearch(event.target.value)} />
        <dl data-slot="token-list" className="mt-4 divide-y divide-divider font-mono text-xs">
          {matches.map(({ name, value }) => (
            <div key={name} className="flex flex-wrap items-center justify-between gap-2 py-3 wrap-anywhere">
              <dt className="flex items-center gap-2">
                {name.startsWith('--color-') && <span className="size-5 rounded-full border border-border"
                  style={{ backgroundColor: 'var(' + name + ')' }} />}
                {name}
              </dt>
              <dd>{edits[name] ?? value}</dd>
            </div>
          ))}
        </dl>
        {!matches.length && <p>No matching tokens.</p>}
      </section>
    </PageLayout>
  )
}
