# Real-Estate-Listing-Post-Online-System
RELMS – Real Estate Listing Management System. Centralized platform for property inventory, status verification calls, Facebook/Line posting, agent workflow, and coordination between owners and team.

## Phase 1 — รันในเครื่อง

ใช้ Node.js 22 ขึ้นไปและ npm

\`\`\`bash
npm ci
cp .env.example .env.local
npm run dev
\`\`\`

ตั้งค่าใน `.env.local` ดังนี้

| ตัวแปร | ค่า |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL ของ Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key ของโปรเจกต์เดียวกัน |
| `NEXT_PUBLIC_SITE_URL` | Base URL ของเว็บ เช่น `http://localhost:3000` |

ใช้ `npm run build` ตรวจ production build และ `npm start` เพื่อเปิด build ที่ตรวจแล้ว สำหรับ Supabase โปรเจกต์ใหม่ให้ apply migration ใน `supabase/migrations` ก่อนเปิดเว็บ สำหรับโปรเจกต์ RELMS เดิม ตรวจ migration history ก่อนเพื่อหลีกเลี่ยงการรัน schema ซ้ำ

ใน Supabase Auth ให้เพิ่ม `http://localhost:3000/auth/confirm` และ URL ยืนยันของ Vercel ที่ใช้จริงใน Redirect URLs ตั้ง Site URL ให้ตรงกับ deployment หลัก ถ้าเปิดการยืนยันอีเมล ให้ตรวจว่า Confirm signup ส่งกลับไปที่ URL ของแอป เส้นทางยืนยันรองรับทั้ง PKCE code และ token hash ทดสอบอีเมลยืนยันกับบัญชีจริงก่อนใช้งานกับทีม

### โครงสร้าง

| Path | หน้าที่ |
|---|---|
| `app/login/`, `app/auth/confirm/` | สมัคร เข้าสู่ระบบ ออกจากระบบ และยืนยันอีเมล |
| `proxy.ts`, `lib/supabase/` | Supabase clients, session refresh, auth guard และ TypeScript types จาก schema |
| `app/(dashboard)/layout.tsx` | Sidebar และ protected layout |
| `app/(dashboard)/dashboard/page.tsx` | แสดงจำนวนทรัพย์ตามสถานะ งานค้าง และการโทรวันนี้ |
| `app/(dashboard)/properties/` | ทะเบียนทรัพย์ ฟอร์ม 8 หมวด CRUD และหน้ารวมประวัติ |
| `app/(dashboard)/calls/page.tsx` | งานโทรถึงกำหนดวันนี้และเลยกำหนด ตามเวลาไทย |
| `components/`, `components/ui/` | ฟอร์มพร้อมสถานะรอ, Realtime refresh, Storage UI และปุ่มแนวทาง shadcn/ui |
| `supabase/migrations/` | SQL schema, constraints, RLS, trigger, bucket และ Realtime publication |

### ทดลองทำงาน

1. สมัครและยืนยันอีเมล จากนั้นเข้าสู่ระบบ
2. เปิดทะเบียนทรัพย์ เพิ่มเจ้าของ แล้วเพิ่มทรัพย์ตัวอย่างและเลือกเจ้าของจากรายการ
3. เปิดรายละเอียดทรัพย์ บันทึกผลการโทรด้วยสถานะจอง และกำหนดวันโทรใหม่ ระบบบันทึกประวัติและปรับสถานะกับวันนัดในธุรกรรมเดียว
4. ตรวจจำนวนทรัพย์ใน Dashboard และรายการต้องโทรวันนี้ จากนั้นทดลองบันทึกร่างประกาศ ลิงก์ที่โพสต์เอง และการประสานงานจากหน้าทรัพย์
5. ทดลองด้วยบัญชีอีกบัญชี ซึ่งควรเห็นเพียงข้อมูลใน workspace ของตน

### สิทธิ์และการเตรียมใช้งานทีม

สมาชิกที่สมัครเองเริ่มใน workspace ส่วนตัว เจ้าของโปรเจกต์ Supabase สามารถกำหนด `profiles.workspace_id` ให้สมาชิกทีมที่ตรวจสอบแล้วใช้ workspace เดียวกันก่อนเริ่มนำข้อมูลเข้า สมาชิกทั่วไปอ่านโปรไฟล์ตนเองได้และแก้ workspace เองไม่ได้ สมาชิกใน workspace มีสิทธิ์ทำงานร่วมกันในข้อมูลชุดเดียวกัน ระยะนี้ยังไม่มีหน้าจอเชิญสมาชิก/จัดการบทบาท ผู้ดูแลควรวางแผนย้ายข้อมูลก่อนเปลี่ยน workspace ของบัญชีที่มีข้อมูลแล้ว

รูปอัปโหลดอยู่ใน bucket ส่วนตัวและเปิดผ่านลิงก์มีอายุ รายการโทร ประกาศ งาน และการประสานงานบนหน้ารายละเอียดแสดงไม่เกิน 50 รายการต่อประเภท
