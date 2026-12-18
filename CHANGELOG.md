# Sodiq Maxsum CRM 42.0.0 • 18.12.2026

- Bemor kartasidan nazorat qabuli boshqaruvi olib tashlandi. Oddiy qabul va kalendardagi avvalgi eslatmalar saqlandi.
- To‘lov va qarzdorlik jadvallarida ixcham + tugmasi to‘lov oynasini ochadi. Qarz qolmaganda tugma faol emas.
- Ustunlar kengligi mazmunga moslashadi. Tor ekranda jadvalni yon tomonga surish mumkin.
- SQL sxemasi o‘zgarmadi. Mavjud bazaning birinchi ochilishida pre-v42 nusxasi olinadi.
- Node.js server va interfeys mantiqi taqlidiy testlardan o‘tdi. Windows ishga tushirgichi v41 asosida qayta paketlandi. Windows, haqiqiy brauzer va Flutter qurilmalarida sinov o‘tkazilmadi.

# Sodiq Maxsum CRM 41.0.0 • 17.12.2026

- Qabul va Davolashda ism, familiya qismlari yoki ID orqali qidirish. Bir xil ismli bemorlarni ID bo‘yicha ajrating.
- Faqat administrator davolash yozuvini «Ha» bilan o‘chiradi. «Yo‘q» amalni bekor qiladi.
- Kasallik tarixi va To‘lovlarda bitta to‘lov oynasi. Summadan keyin ixtiyoriy chegirma butun so‘mda kiritiladi. Tushumga faqat olingan summa kiradi. To‘lov va chegirma yig‘indisi qarzdan oshmaydi.
- To‘lov va qarzdorlik jadvallarida qator oxiridagi tugma aynan shu davolash yozuviga bog‘langan. Qarz qolmaganda tugma o‘chiq.
- Sozlamalarda davo rejalari bo‘limlarga ajratildi. Web oynasida guruhni sarlavhasini bosib yig‘ish mumkin. Maydon izohlari o‘zbekcha.
- Eski to‘lovlarda discount yo‘qligi nol hisoblanadi. SQL sxemasi o‘zgarmadi. Birinchi ishga tushirishda mavjud SQLite bazasi tekshirilgan pre-v41 nusxaga ko‘chiriladi.
- Windows paketi uchun avvalgi Go ishga tushirgichiga yangilangan server va web fayllari joylandi. Yangi Go kompilyatsiyasi bajarilmadi. Windows va haqiqiy brauzerda sinov talab qilinadi. Flutter kodi yangilandi, Android va iOS yig‘ilmadi.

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
