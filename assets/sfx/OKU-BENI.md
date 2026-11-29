# Ses Efektleri · İndirme ve Ekleme Rehberi

Uygulama sesleri **`assets/sfx/`** klasöründen okur. Dosyayı buraya attıktan sonra
sayfayı yenilemen yeterli; kod değiştirmen gerekmez.

> Dosya yoksa uygulama sessiz devam eder, hata vermez. Yani istediğin sesi
> ekleyip istemediğini sonra da ekleyebilirsin.

## Uygulamadaki sesler

| Dosya | Ne zaman çalar |
|---|---|
| `click.wav` | Düğmeye basınca |
| `select.wav` | Seçenek / chip seçince |
| `open.wav` | Ders veya lab açılınca |
| `back.wav` | Geri / kapat |
| `step.wav` | Simülasyonda adım |
| `correct.wav` | Doğru cevap |
| `error.wav` | Yanlış cevap / hata |
| `boost.wav` | Rozet / ödül |
| `win.wav` | Bölüm bitince |
| `coin.wav` | XP kazanınca |
| `levelup.wav` | Ders ilk kez bitince |
| `unlock.wav` | Yeni ders açılınca |
| `heart.wav` | Yanlış cevapta kalp gidince |
| `swoosh.wav` | Ekran geçişinde |
| `toggle.wav` | Ayar anahtarı aç/kapa |

## Ses kaynağı ve lisans

Kısa arayüz efektleri, Kenney'nin [Interface Sounds](https://kenney.nl/assets/interface-sounds)
paketinden seçilip WAV formatına dönüştürüldü:

| Uygulama dosyası | Paketteki kaynak |
|---|---|
| `click.wav` | `click_001.ogg` |
| `select.wav` | `select_001.ogg` |
| `open.wav` | `open_001.ogg` |
| `back.wav` | `back_003.ogg` |
| `step.wav` | `tick_004.ogg` |
| `correct.wav` | `confirmation_001.ogg` |
| `error.wav` | `error_001.ogg` |
| `boost.wav` | `bong_001.ogg` |
| `coin.wav` | `pluck_001.ogg` |
| `toggle.wav` | `toggle_001.ogg` |

Paket **Creative Commons Zero (CC0)** lisanslıdır; kişisel, eğitim ve ticari
projelerde kullanılabilir. Atıf zorunlu değildir; ses sanatçısı Kenney ve
[kenney.nl](https://kenney.nl) nezaket gereği belirtilmiştir. `levelup.wav`,
`unlock.wav`, `heart.wav`, `swoosh.wav` ve `win.wav` mevcut efektler olarak
korunmuştur.

## Sesleri değiştirmek

Aynı isimli `.wav` dosyasını `assets/sfx/` içine koyup değiştirmen yeterli.
Uygulama açılışta sesleri yeniden yükler. Mobil paketin güncellenmesi için
`mobile` klasöründe `npm run sync:web` komutunu da çalıştır.
