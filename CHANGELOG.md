# Sodiq Maxsum CRM 40.0.0 • 17.12.2026

## Davo rejalari

- Administrator Sozlamalar → Davo rejalari ichida Terapiya, Xirurgiya, Ortopediya va Implantatsiya katalogiga muolaja qo‘shishi, nomi va narxini tahrirlashi, faolsizlantirishi yoki qayta yoqishi mumkin.
- Katalog bir serverga ulangan xodimlar uchun umumiy. Eski davolash yozuvlari va to‘lovlar katalog o‘zgargani uchun qayta hisoblanmaydi. Muolajaning o‘zi almashtirilsa amaldagi narx qo‘llanadi.

## Bemor kartasi

- Anamnez, oldin va keyin suratlari, sana va tish bo‘yicha rentgen qidiruvi, shartnoma, rozilik va boshqa hujjatlar qo‘shildi. JPG, PNG, PDF uchun bir faylga 5 MB chegara bor. Fotogalereya JPG va PNG qabul qiladi.
- Rejaga tish va muolajani qo‘shish, bajarildi deb belgilash va qayta ochish mumkin. Reja holati o‘zgarishi to‘lov yaratmaydi.
- Moliyaviy jami, to‘langan summa va qarz, tish bo‘yicha tarix, keyingi qabul, telefon va Telegram havolalari qo‘shildi yoki kengaytirildi.
- Faol, Davolanmoqda, Yakunlangan, Arxiv holatlari mavjud. Arxiv belgisi bemorni o‘chirmaydi.
- Karta jurnali oxirgi 300 ta hodisani, vaqt, xodim va amal turini ko‘rsatadi. Admin barcha, shifokor o‘zi bajargan amallarni ko‘radi. Jurnal avvalgi qiymatlarning to‘liq nusxasini saqlamaydi.
- 3, 6 yoki 12 oylik nazorat sanasi bugundan hisoblanadi. Kalendar 09:00 da eslatma ko‘rsatadi. Bu vaqtda shifokor band qilinmaydi. Mobil bildirishnoma uchun sozlamani yoqing.

## Ma’lumotlar va moslik

- Oldingi lokal server shifokori noma’lum davolash yozuvlarini avtomatik taqsimlagan. Endi bu bajarilmaydi. Avvalgi tasodifiy biriktirish shifokorga kirish huquqi bermaydi. Admin eski yozuvlarni ko‘rishi mumkin.
- SQLite bazasi va eski jadvallar saqlanadi. Yangi karta va katalog ma’lumotlari clinic_state_chunks tarkibida, yangi fayllar alohida sm_settings yozuvlarida. Eski holat uchun 8 million belgi chegarasi qoladi. Qo‘shimcha fayllarning o‘zi bu hajmga kirmaydi.
- Oldingi bazani birinchi marta ochganda SQLite backup orqali tekshirilgan nusxa yaratiladi. Bot kaliti mavjud bo‘lsa nusxaga kiradi. Uni himoyalang.
- Flutter sanalari dd.mm.yyyy ko‘rinishida. Ayrim yangi yorliqlar o‘zbekcha qoladi. Klinik hujjatlarda shaxsiy ma’lumot bo‘lishi mumkin. Faqat vakolatli qurilmada oching.

## Tekshiruvlar

- Flutter tahlili va 7 test, Chromium orqali Web, vaqtinchalik SQLite, HTTPS, sertifikat, rollar, narxlar, parallel yozish, hujjatga kirish va zaxirani qayta ochish sinovlari bajarildi.
- Windows x64 WebView2 EXE va Android ARM64 sinov APK tayyorlandi. Haqiqiy Windows va telefon sinovlari bajarilmagan. iOS uchun manba mavjud, Xcode orqali yig‘ish kerak. Flutter Windows uchun muqobil manba ham kiritilgan.
