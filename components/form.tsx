'use client'

import { startTransition, useActionState, type ReactNode } from 'react'
import { Button } from './ui/button'
export type State = { message?: string }

export function ActionForm({ action, children, label, danger = false, sticky = false }: {
  action: (state: State, data: FormData) => Promise<State>
  children?: ReactNode
  label: string
  danger?: boolean
  sticky?: boolean
}) {
  const [state, submit, pending] = useActionState(action, {})
  return <form action={submit} className="grid gap-4"
    onSubmit={sticky ? (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      startTransition(() => submit(data))
    } : undefined}
    onInvalidCapture={sticky ? (event) => {
      if (!(event.target instanceof HTMLElement)) return
      const details = event.target.closest('details')
      if (details) details.open = true
    } : undefined}>
    {children}
    <div className={sticky ? 'sticky bottom-0 z-10 grid gap-2 rounded-xl border border-emerald-900/10 bg-white p-3 shadow-md sm:px-5' : 'grid gap-3'}>
      {state.message && <p role="status" className="rounded-md bg-amber-50 p-3 text-amber-950">{state.message}</p>}
      <div className={sticky ? 'flex justify-end' : undefined}>
        <Button className={sticky ? 'w-full sm:w-auto' : undefined} variant={danger ? 'destructive' : 'default'} disabled={pending}>
          {pending ? 'กำลังบันทึก…' : label}
        </Button>
      </div>
    </div>
  </form>
}
