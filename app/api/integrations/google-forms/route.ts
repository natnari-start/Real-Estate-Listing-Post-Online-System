import { createHash, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { allPropertyQuestions, directPropertyKeys, parsePropertyAnswer, propertyQuestions } from '@/lib/form-property-fields'
import { relposFormId, relposFormItems } from '@/lib/relpos-form-items'

const identifier = z.string().min(1).max(256).regex(/^[A-Za-z0-9_-]+$/)
const base = z.object({ formId: identifier, responseId: identifier })
const requestSchema = z.discriminatedUnion('action', [
  base.extend({
    action: z.literal('register'),
    submittedAt: z.iso.datetime(),
    answers: z.record(z.string().regex(/^-?\d+$/), z.unknown()),
  }),
  base.extend({ action: z.enum(['complete', 'failed']) }),
])

const attachmentSchema = z.object({
  file_id: identifier,
  name: z.string().min(1).max(1024),
  mime_type: z.string().min(1).max(255),
  size: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
}).strict()

const metadataRequest = z.object({
  form_id: identifier,
  response_id: identifier,
  submitted_at: z.iso.datetime(),
  respondent_email: z.email().max(254).optional(),
  answers: z.record(z.string().regex(/^-?\d+$/), z.unknown()),
  source: z.literal('google_forms'),
})

function digest(value: string) {
  return createHash('sha256').update(value).digest()
}

function receiveAnswers(answers: Record<string, unknown>, mapping: Record<string, unknown>, metadataOnly: boolean, formId: string) {
  const details: Record<string, string | number | null> = {}
  const direct: Record<string, string | number | null> = {}
  let files: string[] = []
  let attachments: z.infer<typeof attachmentSchema>[] = []
  const ids = new Set<string>()
  const currentForm = formId === relposFormId || formId === process.env.RELPOS_TEST_FORM_ID
  const fields = currentForm
    ? relposFormItems.map(([key, id]) => {
        const question = allPropertyQuestions.find(([field]) => field === key)
        if (!question) throw new Error('invalid_mapping')
        const kind = question[2]
        return { key, id, kind: Array.isArray(kind) ? 'text' as const : kind }
      })
    : propertyQuestions.map(([key, , kind]) => ({ key, id: mapping[key], kind }))
  for (const { key, id, kind } of fields) {
    if (typeof id !== 'string' || !/^-?\d+$/.test(id) || ids.has(id)) throw new Error('invalid_mapping')
    ids.add(id)
    const raw = answers[id]
    if (kind === 'files') {
      if (metadataOnly) {
        attachments = z.array(attachmentSchema).max(10).parse(raw ?? [])
        if (new Set(attachments.map((file) => file.file_id)).size !== attachments.length) throw new Error('duplicate_file')
      } else {
        files = [...new Set(z.array(identifier).max(10).parse(raw ?? []))]
      }
    } else {
      const normalized = kind === 'text' && Array.isArray(raw) && raw.every((part) => typeof part === 'string')
        ? raw.join('\n')
        : raw
      const parsed = parsePropertyAnswer(normalized, kind)
      const value = currentForm && key === 'price_sale' && typeof parsed === 'number'
        ? Math.round(parsed * 100_000_000) / 100
        : parsed
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('invalid_number')
      if (directPropertyKeys.some((column) => column === key)) direct[key] = value
      else details[key] = value
    }
  }
  if (Object.keys(answers).some((id) => !ids.has(id))) throw new Error('unmapped_answer')
  if (!direct.property_type || !direct.province || direct.price_sale === null || !details.contact_name || !details.contact_channel) {
    throw new Error('required_answer')
  }
  return {
    files,
    attachments,
    property: {
      ...direct,
      title: [direct.property_type, direct.project_name || direct.province].join(' · ').slice(0, 200),
      condition: details.physical_status === 'มือหนึ่ง' ? 'new' : details.physical_status === 'มือสอง' ? 'resale' : null,
      form_details: details,
    },
  }
}

export async function POST(request: Request) {
  const secret = process.env.RELPOS_FORMS_SECRET
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVER_SECRET_KEY
  const workspace = z.uuid().safeParse(process.env.RELPOS_FORMS_WORKSPACE_ID)
  if (!secret || secret.length < 32 || !url || !key || !workspace.success || !process.env.RELPOS_FORMS_FORM_ID) {
    return Response.json({ error: 'integration_unconfigured' }, { status: 503 })
  }
  const authorization = digest(request.headers.get('authorization') ?? '')
  const testSecret = process.env.RELPOS_TEST_FORM_SECRET
  const primaryAccess = timingSafeEqual(authorization, digest('Bearer ' + secret))
  const testAccess = !!testSecret && testSecret.length >= 32
    && timingSafeEqual(authorization, digest('Bearer ' + testSecret))
  if (!primaryAccess && !testAccess) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const raw = await request.json().catch(() => null)
  const meta = metadataRequest.safeParse(raw)
  const parsed = requestSchema.safeParse(meta.success ? {
    action: 'register',
    formId: meta.data.form_id,
    responseId: meta.data.response_id,
    submittedAt: meta.data.submitted_at,
    answers: meta.data.answers,
  } : raw)
  const testForm = process.env.RELPOS_TEST_FORM_ID
  const primaryForm = process.env.RELPOS_FORMS_FORM_ID
  if (!parsed.success || !(
    (primaryAccess && parsed.data.formId === primaryForm)
    || (testAccess && meta.success && testForm && testForm !== primaryForm && parsed.data.formId === testForm)
  )) {
    return Response.json({ error: 'invalid_request' }, { status: 400 })
  }
  const input = parsed.data
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const receipts = () => db.from('relpos_form_submissions').select('*')
    .eq('form_id', input.formId).eq('response_id', input.responseId)
  const updateStatus = (status: string) => db.from('relpos_form_submissions').update({ sync_status: status })
    .eq('form_id', input.formId).eq('response_id', input.responseId).neq('sync_status', 'complete')
  const retryable = () => Response.json({ error: 'sync_failed' }, { status: 502 })

  const existing = await receipts().maybeSingle()
  if (existing.error) return retryable()
  let receipt = existing.data
  if (!receipt && input.action === 'register') {
    let values: ReturnType<typeof receiveAnswers>
    try {
      values = receiveAnswers(input.answers, JSON.parse(process.env.RELPOS_FORMS_ITEM_MAP ?? '{}'), meta.success, input.formId)
    } catch {
      return Response.json({ error: 'invalid_answers_or_mapping' }, { status: 422 })
    }
    const args = {
      target_form: input.formId, target_response: input.responseId, submitted: input.submittedAt,
      target_workspace: workspace.data, property_values: values.property,
    }
    const result = meta.success
      ? await db.rpc('relpos_register_form_metadata', {
          ...args, email: meta.data.respondent_email ?? null, attachment_metadata: values.attachments,
        }).single()
      : await db.rpc('relpos_register_form_submission', { ...args, expected_files: values.files }).single()
    if (result.error) return retryable()
    receipt = result.data
  }
  if (!receipt) return Response.json({ error: 'submission_not_registered' }, { status: 404 })
  if (receipt.workspace_id !== workspace.data) return Response.json({ error: 'workspace_mismatch' }, { status: 409 })
  if (!receipt.property_id) return Response.json({ propertyId: null, status: 'deleted' })
  if (receipt.sync_status === 'complete') return Response.json({ propertyId: receipt.property_id, status: 'complete' })
  if (meta.success) return Response.json({ error: 'legacy_submission_incomplete' }, { status: 409 })
  if (input.action === 'failed') {
    const { error } = await updateStatus('failed')
    return error ? retryable() : Response.json({ propertyId: receipt.property_id, status: 'failed' })
  }

  const bucket = db.storage.from('property-media')
  const folder = receipt.workspace_id + '/' + receipt.property_id
  const names = (receipt.file_ids as string[]).map((id) => ({ id, name: 'form-' + digest(id).toString('hex') }))
  const listed = await bucket.list(folder, { search: 'form-', limit: 100 })
  if (listed.error) return retryable()
  const missing = names.filter(({ name }) => !listed.data.some((object) => object.name === name))
  if (input.action === 'complete' && missing.length) {
    return Response.json({ error: 'files_missing' }, { status: 409 })
  }
  if (!missing.length) {
    const { error } = await updateStatus('complete')
    return error ? retryable() : Response.json({ propertyId: receipt.property_id, status: 'complete' })
  }

  const uploads = await Promise.all(missing.map(async ({ id, name }) => {
    const signed = await bucket.createSignedUploadUrl(folder + '/' + name)
    return { id, url: signed.data?.signedUrl }
  }))
  if (uploads.some(({ url }) => !url)) return retryable()
  return Response.json({ propertyId: receipt.property_id, status: 'pending', uploads })
}
