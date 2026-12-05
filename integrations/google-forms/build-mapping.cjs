const { readFileSync } = require('node:fs')
const { propertyQuestions } = require('../../lib/form-property-fields.ts')

const input = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const mapping = {}
const mappedIds = new Set()
for (const [key, title, kind] of propertyQuestions) {
  const matches = input.items.filter((item) => item.title.trim() === title)
  if (matches.length !== 1) throw new Error('Expected one question titled ' + title)
  const item = matches[0]
  if (!/^-?\d+$/.test(item.id) || mappedIds.has(item.id)) throw new Error('Invalid or duplicate ID for ' + title)
  if (kind === 'files' && item.type !== 'FILE_UPLOAD') throw new Error('Expected file upload for ' + title)
  if (Array.isArray(kind) && (item.type !== 'MULTIPLE_CHOICE' || JSON.stringify(item.options) !== JSON.stringify(kind))) {
    throw new Error('Choices changed for ' + title)
  }
  if (typeof kind === 'string' && kind !== 'files' && !['TEXT', 'PARAGRAPH_TEXT', 'DATE'].includes(item.type)) {
    throw new Error('Unexpected item type for ' + title)
  }
  mappedIds.add(item.id)
  mapping[key] = item.id
}
const extra = input.items.filter((item) => !mappedIds.has(item.id) && !['IMAGE', 'VIDEO', 'PAGE_BREAK', 'SECTION_HEADER'].includes(item.type))
if (extra.length) throw new Error('Unmapped questions: ' + extra.map((item) => item.title).join(', '))
process.stdout.write(JSON.stringify({ formId: input.formId, mapping }, null, 2) + '\n')
