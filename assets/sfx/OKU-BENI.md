# Ses Efektleri · İndirme ve Ekleme Rehberi

Uygulama sesleri **`assets/sfx/`** klasöründen okur. Dosyayı buraya attıktan sonra
sayfayı yenilemen yeterli; kod değiştirmen gerekmez.

> Dosya yoksa uygulama sessiz devam eder, hata vermez. Yani istediğin sesi
> ekleyip istemediğini sonra da ekleyebilirsin.

## Zaten var olan sesler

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

## Yeni eklenen sesler (indirilecekler)

Aşağıdaki dosyaları **aynı isimle** `assets/sfx/` içine koy. `.wav` veya `.mp3`
olabilir; uygulama önce `.wav`, yoksa `.mp3` arar.

| Dosya | Ne zaman çalar | Öneri |
|---|---|---|
| `coin.wav` / `coin.mp3` | XP kazanınca | Kısa, parlak “coin toplama” sesi (0.2–0.5 sn) |
| `levelup.wav` / `levelup.mp3` | Ders ilk kez bitince | Kısa başarı fanfarı (0.8–1.5 sn) |
| `unlock.wav` / `unlock.mp3` | Yeni ders kilidi açılınca | “Kilit açıldı” / sihirli geçiş (0.5–1 sn) |
| `heart.wav` / `heart.mp3` | Yanlış cevapta kalp gidince | Yumuşak “can kaybı” veya kalp atışı (0.3–0.6 sn) |
| `swoosh.wav` / `swoosh.mp3` | Ekran geçişinde | Kısa whoosh / sayfa geçişi (0.2–0.4 sn) |
| `toggle.wav` / `toggle.mp3` | Ayar anahtarı aç/kapa | Küçük “tık” / switch sesi (0.1–0.25 sn) |

### Nereden indirebilirim? (ücretsiz)

- **Pixabay Sound Effects** — <https://pixabay.com/sound-effects/>  
  Lisansı rahat, çoğu ses için atıf gerekmez.
- **Mixkit** — <https://mixkit.co/free-sound-effects/>  
  Ücretsiz, kısa UI sesleri güçlü.
- **Freesound** — <https://freesound.org/>  
  Arama yaparken **CC0** filtresini seç.
- **Zapsplat** — <https://www.zapsplat.com/>  
  Ücretsiz hesap; bazı seslerde atıf ister.

### Ararken kullanabileceğin terimler

| Ses | Arama terimleri |
|---|---|
| coin | `coin pickup`, `coin collect`, `retro coin` |
| levelup | `level up`, `success fanfare`, `achievement` |
| unlock | `unlock`, `key unlock`, `magic unlock` |
| heart | `heartbeat`, `life lost`, `damage`, `wrong buzzer` |
| swoosh | `whoosh`, `swoosh`, `page turn`, `ui transition` |
| toggle | `switch click`, `toggle`, `ui click`, `button tick` |

### Teknik öneriler

- Süre: çok uzun olmasın (genelde **0.1–1.5 sn**).
- Format: `.wav` (44.1 kHz, 16-bit) veya `.mp3`.
- Ses seviyesi: kısık tut; uygulama zaten kendi seviyesini uygular.
- Aynı isimli eski dosya varsa üzerine yaz.

## Var olan sesleri değiştirmek istersen

Aynı isimle (`click.wav`, `correct.wav`, ...) yeni dosya koyman yeterli.
Uygulama açılışta bunları yeniden yükler.

## İpucu

Tüm sesleri tek seferde indirmek zorunda değilsin. Önce `coin`, `levelup` ve
`unlock` ile başla; en çok fark edilenler bunlar.
