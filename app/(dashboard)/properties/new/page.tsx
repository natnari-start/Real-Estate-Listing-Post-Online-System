import Link from 'next/link'
import { Button } from '@/components/ui/button'

const responderUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSeinsWWWTIVt-8Pp_Ft_uzZLs0Vj9iSsh1IgGYRGqBgBl9-RA/viewform'

const responsesUrl = 'https://docs.google.com/forms/d/1Q3h9q6jmCqhMwS45ZSls8iSjC5JDCF-tIrJbqvL-TMY/edit#responses'

export default function NewProperty() {
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-900/10 bg-white p-6 sm:p-8">
      <Link href="/properties" className="inline-block text-sm font-medium text-emerald-800 hover:underline">
        ← กลับไปทะเบียนทรัพย์
      </Link>
      <h1 className="mt-4 text-3xl font-bold">เพิ่มทรัพย์</h1>
      <p className="mt-2 text-sm text-slate-600">
        กรอกรายละเอียดในฟอร์มประกาศขายอสังหาริมทรัพย์ ฟอร์มจะเปิดในแท็บใหม่
      </p>
      <Button asChild className="mt-6 w-full sm:w-auto">
        <a href={responderUrl} target="_blank" rel="noopener noreferrer">
          กรอกข้อมูลทรัพย์ผ่าน Google Forms
        </a>
      </Button>
      <p className="mt-4 text-sm">
        <a href={responsesUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-emerald-800 underline">
          ดูคำตอบใน Google Forms (สำหรับผู้มีสิทธิ์)
        </a>
      </p>
    </section>
  )
}
