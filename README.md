# Sodiq Maxsum CRM · v43.3.0

Stomatologiya klinikasida bemorlar, qabullar, davo rejalari va to‘lovlarni boshqarish dasturi.

- [Web va Node.js serveri](desktop/build/crm) — interfeys, API, SQL migratsiyalari va testlar.
- [Windows](desktop/README-UZ.md) — Go va WebView2.
- [Flutter](flutter/README.md) — Android, iOS va Windows.
- [Foydalanish tartibi](OQING.txt) va [versiya tarixi](CHANGELOG.md).

## v43.3.0 ga o‘tish

Laboratoriyada texnik tayyorlagan ishni mas’ul vrach yoki administrator qabul qiladi. Qabul sanasi va xodim saqlanadi. Tungi rejim va menyu ranglari yangilandi. Smeta yaratish olib tashlandi.

v42 dan o‘tishda barcha eski server va mijozlarni yoping. Ma’lumotlar papkasining to‘liq zaxirasini alohida saqlang. Avval bazaning sinov nusxasida yangi serverni ishga tushiring. Yangi server 0006_technician.sql migratsiyasini bajaradi. Eski serverda faqat .smupdate faylini o‘rnatish yetarli emas. updates/stable.json v42 uchun saqlangan.

## Serverni sinash

Node.js 24 bilan loyiha ildizidan bajaring.

```sh
cd desktop/build/crm
node scripts/build.mjs
node scripts/test40.mjs
node scripts/ui41.mjs
node scripts/desk43.mjs
node scripts/rx423.mjs
node scripts/bridge421.mjs
node scripts/update-test.mjs
```

Test vaqtinchalik bazada ishlaydi. Chromium va Python Playwright mavjud bo‘lsa, shu katalogda `python scripts/browser40.py` buyrug‘i orqali interfeysni ham sinang.

## Flutter uchun tayyorlash

Loyiha ildizida Node.js 24 va Python 3 bilan `python prepare_runtime.py` buyrug‘ini bajaring. Windows uchun skript Node.js bajariluvchi faylini yuklab, SHA-256 qiymatini tekshiradi. Keyin `flutter` katalogida `flutter pub get` va `flutter test` buyruqlarini bajaring. Android release uchun imzolash sozlamalarini almashtiring. iOS uchun macOS va Xcode kerak.

## Maxfiylik

Faqat sun’iy ma’lumotlar bilan sinang. Ochiq nusxada bemor va xodim namunalari almashtirilgan. Texniklar uchun “Texnik 1” va “Texnik 2” ishlatiladi. Ikkinchi texnik sozlamasi `TELEGRAM_TECH_SECOND_CHAT_ID`. Botlarni ulashdan oldin qabul qiluvchilar, bot nomlari va Mini App manzilini tekshiring. Ishchi bazani, bemor fayllarini, tokenlarni yoki imzolash kalitlarini Git’ga qo‘shmang.

