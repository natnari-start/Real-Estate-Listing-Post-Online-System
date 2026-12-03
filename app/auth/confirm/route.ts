import { NextResponse, type NextRequest } from 'next/server'
import { client } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const db = await client()
  const code = params.get('code')
  const tokenHash = params.get('token_hash')
  const result = code
    ? await db.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await db.auth.verifyOtp({ token_hash: tokenHash, type: 'email' })
      : null
  return NextResponse.redirect(new URL(result && !result.error ? '/dashboard' : '/login?error=confirmation', request.url))
}
