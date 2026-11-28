# Lupos mobil uygulamasi

Uygulama mevcut web deneyimini Expo Go ile acilan yerel bir WebView icinde calistirir. Dersler, laboratuvarlar, sesler ve ilerleme kaydi telefonda calismaya devam eder.

## Expo Go ile calistirma

```powershell
cd mobile
npm install
npm start
```

Expo Go ile terminaldeki QR kodu okutun. `npm start` calismadan once kok dizindeki HTML, CSS, JavaScript ve `assets/` dosyalarini mobil uygulamanin yerel paketine senkronize eder. Web projesi degistiginde `npm run sync:web` ile kopyalari elle de yenileyebilirsiniz.

Android geri tusu, acik sonucu kapatir; ders/rehber/laboratuvar ekranindan uniteye, unite ekranindan ana sayfaya doner.

## APK olusturma

Expo Go gelistirme ve test icindir; tek basina APK dosyasi olusturmaz. APK icin Expo/EAS hesabi gerekir:

```powershell
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build:configure
npm run build:apk
```

Derleme tamamlaninca EAS ciktisindaki APK indirme baglantisini kullanin. Bu proje `preview` profilinde cihaza kurulabilir APK, `production` profilinde ise Google Play icin AAB ayarlar.
