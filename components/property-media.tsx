'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { browserClient } from '@/lib/supabase/browser'
import { Button } from './ui/button'

const formats = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const

export function PropertyMedia({ folder }: { folder: string }) {
  const [images, setImages] = useState<Array<{ name: string; url: string }>>([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let active = true
    async function load() {
      const bucket = browserClient().storage.from('property-media')
      const { data: files, error } = await bucket.list(folder, { limit: 100, sortBy: {column:'created_at',order:'desc'} })
      if (!active) return
      if (error) { setMessage('โหลดรูปไม่สำเร็จ'); return }
      if (!files.length) { setImages([]); return }
      const { data: signed, error: signingError } = await bucket.createSignedUrls(files.map(file => folder + '/' + file.name), 1800)
      if (!active) return
      if (signingError || !signed) { setMessage('เปิดลิงก์รูปไม่สำเร็จ'); return }
      setImages(signed.flatMap((file, index) => file.signedUrl ? [{ name: files[index].name, url: file.signedUrl }] : []))
    }
    void load()
    return () => { active = false }
  }, [folder, revision])

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const file = new FormData(form).get('photo')
    if (!(file instanceof File) || !file.size || file.size > 10 * 1024 * 1024 || !Object.hasOwn(formats,file.type)) {
      setMessage('เลือกรูป JPEG, PNG หรือ WebP ขนาดไม่เกิน 10 MB')
      return
    }
    setBusy(true)
    try {
      const extension = formats[file.type as keyof typeof formats]
      const { error } = await browserClient().storage.from('property-media').upload(folder + '/' + crypto.randomUUID() + '.' + extension, file)
      setMessage(error ? 'อัปโหลดรูปไม่สำเร็จ' : 'อัปโหลดรูปแล้ว')
      if (!error) { form.reset(); setRevision(value => value + 1) }
    } finally { setBusy(false) }
  }

  async function remove(name: string) {
    setBusy(true)
    try {
      const { error } = await browserClient().storage.from('property-media').remove([folder + '/' + name])
      setMessage(error ? 'ลบรูปไม่สำเร็จ' : 'ลบรูปแล้ว')
      if (!error) setRevision(value => value + 1)
    } finally { setBusy(false) }
  }

  return <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="text-xl font-semibold">รูปทรัพย์</h2>
    <form onSubmit={upload} className="flex flex-wrap items-end gap-3">
      <label>เลือกรูป<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
      <Button disabled={busy}>อัปโหลดรูป</Button>
    </form>
    {message && <p role="status">{message}</p>}
    {images.length > 0 && <ul className="space-y-2">{images.map(({ name, url }, index) => <li key={name} className="flex items-center gap-3">
      <a className="text-teal-800 underline" href={url}>เปิดรูปที่ {index + 1}</a>
      <Button type="button" variant="outline" disabled={busy} onClick={() => void remove(name)}>ลบรูป</Button>
    </li>)}</ul>}
  </section>
}
