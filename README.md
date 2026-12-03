# Digital Business: аяллын SaaS (PMS + POS + онлайн дэлгүүр)

Next.js 16, Tailwind 4, Prisma 7 + PostgreSQL

## Ажиллуулах

```bash
npm install
cp .env.example .env      # DATABASE_URL (PostgreSQL), APP_URL, QPay тохиргоо
npm run setup             # өгөгдлийн сангийн migration
npm run dev               # http://localhost:3000
```

Postgres суулгаагүй бол локал өгөгдлийн санг тусдаа терминалд асаана (өгөгдөл `.pglite/` хавтсанд хадгалагдана):

```bash
npm run db:local          # 127.0.0.1:5433 дээр PostgreSQL-тэй нийцтэй сервер
```

`.env`: `DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable"` (`DATABASE_URL_UNPOOLED` ижил).

Эхний хэрэглэгч `/signup`-аар бүртгүүлэхэд байгууллагын эзэмшигч болно.
Локал туршилтад түүвэр өгөгдөл хэрэгтэй бол `npm run db:sample` (production-д ажиллахгүй).

## QPay

`src/lib/server/qpay.ts` нь QPay Merchant API v2 (`/v2/auth/token`, `/v2/invoice`, `/v2/payment/check`, `DELETE /v2/invoice/{id}`).

| Хувьсагч | Утга |
|---|---|
| `QPAY_BASE_URL` | `https://merchant.qpay.mn` (sandbox: `https://merchant-sandbox.qpay.mn`) |
| `QPAY_CLIENT_ID`, `QPAY_CLIENT_SECRET`, `QPAY_INVOICE_CODE` | QPay-ээс (support@qpay.mn) авна |
| `APP_URL` | Нийтийн https хаяг, callback: `APP_URL/api/qpay/callback?pid=…` |
| `QPAY_MOCK` | `1` бол QPay руу хүсэлт явахгүй (зөвхөн локал, production-д идэвхгүй) |

Урсгал:
1. Захиалга "Хүлээгдэж буй" төлөвтэй үүсч суудлыг 20 минут барина. QPay нэхэмжлэх, QR үүснэ.
2. QPay callback ирэх эсвэл хуудас 3 секунд тутам шалгахад `/v2/payment/check`-ээр баталгаажуулна.
3. Төлөгдсөн бол захиалга "Баталгаажсан" болж борлуулалт нэг л удаа бүртгэгдэнэ (давхар бүртгэхгүй).
4. Хугацаа дуусвал эсвэл цуцалбал нэхэмжлэх цуцлагдаж, суудал чөлөөлөгдөнө.

POS касс дээр "QPay" сонгоход ижил урсгалаар QR гарч, төлбөр ормогц баримт хэвлэгдэнэ.

> QPay-ийн баримтад нэхэмжлэх болон payment/check-ийн хариуны бүтэц дэлгэрэнгүй тайлбарлагдаагүй тул код `invoice_id, qr_text, qr_image, qPay_shortUrl, urls[]` болон `rows[].payment_status === "PAID"`, `paid_amount`-ийг уншина. Sandbox дээр эхлээд шалгана уу.

## Эрхүүд

| | Эзэмшигч | Админ | Ажилтан |
|---|:-:|:-:|:-:|
| Захиалга, өрөөний төлөв, POS | ✓ | ✓ | ✓ |
| Орлого, борлуулалтын тайлан, буцаалт | ✓ | ✓ | — |
| Захиалга/өрөө устгах, өрөө нэмэх | ✓ | ✓ | — |
| Аялал, POS бараа удирдах | ✓ | ✓ | — |
| Баг: ажилтан нэмэх/хасах | ✓ | ✓ | — |
| Админ/Эзэмшигч томилох, эрх солих | ✓ | — | — |
| Багц, төлбөр | ✓ | — | — |

Эрхийг `src/lib/permissions.ts`-д тодорхойлсон. Server action бүр `authorize()`-оор серверт шалгадаг, UI зөвхөн нуудаг.

## Бүтэц

- `src/app/(auth)`: нэвтрэх, бүртгүүлэх (бүртгүүлсэн хүн owner болно)
- `src/app/admin`: удирдлагын самбар (dashboard, bookings, rooms, pos, sales, catalog, team, settings)
- `src/app/shop/[slug]`: байгууллага бүрийн нийтийн онлайн дэлгүүр
- `src/app/actions`: server actions (эрх шалгалт, zod validation, audit log)
- `src/lib/server`: DB client, session auth (bcrypt, httpOnly cookie, DB session)
- `prisma/`: схем, migration, seed

## Vercel дээр байршуулах

1. Vercel → төсөл → **Storage → Create Database → Neon (Postgres)** → төсөлдөө Connect. `DATABASE_URL`, `DATABASE_URL_UNPOOLED` автоматаар нэмэгдэнэ.
2. **Settings → Environment Variables**: `APP_URL=https://<таны-домэйн>`, анхны админ: `ADMIN_EMAIL`, `ADMIN_PASSWORD` (8+ тэмдэгт), QPay ашиглах бол `QPAY_BASE_URL`, `QPAY_CLIENT_ID`, `QPAY_CLIENT_SECRET`, `QPAY_INVOICE_CODE`, `QPAY_MOCK=0`.
3. **Redeploy**. Build үед `vercel-build` скрипт `prisma migrate deploy`-г ажиллуулж хүснэгтүүдийг үүсгэнэ.
4. `ADMIN_EMAIL`/`ADMIN_PASSWORD` өгсөн бол тэр бүртгэл эзэмшигч болж үүснэ (байгаа бүртгэлийг дарж бичихгүй). Эсвэл `/signup`-аар бүртгүүлсэн хүн эзэмшигч болно.
5. Шалгах: `https://<таны-домэйн>/api/health` → `"ok": true`.

Нэвтрэлтийн оролдлогын хязгаар өгөгдлийн санд хадгалагдана (`LoginAttempt`): нэг и-мэйлд 15 минутад 5, нэг IP-д 30 буруу оролдлого; нэг IP-ээс цагт 5 бүртгэл.

### Өдөр бүрийн цэвэрлэгээ (Vercel Cron)

`vercel.json` дахь cron өдөр бүр 03:00 (УБ цагаар) `/api/cron/cleanup`-ийг дуудаж хугацаа дууссан QPay нэхэмжлэх, сесс, нэвтрэх оролдлогыг цэвэрлэнэ. Vercel дээр `CRON_SECRET` (дурын урт санамсаргүй тэмдэгт мөр) нэмнэ.

## Домэйн холбох

1. Домэйнээ (жишээ нь `digital.mn`) бүртгэгчээс авна.
2. Vercel → төсөл → **Settings → Domains → Add** → `digital.mn` болон `www.digital.mn`-ийг нэмнэ. `www`-ийг үндсэн домэйн руу redirect болгоно.
3. Домэйн бүртгэгчийн DNS тохиргоонд Vercel-ийн зааж өгсөн бичлэгүүдийг нэмнэ (ихэвчлэн):
   | Төрөл | Нэр | Утга |
   |---|---|---|
   | A | `@` | `76.76.21.21` |
   | CNAME | `www` | `cname.vercel-dns.com` |
   Vercel-ийн Domains хуудсанд харагдах утгыг үнэн гэж үзнэ.
4. **Settings → Environment Variables** → `APP_URL=https://digital.mn` болгож солиод **Redeploy**. Энэ нь SEO (canonical, sitemap, Open Graph) болон QPay callback хаягийг шинэ домэйн руу шилжүүлнэ.
5. SSL сертификатыг Vercel автоматаар гаргана. `https://digital.mn/api/health` → `"ok": true` гэж шалгана.
6. Google Search Console-д `https://digital.mn/sitemap.xml`-ийг илгээнэ.

`APP_URL` тохируулаагүй үед Vercel-ийн production домэйныг автоматаар ашиглана.
