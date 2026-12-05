# ติดตั้ง Google Forms webhook สำหรับ RELPOS

ฟอร์ม **ประกาศขายอสังหาริมทรัพย์** ใช้ Form ID `1Q3h9q6jmCqhMwS45ZSls8iSjC5JDCF-tIrJbqvL-TMY` [เปิดหน้าแก้ไขฟอร์ม](https://docs.google.com/forms/d/1Q3h9q6jmCqhMwS45ZSls8iSjC5JDCF-tIrJbqvL-TMY/edit)

## ตั้งค่า RELPOS และ Supabase

1. ลง migrations ตามลำดับใน Supabase ที่ใช้กับ deployment นี้ ตรวจว่ามี RPC `relpos_register_form_metadata` และตาราง `relpos_form_submissions` ก่อนเปิด trigger
2. สร้าง secret แบบสุ่มด้วย `openssl rand -hex 32` แล้วตั้งเป็น `RELPOS_FORMS_SECRET` ใน environment ฝั่งเซิร์ฟเวอร์ของ RELPOS ใช้ค่าเดียวกันสำหรับ `WEBHOOK_SECRET` ใน Script Properties
3. ตั้ง `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVER_SECRET_KEY` และ `RELPOS_FORMS_WORKSPACE_ID` ให้ตรงกับ Supabase และ workspace ที่รับรายการ ตั้ง `RELPOS_FORMS_FORM_ID` เป็น Form ID ข้างต้น
4. วาง [Code.gs](Code.gs) ใน Script Editor ที่ผูกกับฟอร์ม แล้วรัน `logAllItemIds` เปิด Execution log และตรวจเทียบตำแหน่งกับฟิลด์ใน [MAPPING.md](MAPPING.md) กำหนด `RELPOS_FORMS_ITEM_MAP` เป็น JSON object ที่มีคีย์ฟิลด์ RELPOS ครบและค่าเป็น Item ID แบบ string เช่น `{"photos":"123456","property_type":"234567"}` ตัวอย่างนี้ใช้ ID สมมติและแสดงเพียงสองคีย์ ให้ตรวจ ID จริงก่อนบันทึก ระบบรับคำตอบด้วย ID เท่านั้น
5. Deploy โค้ด backend พร้อม environment ข้างต้น ใช้ URL HTTPS ของ deployment ที่ Apps Script เข้าถึง endpoint ได้

## ติดตั้งในฟอร์ม

1. เปิดฟอร์มในโหมดแก้ไข เลือก **⋮ → Script editor** วาง `Code.gs` แล้วบันทึก
2. เปิด **Project Settings → Script Properties** แล้วเพิ่มค่าตามตาราง
3. เลือก `installTrigger` แล้วกด **Run** ใช้บัญชีเจ้าของฟอร์มหรือบัญชีที่ได้รับสิทธิ์อ่านฟอร์มและไฟล์แนบ ตรวจรายการสิทธิ์ของ Google ก่อนอนุญาต แล้วรันอีกครั้งหากรอบแรกหยุดเพื่อขอสิทธิ์
4. เปิด **Triggers** เพื่อตรวจว่ามี handler `onRelposFormSubmit`, event source **From form**, event type **On form submit** หนึ่งรายการสำหรับบัญชีที่ติดตั้ง หากเคยติดตั้ง handler รุ่นเดิม ให้เจ้าของ trigger ตรวจและปิดรุ่นเดิมหลังย้ายเรียบร้อย

| Script Property | ค่า |
|---|---|
| `WEBHOOK_URL` | URL HTTPS ของ deployment ต่อท้ายด้วย `/api/integrations/google-forms` |
| `WEBHOOK_SECRET` | ค่าเดียวกับ `RELPOS_FORMS_SECRET` |
| `RETRY_RESPONSE_ID` | ตั้งเฉพาะเวลารัน `retryResponse` เพื่อส่งคำตอบเดิมอีกครั้ง |

## Payload

```json
{
  "form_id": "1Q3h9q6jmCqhMwS45ZSls8iSjC5JDCF-tIrJbqvL-TMY",
  "response_id": "example-response-id",
  "submitted_at": "2026-12-05T04:30:00.000Z",
  "respondent_email": "example@example.com",
  "answers": {
    "123456": [{"file_id": "example-file-id", "name": "front.jpg", "mime_type": "image/jpeg", "size": 24000}],
    "234567": "บ้านเดี่ยว"
  },
  "source": "google_forms"
}
```

อีเมลจะอยู่ใน payload เมื่อ Google Forms มีอีเมลผู้ตอบเท่านั้น ขนาดไฟล์ใช้หน่วยไบต์ สคริปต์ส่ง Bearer secret ใน HTTP header ส่วนไฟล์ใน Drive คงสิทธิ์การแชร์เดิมและส่งเฉพาะ metadata

## ตรวจว่าซิงก์สำเร็จ

1. ส่งคำตอบสมมติผ่านหน้าผู้ตอบพร้อมรูปทดสอบหนึ่งไฟล์ ตรวจ **Apps Script → Executions** ว่า `onRelposFormSubmit` สำเร็จและมี `response_id`, `property_id`, `status: complete`
2. ตรวจ `relpos_form_submissions` ใน Supabase ด้วย `form_id` และ `response_id` ต้องได้หนึ่งแถว รูปแนบอยู่ในคอลัมน์ `attachments` และรหัสทรัพย์ตรงกับรายการที่เปิดในทะเบียนทรัพย์ RELPOS
3. แก้ข้อมูลทรัพย์หนึ่งช่อง แล้วกำหนด `RETRY_RESPONSE_ID` เป็นรหัสเดิมและรัน `retryResponse` ตรวจจำนวนแถวและค่าที่แก้หลังนำเข้า
4. หากพบ `HTTP_401` ให้ตรวจว่า secret ตรงกันและ URL เป็น deployment ที่ถูกต้อง `HTTP_422` ให้ตรวจ mapping และชนิดคำตอบ `HTTP_503` ให้ตรวจ environment ฝั่ง RELPOS ส่วน `HTTP_502` ให้ตรวจ migrations และ Supabase Logs
