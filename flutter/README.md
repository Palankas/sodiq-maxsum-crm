# Sodiq Maxsum v40 Flutter

Flutter 3.50.3 va Dart 3.14.3 bilan sinovdan o‘tgan. flutter pub get, flutter analyze lib test tool, flutter test, dart tool/check.dart. Integratsiya testi vaqtinchalik katalogda Node 24 ishlatadi.

- Windows x64 uchun Visual Studio C++ va Flutter SDK bilan EXE-yigish.bat. Tayyor Windows paketida desktop ichidagi WebView2 varianti ishlatilgan.
- Android 9+ uchun flutter build apk --release --target-platform android-arm64. Doimiy tarqatish uchun o‘z imzo sozlamangizni kiriting. Ilova identifikatori moslik uchun uz.sodiqmaxsum.sm_v39 bo‘lib qolgan. Yetkazilgan sinov APK uchun avvalgi v39 Android qobig‘i, yangi Flutter AOT, yangi CardActivity va Android SDK vositalari ishlatilgan. Sinov kaliti arxivga kiritilmagan.
- iOS 15+ uchun macOS va Xcode da ios/Runner.xcworkspace ni oching. Team va imzolash sozlamalarini kiriting, flutter build ipa --release buyrug‘ini bajaring. Yig‘ish va qurilma sinovlari bajarilmagan.
- Web va server manbasi desktop/build/crm ichida. O‘zgartirgach node scripts/build.mjs ni ishga tushirib, dist/server/index.js, local-server.mjs, package.json va drizzle ni runtime/crm bilan moslang. Flutter Windows da hujjat yuborish uchun to‘liq Web oynasi ochiladi.
