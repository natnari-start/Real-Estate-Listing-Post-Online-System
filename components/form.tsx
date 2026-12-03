'use client'

import { useActionState, type ReactNode } from 'react'
import { Button } from './ui/button'
export type State = { message?: string }

export function ActionForm({ action, children, label, danger = false }: {
  action: (state: State, data: FormData) => Promise<State>
  children?: ReactNode
  label: string
  danger?: boolean
}) {
  const [state, submit, pending] = useActionState(action, {})
  return <form action={submit} className="grid gap-4">
    {children}
    {state.message && <p role="status" className="rounded-md bg-amber-50 p-3 text-amber-950">{state.message}</p>}
    <div><Button variant={danger ? 'destructive' : 'default'} disabled={pending}>{pending ? 'กำลังบันทึก…' : label}</Button></div>
  </form>
}
