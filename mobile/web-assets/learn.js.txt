// ============================================================
//  DURAN · öğretici içerik (konu anlatımları + laboratuvar girişleri)
//  Slayt alanları: e (emoji) · t (başlık) · p (anlatım, HTML) ·
//  life (günlük hayat benzetmesi) · viz (görsel) · keys (hatırla)
// ============================================================

// küçük görsel yardımcı: [[etiket, süre, renk], ...] -> Gantt çubuğu
function vizBlocks(list, note) {
  const total = list.reduce((s, b) => s + b[1], 0);
  let t = 0;
  const bars = list.map((b) => {
    const html = `<i style="flex:${b[1]};background:${b[2]}" title="${b[0]}: ${b[1]}">${b[0]}</i>`;
    t += b[1];
    return html;
  }).join("");
  return `<div class="viz"><div class="viz-bar">${bars}</div><div class="viz-axis"><span>0</span><span>${total}</span></div>${note ? `<div class="viz-note">${note}</div>` : ""}</div>`;
}
const G = "#58cc02", B = "#1cb0f6", P = "#ce82ff", O = "#ff9600", R = "#ff4b4b";

const LEARN_TR = {
  cpu: [
    {
      e: "🚦", t: "CPU zamanlayıcı ne iş yapar?",
      p: "Bilgisayarında onlarca program açık ama işlemci çekirdeği az. <b>Zamanlayıcı (scheduler)</b>, “şimdi CPU kimde olsun?” sorusuna cevap veren işletim sistemi parçasıdır.",
      life: "Tek kasalı bir markette kasiyer CPU, sıradaki müşteriler de işlerdir. Sırayı kimin belirlediği, herkesin ne kadar beklediğini değiştirir.",
      keys: ["Amaç: işleri adil ve hızlı bitirmek", "Her algoritma bir şeyi kazandırıp başka bir şeyden ödün verir"],
    },
    {
      e: "⏱️", t: "İki ölçüt: turnaround ve response",
      p: "<b>Turnaround</b> = işin bitiş zamanı − geliş zamanı. Yani “işim ne zaman tamamen bitti?”<br><b>Response</b> = ilk çalıştığı an − geliş zamanı. Yani “bana ilk ne zaman cevap verildi?”",
      life: "Yemek siparişi verdin: yemeğin gelişi turnaround, garsonun “siparişiniz alındı” demesi response.",
      keys: ["Turnaround: toplam bekleyiş", "Response: ilk tepkiye kadar geçen süre", "Hangisini önemsediğin algoritmayı seçtirir"],
    },
    {
      e: "🚛", t: "FIFO ve konvoy etkisi",
      p: "FIFO “ilk gelen ilk çalışır” der. Kural basit ama uzun bir iş başa düşerse arkadaki kısa işler çok bekler. Örnek: A=100, B=10, C=10 süre birimi olsun, hepsi t=0'da geldi.",
      viz: vizBlocks([["A", 100, O], ["B", 10, B], ["C", 10, P]], "Ortalama turnaround = (100 + 110 + 120) / 3 = <b>110</b>"),
      life: "Markette önündeki kişinin arabası tıka basa dolu. Sen sadece süt alacaktın ama sırayı bekliyorsun.",
      keys: ["Bu duruma konvoy etkisi denir", "FIFO adil görünür ama ortalamayı bozabilir"],
    },
    {
      e: "⚡", t: "SJF ve STCF: kısa iş önce",
      p: "Aynı işleri en kısadan başlayarak sıralarsak ortalama çok düşer. <b>SJF</b> iş başladıktan sonra bölmez. <b>STCF</b> daha kısa bir iş gelirse çalışanı durdurup ona geçer (kesintili).",
      viz: vizBlocks([["B", 10, B], ["C", 10, P], ["A", 100, O]], "Ortalama turnaround = (10 + 20 + 120) / 3 = <b>50</b> (FIFO'da 110'du)"),
      life: "Markette “5 ürün altı hızlı kasa” açmak gibi: kısa işler hızlı çıkar, ortalama bekleme düşer.",
      keys: ["STCF ortalama turnaround'ı en aza indirir", "Sorun: burst süresini önceden bilemeyiz", "Uzun işler açlık yaşayabilir"],
    },
    {
      e: "🔄", t: "Round Robin: sırayla küçük dilimler",
      p: "Herkese sırayla <b>quantum</b> kadar CPU verilir, süresi dolan kuyruğun sonuna gider. Response süresi çok iyi olur çünkü herkes çabuk bir tur alır. Bedeli: her geçişte <b>bağlam değiştirme</b> (context switch) maliyeti.",
      life: "Öğretmenin her öğrenciye sırayla 2 dakika söz vermesi. Herkes konuşur ama kimse konusunu hızlı bitiremez.",
      keys: ["Quantum küçük → response iyi, geçiş masrafı yüksek", "Quantum büyük → FIFO'ya yaklaşır", "Turnaround için kötü bir seçimdir"],
    },
    {
      e: "🪜", t: "MLFQ: işi izleyip öğrenen zamanlayıcı",
      p: "MLFQ birden çok öncelik kuyruğu kullanır. Herkes en üstte başlar. Quantumunu bitiren işin önceliği düşer (CPU yoğun sayılır), CPU'yu erken bırakan işler yukarıda kalır (etkileşimli sayılır). Belirli aralıklarla <b>priority boost</b> herkesi tekrar en üste çıkarır.",
      life: "Hızlı iş yapan çalışana yeni görevler gelmeye devam eder, uzun süren işler arka plana kayar. Boost ise “herkes yeniden masa başına” toplantısıdır.",
      keys: ["Sürenin önceden bilinmesine gerek yok", "Boost olmazsa alt kuyruktaki işler açlıktan kalır", "Gerçek işletim sistemleri buna benzer yapılar kullanır"],
    },
  ],
  mem: [
    {
      e: "🗺️", t: "Sanal bellek: her programa kendi dünyası",
      p: "Her program kendi belleğini tek parça ve geniş sanır. Aslında bellek eşit boyutlu <b>sayfalara</b> bölünür, fiziksel RAM'deki karşılıkları <b>çerçeve (frame)</b> olarak adlandırılır. Sayfa tablosu hangi sayfa hangi çerçevede, onu tutar.",
      life: "Kütüphanede kitaplar (sayfalar) rafların (çerçeveler) içinde yer alır. Katalog (sayfa tablosu) kitabın hangi rafta olduğunu söyler.",
      keys: ["Sayfa = sanal tarafın birimi", "Çerçeve = RAM tarafının birimi", "Hepsi aynı boyuttadır"],
    },
    {
      e: "💥", t: "Sayfa hatası (page fault)",
      p: "İstenen sayfa RAM'de değilse <b>sayfa hatası</b> olur. İşletim sistemi sayfayı diskten getirir. RAM'de boş çerçeve yoksa içeriden birini çıkarması gerekir. Hangi sayfanın çıkarılacağına <b>sayfa değiştirme algoritması</b> karar verir.",
      life: "Masan dolu ve yeni bir kitap lazım. Bir kitabı rafa geri koymak zorundasın. Hangisini koyacağın seçimi algoritmadır.",
      keys: ["Disk erişimi RAM'den binlerce kat yavaştır", "İyi algoritma = az sayfa hatası"],
    },
    {
      e: "⚡", t: "TLB: çeviriyi hızlandıran önbellek",
      p: "Her bellek erişiminde sayfa tablosuna bakmak yavaştır. <b>TLB</b> son çevirileri tutan küçük ve hızlı bir donanım tablosudur. Önce oraya bakılır. Varsa (isabet/hit) hızlı yol, yoksa (kaçırma/miss) sayfa tablosuna inilir.",
      life: "Sık aradığın telefon numaralarını kağıda yazıp cebinde taşımak gibi. Rehberi açmadan arayabilirsin.",
      keys: ["Isabet oranı yüksek → erişim hızlı", "Sayfa hatası ile TLB kaçırması aynı şey değildir"],
    },
    {
      e: "📉", t: "FIFO ve Belady anomalisi",
      p: "FIFO en eski gelen sayfayı çıkarır. İlginç şekilde bazen <b>daha çok çerçeve vermek hatayı artırır</b>. Referans dizisi 1 2 3 4 1 2 5 1 2 3 4 5 ile: 3 çerçevede 9 hata, 4 çerçevede 10 hata olur.",
      viz: vizBlocks([["3 çerçeve: 9 hata", 9, G], ["4 çerçeve: 10 hata", 10, R]], "Daha fazla bellek, daha fazla hata: Belady anomalisi"),
      life: "Eski kitap her zaman en az işine yarayan kitap değildir. Sadece en önce gelen olduğu için atılıyor.",
      keys: ["FIFO'da görülür, LRU ve Optimal'de görülmez", "Belady laboratuvarında kendin dene"],
    },
    {
      e: "🔮", t: "Optimal ve LRU",
      p: "<b>Optimal</b>, gelecekte en geç kullanılacak sayfayı çıkarır. En az hatayı yapar ama geleceği bilmek gerekir, yani sadece kıyas ölçütüdür. <b>LRU</b> geçmişe bakar: en uzun süredir kullanılmayan sayfa çıkarılır. Geçmiş gelecek için iyi bir tahmindir.",
      life: "Telefondaki “son kullanılan uygulamalar” listesi: en altta kalanı kapatırsın.",
      keys: ["Optimal: gelecek bilgisi gerekir", "LRU: iyi tahmin ama izlemesi pahalı"],
    },
    {
      e: "🕐", t: "Clock: LRU'nun ucuz kuzeni",
      p: "Her sayfanın bir “kullanıldı” biti vardır. Saat ibresi sayfaları dolaşır: biti 1 ise sıfırlayıp geçer (ikinci şans), 0 ise o sayfayı çıkarır. Tam geçmiş tutmadan LRU'ya yakın sonuç verir.",
      life: "Yöneticinin oda oda dolaşıp “kullanılıyor mu?” diye bakması. İşaret varsa siler ve devam eder.",
      keys: ["Donanım maliyeti düşük", "Gerçek sistemlerde Clock benzeri yöntemler yaygındır"],
    },
  ],
  conc: [
    {
      e: "🧵", t: "Neden kilit (mutex) gerekir?",
      p: "İki iş parçacığı aynı veriyi aynı anda değiştirirse sonuç sıraya bağlı çıkar (<b>race condition</b>). <b>Mutex</b> bir bölgeye aynı anda yalnızca bir iş parçacığını sokar.",
      life: "Tek kişilik tuvalet gibi: içerisi doluysa kapıda beklersin.",
      keys: ["Kritik bölge: sadece bir iş parçacığı", "Kilit güvenlik getirir ama yeni risk de: deadlock"],
    },
    {
      e: "🔒", t: "Deadlock ve 4 koşulu",
      p: "Deadlock'ta iş parçacıkları birbirinin tuttuğu kaynağı bekleyip sonsuza dek takılır. Dört koşul <b>aynı anda</b> sağlanmalıdır:<br>1) Karşılıklı dışlama · 2) Tut ve bekle · 3) Kesme yok · 4) Döngüsel bekleme",
      life: "Dar bir köprüde iki araba karşılıklı kalmış. İkisi de geri gitmiyor.",
      keys: ["Birini bile kırarsan deadlock olmaz", "Pratikte en kolay kırılan: döngüsel bekleme"],
    },
    {
      e: "🍝", t: "Yemek yiyen filozoflar",
      p: "5 filozof, 5 çatal. Yemek için iki yandaki çatalı da almak gerekir. Herkes önce soldakini alırsa hepsi sağdakini bekler: tam bir döngüsel bekleme ve deadlock.",
      life: "Beş arkadaş yuvarlak masada, aralarında tek tek çatal var. Herkes bir çatal tutuyor, kimse bırakmıyor.",
      keys: ["Klasik deadlock modeli", "Laboratuvarda önce yarat, sonra çöz"],
    },
    {
      e: "🛠️", t: "Çözümler",
      p: "<b>Kilit sıralaması:</b> herkes çatalları numara sırasıyla alır, döngü kurulamaz.<br><b>Oturma sınırı:</b> aynı anda en fazla 4 kişi masaya oturur, en az bir çatal boşta kalır.<br><b>Asimetri:</b> bir filozof önce sağdakini alır.",
      life: "Trafik kuralı gibi: herkes aynı yönde dönerse kavşak kilitlenmez.",
      keys: ["Her çözüm farklı bir koşulu kırar", "Kilit sıralaması döngüsel beklemeyi önler"],
    },
    {
      e: "🌀", t: "Livelock ve açlık",
      p: "<b>Livelock</b>: taraflar sürekli tepki verip durum değiştirir ama ilerleme olmaz. <b>Açlık (starvation)</b>: bir iş sürekli sıra bulamaz. İkisinde de sistem donmaz ama iş bitmez.",
      life: "Koridorda karşılaşıp ikisinin de aynı yana kayması. Ayrılıyorsun, yine aynı yana gidiyorsun.",
      keys: ["Deadlock: kimse hareket etmez", "Livelock: herkes hareket eder, ilerleme yok"],
    },
    {
      e: "🏭", t: "Üretici-Tüketici ve Semaforlar",
      p: "Üretici ortak tampona (buffer) veri koyar, tüketici alır. <b>empty</b> ve <b>full</b> semaforları taşmayı/boştan okumayı önler; <b>mutex</b> ise aynı anda sadece bir iş parçacığının tampona dokunmasını sağlar.",
      life: "Fırındaki tezgâh (5 ekmeklik): fırıncı yer varsa pişirir (empty > 0), müşteri ekmek varsa alır (full > 0).",
      keys: ["Önce semafor (empty/full), sonra mutex al!", "Ters sıra (önce mutex) deadlock doğurabilir"],
    },
  ],
};

// laboratuvara girerken gösterilen kısa kılavuz
const LAB_INTRO_TR = {
  "cpu-lab": {
    t: "Gantt laboratuvarı",
    steps: ["Süreçler sekmesinden süreç ekle veya süreleri anlık değiştir.", "Algoritma sekmesinden bir algoritma seç, alttaki ▶ Çalıştır ile canlı oynat.", "⚖ düğmesiyle tüm algoritmaları kıyasla; Gantt ve metrikler Sonuç sekmesinde."],
    goal: "Hedef: aynı işlerde hangi algoritmanın turnaround, hangisinin response açısından iyi olduğunu bulmak.",
  },
  "cpu-mlfq": {
    t: "MLFQ simülatörü",
    steps: ["Quantumları ve Priority Boost aralığını ayarla (veya kapat).", "▶▶ OYNAT ile işlerin Q0 → Q1 → Q2 düşüşünü canlı izle.", "Boost anında tüm işlerin nasıl Q0'a fırladığını gör."],
    goal: "Hedef: işlerin neden aşağı düştüğünü ve boost'un açlığı nasıl çözdüğünü görmek.",
  },
  "mem-lab": {
    t: "Sayfa değiştirme laboratuvarı",
    steps: ["Referans dizisini yaz, çerçeve sayısını ve algoritmayı seç.", "▶ Oynat veya ◀ ▶ ile adım adım bellek ve Clock ibresini izle.", "TLB'yi açarak sanal→fiziksel çeviri isabet oranını gör."],
    goal: "Hedef: aynı dizide FIFO, LRU, Optimal ve Clock'un kaç hata yaptığını kıyaslamak.",
  },
  "mem-belady": {
    t: "Belady anomalisi",
    steps: ["Hazır diziyi kullan (1 2 3 4 1 2 5 1 2 3 4 5).", "Çerçeve sayısını 3'ten 4'e çıkar.", "Grafikte FIFO hatasının 9'dan 10'a nasıl sıçradığını incele."],
    goal: "Hedef: daha fazla bellek her zaman daha az hata demek değil, bunu kendi gözünle görmek.",
  },
  "conc-lab": {
    t: "Yemek yiyen filozoflar",
    steps: ["Naif modda 'Hepsi acıksın' ile deadlock'u canlı gör.", "Geri Çekil moduyla livelock'u gözle.", "Tek tuşla Lock Ordering veya En Fazla 4 Kişi çözümünü aç."],
    goal: "Hedef: deadlock ve livelock'u yaratıp OSTEP çözümlerinin döngüyü nasıl kırdığını anlamak.",
  },
  "conc-prodcon": {
    t: "Üretici-Tüketici (Semaforlar)",
    steps: ["Senkronizasyon kapalıyken Race Condition / taşma hatasını gör.", "Mutex + Semafor'u açıp empty, full ve mutex sayaçlarını izle.", "Üretici ve tüketici hızlarını değiştirerek tamponu test et."],
    goal: "Hedef: sınırlı tampon probleminde mutex ve semaforların neden birlikte gerektiğini görmek.",
  },
  "conc-coffman": {
    t: "Deadlock koşulları",
    steps: ["Dört koşulun hepsi açıkken durumu gözle: deadlock.", "Koşullardan birini kapat ve durumun nasıl değiştiğine bak.", "Hem deadlock hem güvenli durumu görünce bitir butonu açılır."],
    goal: "Hedef: dört koşuldan her birinin neden gerekli olduğunu görmek.",
  },
};

// Dil "az" seçilibsə, Azərbaycanca bələdçi kartlarını və girişləri istifadə et.
function azContent() {
  return (
    window.LuposI18n &&
    window.LuposI18n.language === "az" &&
    window.LUPOS_AZ_CONTENT
  ) ? window.LUPOS_AZ_CONTENT : null;
}

let LEARN = (azContent() && azContent().learn) ? azContent().learn : LEARN_TR;
let LAB_INTRO = (azContent() && azContent().labIntro) ? azContent().labIntro : LAB_INTRO_TR;

// Dil dəyişəndə app.js bu funksiyanı çağırır.
window.LuposLearn = {
  refresh() {
    const az = azContent();
    LEARN = (az && az.learn) ? az.learn : LEARN_TR;
    LAB_INTRO = (az && az.labIntro) ? az.labIntro : LAB_INTRO_TR;
  },
};
