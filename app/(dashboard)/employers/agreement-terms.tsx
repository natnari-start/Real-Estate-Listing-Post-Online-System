import { commissionBands } from '@/lib/employer-agreements'
import type { Json } from '@/lib/supabase/database.types'

export function AgreementTerms({ terms, items }: {
  terms: { item_code: string; value: Json }[]
  items: { code: string; label: string; unit: string | null }[]
}) {
  return <dl className="grid gap-2">
    {items.map(item => {
      const term = terms.find(({ item_code }) => item_code === item.code)
      if (!term) return null
      const { value } = term
      const bands = commissionBands.safeParse(value)
      return <div key={item.code}>
        <dt className="font-medium">{item.label}</dt>
        <dd className="whitespace-pre-wrap break-words">
          {bands.success ? <ul className="list-disc pl-5">
            {bands.data.map(({ min, max, percent }) => <li key={min}>
              {min.toLocaleString('th-TH')}{max === null ? ' ขึ้นไป' : ' ถึงต่ำกว่า ' + max.toLocaleString('th-TH')} บาท/เดือน · {percent}%
            </li>)}
          </ul> : typeof value === 'boolean' ? value ? 'ใช่' : 'ไม่ใช่'
            : typeof value === 'number' ? value.toLocaleString('th-TH') + ' ' + (item.unit ?? '')
            : typeof value === 'string' ? value : '—'}
        </dd>
      </div>
    })}
  </dl>
}
