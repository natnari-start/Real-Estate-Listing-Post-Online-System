import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { supabaseConfig } from './lib/supabase/config'

export async function proxy(request: NextRequest) {
  const { url, key } = supabaseConfig()
  let response = NextResponse.next({ request })
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (values, headers) => {
        values.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })
  await db.auth.getClaims()
  return response
}

export const config = { matcher: ['/dashboard/:path*', '/properties/:path*', '/posting-websites', '/login/new-password'] }
