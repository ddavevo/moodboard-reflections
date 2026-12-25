// Keep checking for new pins separate from importing them. Home supplies both operations.
'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

function ImportButton() {
  const {pending} = useFormStatus()
  return (
    <button className="secondary" disabled={pending}>
      {pending ? 'Importing…' : 'Import week'}
    </button>
  );
}

export function PinImport({check, save}: {check: ()=> Promise<string>, save: ()=>Promise<void>}) {
  const [message, run, pending] = useActionState(check, '')
  
  return (
    <div className="pin-import flex flex-wrap items-center gap-3">
      <form action={run}>
        <button className="secondary" disabled={pending}>
          {pending ? 'Checking…' : 'Check for new pins'}
        </button>
      </form>

      <form action={save}>
        <ImportButton/>
      </form>
      
      <p role="status">
        {!pending && message}
      </p>
    </div>
  );
}
