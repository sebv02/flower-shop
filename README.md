# K&H цэцгийн дэлгүүр (Full stack төсөл, Лаборатори 5)

Цэцгийн дэлгүүрийн динамик вэбсайт. Хэрэглэгч бүтээгдэхүүн үзэж, сагсанд хийж, захиалга өгнө. Admin нь бүтээгдэхүүн, ангилал, захиалга, хэрэглэгчийг удирдана. Admin-ы өөрчлөлт хэрэглэгчийн талд шууд харагдана.

**Технологи:** HTML, CSS, JavaScript, Node.js, Express, MySQL, bcrypt, JWT

## Төслийн бүтэц

```
flower-shop/
├── backend/            Сервер (Express)
│   ├── server.js       Сервер эхлүүлэх, route холбох
│   ├── db.js           MySQL холболт
│   ├── helpers.js      Жижиг туслах функцүүд
│   ├── middleware/auth.js   JWT шалгах, admin эрх шалгах
│   ├── routes/         auth, products, categories, orders, customers, stats, upload
│   ├── package.json
│   └── .env.example    Тохиргооны загвар
├── database/
│   ├── schema.sql      Хүснэгтүүд үүсгэнэ
│   └── seed.sql        Жишээ өгөгдөл
├── frontend/           Таны хуучин файлууд + шинэ файлууд
│   ├── index.html, shop.html, location.html, login.html   (хуучин 4 хуудас)
│   ├── cart.html, account.html                            (шинэ: сагс, миний захиалга)
│   ├── style.css, style_menu.css, style_location.css, style_login.css  (хуучин CSS)
│   ├── style_order.css                                    (шинэ: сагс, захиалга)
│   ├── js/             app.js, home.js, shop.js, login.js, cart.js, account.js
│   ├── admin/          Admin хэсэг (бүгд монгол хэл дээр)
│   └── img/, video.mp4 Таны зургууд, видео
└── README.md
```

## Суулгах заавар

**Шаардлага:** Node.js (v18+), MySQL

1. **Зураг, видеогоо хуулна.** Хуучин төслийнхөө `img/` хавтас доторх бүх зураг, `video.mp4`-ийг `frontend/` дотор хуулна. (`img/logo.png`, `set.jpg`, `bou.png`, `mys.png`, `va1-3.png`, `b1-4.png`, `m1.png`, `spa1.png`, `map.png` гэх мэт.)
2. **Мэдээллийн сан үүсгэнэ.** MySQL Workbench дээр `database/schema.sql`-ийг нээж ⚡ дарна. Дараа нь `database/seed.sql`-ийг мөн ⚡ дарна. Эсвэл:
   ```
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed.sql
   ```
3. **Тохиргоо.** `backend/.env.example`-ийг `backend/.env` нэрээр хуулж, MySQL нууц үгээ бичнэ. `JWT_SECRET`-д урт санамсаргүй текст бичнэ.
4. **Сан суулгаж, сервер асаана.**
   ```
   cd backend
   npm install
   npm start
   ```
5. **Нээнэ:** http://localhost:3000

## Нэвтрэх мэдээлэл (жишээ)

| Эрх | Нэр | Нууц үг | Хаана орох |
|---|---|---|---|
| Admin | `admin` | `admin123` | Нэвтэрмэгц `/admin/index.html` руу автоматаар орно |
| Хэрэглэгч | `customer` | `customer123` | Нэвтэрмэгц сайт руу, цэсэнд нэр нь гарна |

Шинэ хэрэглэгчийг "Бүртгүүлэх" табаар үүсгэнэ. Admin эрхийг form-оор өгөх боломжгүй (аюулгүй байдлын үүднээс).

## Юу хийж болох вэ

**Хэрэглэгч:** бүтээгдэхүүн хайх, ангиллаар шүүх, үнээр шүүх, эрэмбэлэх → сагсанд нэмэх → нэвтэрч захиалга өгөх → "Миний захиалга" хуудсанд хүргэлтийн явцыг харах.

**Admin:**
- **Хяналтын самбар:** тоо, орлого, захиалгын төлөв, ангилал бүрийн бүтээгдэхүүн (график), сүүлийн захиалга, үлдэгдэл бага бараа. 30 секунд тутам шинэчлэгдэнэ.
- **Бүтээгдэхүүн:** нэмэх, засах, устгах, зураг хуулах, хайх, ангиллаар шүүх.
- **Ангилал:** нэмэх, засах, устгах (бүтээгдэхүүнтэй ангиллыг устгахгүй).
- **Захиалга:** харах, төлөв солих (Шинэ → Баглаж байна → Хүргэлтэд гарсан → Хүргэгдсэн / Цуцлагдсан), устгах. Цуцлахад үлдэгдэл буцаж нэмэгдэнэ.
- **Хэрэглэгчид:** жагсаалт, захиалгын түүх, устгах.

## Хэрэглэгч ↔ Admin хэрхэн холбогдсон бэ

Хоёулаа нэг Express API, нэг MySQL мэдээллийн сантай. Admin бүтээгдэхүүн нэмэх нь `POST /api/products` → DB-д хадгална. Хэрэглэгчийн дэлгүүр хуудас нээгдэх бүрт `GET /api/products` → DB-ээс уншина. Тиймээс нэмсэн бараа шууд харагдана. Хэрэглэгч захиалах нь `POST /api/orders` → DB-д хадгална. Admin-ы захиалгын хуудас `GET /api/orders` → шууд харна.

## API жагсаалт

| Хаяг | Хэн | Үүрэг |
|---|---|---|
| `POST /api/register`, `POST /api/login`, `GET /api/me` | Бүгд | Бүртгүүлэх, нэвтрэх |
| `GET /api/products`, `GET /api/products/:id`, `GET /api/categories` | Бүгд | Харах (`?q=&category=&min=&max=&sort=`) |
| `POST /api/orders`, `GET /api/orders/my` | Нэвтэрсэн | Захиалга өгөх, өөрийнхөө захиалга |
| `POST/PUT/DELETE /api/products`, `/api/categories` | Admin | Нэмэх, засах, устгах |
| `GET /api/orders`, `PUT /api/orders/:id/status`, `DELETE /api/orders/:id` | Admin | Захиалга удирдах |
| `GET /api/customers`, `GET /api/customers/:id`, `DELETE /api/customers/:id` | Admin | Хэрэглэгч удирдах |
| `GET /api/stats` | Admin | Dashboard-ийн тоо |
| `POST /api/upload` | Admin | Зураг хуулах |

## Аюулгүй байдал

- Нууц үгийг bcrypt-ээр hash хийж хадгална.
- Нэвтэрсний дараа JWT token өгнө. Admin route бүр сервер дээр `role` шалгана (хуудсыг нуух нь хамгаалалт биш).
- SQL-д `?` параметр ашиглана (SQL injection-оос хамгаална). Эрэмбэлэлтийг whitelist-ээр хязгаарлана.
- Үнийг хэрэглэгчээс биш, DB-ээс авна. Захиалгыг transaction-оор хийж, үлдэгдлийг шалгана.
- Хэрэглэгчийн бичсэн текстийг хуудсанд харуулахдаа HTML escape хийнэ (XSS).
- `.env` файлыг GitHub руу оруулахгүй (`.gitignore`-д бий).

## Алдаа гарвал

- `Access denied`: `.env` доторх `DB_PASSWORD` буруу.
- `Серверт холбогдож чадсангүй`: `npm start` ажиллаж байгаа эсэхийг шалгана.
- Зураг харагдахгүй: `img/` хавтсаа `frontend/` дотор хуулсан эсэхийг шалгана.
- Кирилл `???` болбол `.sql` файлыг дахин ажиллуулна (эхний мөрөнд `SET NAMES utf8mb4;` бий).
- VS Code Live Server (порт 5500) ашиглавал ч ажиллана, гэхдээ `npm start` заавал асаалттай байх ёстой.

## Дараагийн алхам (сонголттой)

Утасны апп (React Native) ижил API-г дуудаж ажиллана. Backend-д өөрчлөлт шаардлагагүй.
