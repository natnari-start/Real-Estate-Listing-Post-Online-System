import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { supabaseConfig } from './config'
import type { Database } from './database.types'

export async function client() {
  const { url, key } = supabaseConfig()
  const store = await cookies()
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        try {
          values.forEach(({ name, value, options }) => store.set(name, value, options))
        } catch {
          // Server Components cannot write cookies. The proxy refreshes the session.
        }
      },
    },
  })
}

export async function authenticated() {
  const db = await client()
  const { data, error } = await db.auth.getClaims()
  if (error || !data?.claims.sub) redirect('/login')
  return db
}
