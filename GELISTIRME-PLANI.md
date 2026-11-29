# Lupos kalite iyilestirme plani

## Hedef ve kapsam

Isletim sistemleri donem odevi icin mevcut Lupos deneyimini daha guvenilir ve
telefonda daha rahat kullanilir hale getirmek. Yeni hesap sistemi, bulut
senkronizasyonu veya kapsamli yeniden tasarim bu calismanin disindadir.

Gorsel kimlik, mevcut Figma duzeni, renkler, maskot ve egitsel icerik korunur.
Yalnizca testle dogrulanan davranis hatalari ve dar ekran/kullanim engelleri
duzeltilir.

## Calisma plani ve ilerleme

- [x] Ana sayfa, unite, rehber, quiz ve laboratuvar akislarini incele.
- [x] Tarayicida ilk kullanim, unite acma, rehber tamamlama ve quiz akisini dene.
- [x] 320 px telefon gorunumunde unite haritasi etiketlerinin sinirlarini olc.
- [x] Quiz tekrarinda XP'nin yalnizca ilk tamamlamada verilmesini sagla; sonuc
  kartinda ilk tamamlama/tekrar bilgisini dogru goster.
- [x] 320 px ve ustu dar ekranlarda unite haritasi etiketlerinin kesilmesini
  gider; mevcut gorunumu koruyarak dokunma alanlarini iyilestir.
- [x] Tekrar XP'si, tamamlama durumu, dar ekran tasmasi ve Expo Android
  derlemesini dogrula.
- [x] Son test sonuclarini ve kalan sinirlari bu dosyada kaydet.

## Kanitlanan bulgular

1. CPU bilgi rehberi ve quiz ilk kez tamamlandiktan sonra toplam XP 45 oldu.
   Ayni dort dogru cevabli quiz ikinci kez tamamlaninca toplam XP 75'e cikti.
   Quiz kodu tekrarda XP odulunu yeniden veriyor ve sonucu yine "ilk tamamlama"
   olarak gosteriyordu.
2. 320 px gorunumde unite haritasindaki ders etiketi 180 px genisligindeydi ve
   harita sinirini 13 px'e kadar asarak kirpiliyordu. Mobil CSS'te ayni etikete
   `min-width: 180px` ve `max-width: 164px` birlikte verildigi icin max-genislik
   uygulanmiyordu.
3. Harita dugumleri 62 px, baslik dugmeleri 32 px yuksekliginde olculdu.
   Mevcut renk, bicim ve cizimler degistirilmeden etiketler 44-46 px, quiz
   kapatma dugmesi 44 px dokunma yuksekligine cikarildi.

## Figma notlari

Su an yeni bir Figma tasarim talebi gerekmiyor. Tespit edilen dar ekran sorunu,
tasarim degisikligi degil celiskili CSS olculerinden kaynaklaniyor; mevcut
yerlesim ve gorsel dil korunarak duzeltilecek. Yeni bir gorsel karar gerekirse,
uygulanacak ekran, sorun, istenen Figma degisikligi ve gerekcesi burada ayrica
belirtilecek.

## Dogrulama kaydi

- Baslangic noktasi: GitHub `main`, `8cbe0f7` (Safe Area duzeltmesi).
- Tarayici kontrolu 320, 360, 390 ve 420 px genisliklerde yapildi. Harita
  etiketleri artik harita sinirlari icinde; yatay tasma yok.
- Tekrar quiz XP'si simdi yalnizca ilk tamamlamada ekleniyor; sonuc karti tekrar
  durumunu bildiriyor.
- Mobil CSS'teki celiskili genislikler giderildi; unite etiketi ve quiz kapatma
  dugmesi en az 44 px dokunma yuksekligine sahip.
- Ders kartinda Sonraki/Geri ile icerik degistiginde sayfa konumu sifirlaniyor;
  sabit alt cubukta donusum kullanilmiyor. 390x640 tarayici testinde iki
  dugme de ekranin altinda gorunur kaldi.
- Mobil ders ekranlarinda maskot saga sabitlenmek yerine sola alindi; konusma
  balonu da soldan aciliyor. 320 ve 390 px testlerinde yatay tasma yok.
- `node --test tests/quiz-completion.test.cjs`: 1/1 test gecti.
- `npx expo-doctor`: 20/20 kontrol gecti.
- `npx expo export --platform android`: Android paketi 694 modul ve 76 web
  varligi ile basariyla export edildi.

## Tamamlanma ve acik noktalar

Bu calismada APK dosyasi uretilmedi: `eas-cli whoami` sonucu `Not logged in`.
EAS hesabi ile giris yapildiginda `mobile` klasorunden `npm run build:apk`
calistirilarak APK derlemesi baslatilabilir. Expo Android export'u APK degildir.
Figma'da tasarim degisikligi gerekmiyor; mevcut gorsel dil korundu.
