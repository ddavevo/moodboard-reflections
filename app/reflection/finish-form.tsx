'use client'

import { useActionState } from 'react'
import { finish } from './actions'

export function FinishForm({start}:{start:string}) {
  const [error,submit,pending] = useActionState(finish.bind(null,start), '')
  return <form action={submit} className="text-right">
    <button disabled={pending}>{pending ? 'Saving…' : 'Complete week'}</button>
    {error && <p role="alert" className="mt-2">{error}</p>}
  </form>
}
