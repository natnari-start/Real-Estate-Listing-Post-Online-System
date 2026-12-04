'use client'

function groupDigits(value: string) {
  const [whole, fraction] = value.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fraction === undefined ? grouped : grouped + '.' + fraction
}

export function PriceInput({ name, value, placeholder }: {
  name: 'price_sale' | 'price_rent'
  value?: number | null
  placeholder: string
}) {
  let initial = value == null ? '' : value.toLocaleString('en-US', {
    useGrouping: false, maximumFractionDigits: 20,
  })
  if (initial && name === 'price_sale') {
    const [whole, fraction = ''] = initial.split('.')
    const digits = whole.padStart(7, '0')
    initial = (digits.slice(0, -6).replace(/^0+(?=\d)/, '') + '.' + digits.slice(-6) + fraction)
      .replace(/0+$/, '').replace(/\.$/, '')
  }

  return <input
    name={name}
    type="text"
    inputMode="decimal"
    defaultValue={groupDigits(initial)}
    placeholder={placeholder}
    pattern="(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:[.][0-9]*)?|[.][0-9]+"
    onChange={({ currentTarget: input }) => {
      const original = input.value
      const caret = input.selectionStart ?? original.length
      const raw = original.replaceAll(',', '')
      if (!/^\d*(?:\.\d*)?$/.test(raw)) return

      const formatted = groupDigits(raw)
      if (formatted === original) return
      const digitsBeforeCaret = original.slice(0, caret).replaceAll(',', '').length
      let position = 0
      let seen = 0
      while (seen < digitsBeforeCaret && position < formatted.length) {
        if (formatted[position] !== ',') seen++
        position++
      }
      input.value = formatted
      input.setSelectionRange(position, position)
    }}
  />
}
