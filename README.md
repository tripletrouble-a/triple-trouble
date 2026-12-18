# Triple Trouble

Улаанбаатар хотод нууц бэлэг байршуулж, зураг болон сэжүүрээр нь олуулдаг жижиг treasure-hunt төслийн эхний хувилбар.

## Сонгосон технологи

- **Next.js App Router + React + TypeScript** — frontend болон цаашдын API үйлдлийг нэг төсөлд авч явахад тохиромжтой.
- **CSS Modules биш, энгийн CSS** — MVP-ийн responsive загварыг нэмэлт UI dependency-гүйгээр хөгжүүлнэ.
- **Supabase (дараагийн шат)** — PostgreSQL өгөгдлийн сан, нэвтрэлт, бэлгийн зураг хадгалах Storage.
- **Donation (дараагийн шат)** — эхлээд donation мэдээлэл, бүртгэлийг Supabase-д шийдэж, төлбөрийн provider болон хууль/санхүүгийн шаардлагыг тусад нь баталгаажуулсны дараа төлбөр холбох.

## Эхлүүлэх

Node.js 20.9 буюу түүнээс дээш хувилбар шаардлагатай.

```bash
npm install
npm run dev
```

Хөтөч дээр [http://localhost:3000](http://localhost:3000)-г нээнэ.

## GitHub Pages

`main` руу push хийхэд GitHub Actions статик хувилбарыг build хийгээд GitHub Pages-д байршуулна. Нийтэлсний дараа сайт дараах хаягт нээгдэнэ:

https://tripletrouble-a.github.io/triple-trouble/

## Одоогийн MVP-ийн явц

- Имэйл magic-link нэвтрэлт, хоч хадгалах UI болон Supabase-ийн shared feed холболтын код нэмсэн.
- Нэвтэрсэн хэрэглэгч бэлэг/зураг нийтлэх, бусдын бэлгийг нэг удаа олдсон гэж тэмдэглэх урсгал холбогдсон.
- Нэвтэрсэн хэрэглэгч аюултай эсвэл зохисгүй эрлийг мэдээлэх боломжтой; мэдээллийг апп-аас нийтэд харуулахгүй, төслийн админ Supabase Dashboard-аас шалгана.
- Зургийг 4 MB хүртэл шахаж Supabase Storage-д хадгална.
- Бэлгийн дата `localStorage`-д бичигдэхээ больсон; өөр хэрэглэгчид нийтлэхэд Supabase ашиглана.

**Одоогийн явц:** Үндсэн хүснэгтүүд Supabase дээр байгаа; `localhost` feed амжилттай уншиж, одоогоор 0 эрэлтэй байна. Нэвтрээгүй нийтлэл хийх оролдлогыг RLS хориглож, зургийн bucket нэвтрээгүй upload-ийг RLS-ээр хориглож байгааг шалгасан. Magic-link бүртгэлийг өөрийн имэйлээр туршиж үзнэ. GitHub Pages build-д repository Settings → Secrets and variables → Actions → Variables хэсэгт `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` тохируулна. Хандивын бодит төлбөр холбогдоогүй.

Мэдээлсэн эрлийг шалгахдаа Supabase Dashboard → Table Editor-оос `hunt_reports` болон холбогдох `hunts` мөрийг төслийн админ эрхээр үзнэ. Аюултай/зохисгүй постыг нийтэд нуух шаардлагатай бол `hunts.status`-ийг `hidden` болгоно; энэ үйлдэл одоогоор app-ийн админ дэлгэцэд байхгүй.

## Хөгжүүлэлтийн төлөвлөгөө

Нэг хөгжүүлэгчийн дагаж хэрэгжүүлэх үе шат, дууссан эсэхийн шалгуур, эхлүүлэх зааврыг [docs/DEVELOPMENT_PLAN.md](./docs/DEVELOPMENT_PLAN.md)-оос үзнэ үү. Нэвтрэх аргаар имэйлээр нэг удаагийн холбоос сонгосон.

Supabase хүснэгт, RLS болон Storage-ийн migration-ууд:
[schema](./supabase/migrations/20261208000000_initial_schema.sql),
[image bucket setup (давтан ажиллуулж болох)](./supabase/migrations/20261208000001_ensure_hunt_images_bucket.sql).
Локал publishable key `.env.local`-д тохируулсан; энэ файл Git-д орохгүй. `service_role` түлхүүрийг браузерт эсвэл `NEXT_PUBLIC_` хувьсагчид бүү хий.

## Бүтцийн төлөвлөгөө

```text
app/
  globals.css       # Responsive загвар
  layout.tsx        # Root layout, metadata
  page.tsx          # Нүүр хуудас
lib/
  supabase/         # Browser client, typed schema, feed query
supabase/
  migrations/       # RLS хамгаалалттай өгөгдлийн сангийн schema
docs/
  DEVELOPMENT_PLAN.md
public/
  images/           # Нийтэд харуулах бэлгийн зураг, статик хөрөнгө
```
