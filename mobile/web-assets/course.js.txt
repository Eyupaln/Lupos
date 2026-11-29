// ============================================================
//  DURAN · İşletim Sistemleri Laboratuvarı — kurs içeriği
//  Kaynak: OSTEP (Operating Systems: Three Easy Pieces)
//  Yeni soru/ünite eklemek için sadece bu dosya yeterli.
// ============================================================

const COURSE_TR = {
  units: [
    {
      id: "cpu",
      title: "CPU Zamanlama",
      subtitle: "FIFO · SJF · STCF · MLFQ",
      color: "#58cc02",
      colorDark: "#3f8c00",
      lessons: [
        { id: "cpu-learn", kind: "learn", learn: "cpu", icon: "📖", title: "CPU Zamanlama Rehberi", desc: "6 kısa kart · önce anla", xp: 15 },
        {
          id: "cpu-q",
          kind: "quiz",
          icon: "🧠",
          title: "Zamanlama Kavramları",
          desc: "4 soru · kavramları tazele",
          xp: 20,
          questions: [
            {
              q: "FIFO'da uzun süren bir iş, arkasında bekleyen kısa işleri geciktirir. Bu etkinin adı nedir?",
              opts: ["Konvoy etkisi", "Belady anomalisi", "Açlık (starvation)", "Thrashing"],
              a: 0,
              why: "Uzun iş kuyruğun başındayken kısa işler arkasında bekler: buna konvoy etkisi denir. FIFO'nun en bilinen zaafıdır.",
            },
            {
              q: "SJF neden gerçek sistemlerde tek başına kullanılamaz?",
              opts: [
                "Çok fazla bellek harcar",
                "İşlerin CPU süresini (burst) önceden bilemeyiz",
                "Sadece tek çekirdekte çalışır",
                "Kesme (interrupt) desteklemez",
              ],
              a: 1,
              why: "SJF en kısa işi seçmek ister ama burst süreleri önceden bilinmez. Gerçekte geçmiş davranıştan tahmin edilir.",
            },
            {
              q: "STCF (kesintili SJF) hangi metriği en aza indirir?",
              opts: [
                "Ortalama yanıt süresi (response time)",
                "Ortalama tamamlanma süresi (turnaround time)",
                "Bağlam geçişi sayısı",
                "Bellek kullanımı",
              ],
              a: 1,
              why: "Kalan süresi en az olanı çalıştırmak ortalama turnaround'ı minimize eder. Yanıt süresi için Round Robin daha iyidir.",
            },
            {
              q: "MLFQ'da periyodik priority boost neden gereklidir?",
              opts: [
                "CPU hızını artırmak için",
                "Uzun süredir bekleyen işlerin açlığını önlemek için",
                "Bellek sayfalarını boşaltmak için",
                "Önbelleği temizlemek için",
              ],
              a: 1,
              why: "Sürekli aşağı kuyruğa düşen işler hiç CPU alamayabilir. Boost, herkesi en üst kuyruğa taşıyarak açlığı kırar.",
            },
          ],
        },
        {
          id: "cpu-lab",
          kind: "lab",
          lab: "sched",
          icon: "📊",
          title: "Gantt Laboratuvarı",
          desc: "Süreç ekle · algoritmaları yarıştır",
          xp: 30,
        },
        {
          id: "cpu-mlfq",
          kind: "lab",
          lab: "mlfq",
          icon: "🪜",
          title: "MLFQ Simülatörü",
          desc: "Kuyruklar, quantum ve priority boost",
          xp: 30,
        },
      ],
    },
    {
      id: "mem",
      title: "Sanal Bellek",
      subtitle: "FIFO · LRU · Optimal · Clock",
      color: "#1cb0f6",
      colorDark: "#1287c4",
      lessons: [
        { id: "mem-learn", kind: "learn", learn: "mem", icon: "📖", title: "Sanal Bellek Rehberi", desc: "6 kısa kart · önce anla", xp: 15 },
        {
          id: "mem-q",
          kind: "quiz",
          icon: "🧠",
          title: "Sayfa Değiştirme Kavramları",
          desc: "4 soru · bellek yönetimi",
          xp: 20,
          questions: [
            {
              q: "Optimal (Belady) algoritması neden gerçek sistemlerde kullanılamaz?",
              opts: [
                "Çok yavaş çalışır",
                "Gelecekteki erişimleri bilmeyi gerektirir",
                "Sadece tek çerçeveyle çalışır",
                "Donanım desteği yoktur",
              ],
              a: 1,
              why: "Optimal, en uzun süre kullanılmayacak sayfayı seçer; bunun için geleceği bilmek gerekir. Bu yüzden sadece kıyas ölçütüdür.",
            },
            {
              q: "Belady anomalisi hangi algoritmada görülür?",
              opts: ["LRU", "Optimal", "FIFO", "Clock"],
              a: 2,
              why: "FIFO'da çerçeve sayısını artırmak sayfa hatası sayısını artırabilir. LRU ve Optimal'de bu olmaz (yığın algoritması).",
            },
            {
              q: "TLB nedir?",
              opts: [
                "Diskteki takas alanı",
                "Sanal → fiziksel adres çevirisini önbellekleyen küçük donanım tablosu",
                "Sayfa hatasını sayan sayaç",
                "Çekirdek zamanlayıcısı",
              ],
              a: 1,
              why: "TLB, sayfa tablosuna gitmeden çeviriyi hızlandıran küçük ve çok hızlı bir önbellektir. Isabet oranı yüksekse bellek erişimi hızlanır.",
            },
            {
              q: "LRU'nun pratikteki en büyük sorunu nedir?",
              opts: [
                "Sayfa hatası üretmez",
                "Her erişimin geçmişini tutmak pahalıdır",
                "Sadece FIFO ile çalışır",
                "Optimal'den daha kötüdür",
              ],
              a: 1,
              why: "LRU tam geçmiş ister; her erişimde zaman damgası güncellemek donanım desteği gerektirir. Clock, LRU'ya ucuz bir yaklaşımdır.",
            },
          ],
        },
        {
          id: "mem-lab",
          kind: "lab",
          lab: "paging",
          icon: "🧩",
          title: "Sayfa Değiştirme Laboratuvarı",
          desc: "Adım adım bellek · TLB · istatistik",
          xp: 30,
        },
        {
          id: "mem-belady",
          kind: "lab",
          lab: "paging",
          mode: "belady",
          icon: "📈",
          title: "Belady Anomalisi",
          desc: "Çerçeve artarken hata artar mı?",
          xp: 30,
        },
      ],
    },
    {
      id: "conc",
      title: "Eşzamanlılık",
      subtitle: "Mutex · Semaphore · Deadlock",
      color: "#ce82ff",
      colorDark: "#a568cc",
      lessons: [
        { id: "conc-learn", kind: "learn", learn: "conc", icon: "📖", title: "Eşzamanlılık Rehberi", desc: "5 kısa kart · önce anla", xp: 15 },
        {
          id: "conc-q",
          kind: "quiz",
          icon: "🧠",
          title: "Kilitlenme Kavramları",
          desc: "4 soru · deadlock & livelock",
          xp: 20,
          questions: [
            {
              q: "Aşağıdakilerden hangisi kilitlenmenin (deadlock) koşullarından biri DEĞİLDİR?",
              opts: [
                "Karşılıklı dışlama (mutual exclusion)",
                "Tut ve bekle (hold and wait)",
                "Kesme (preemption) var",
                "Döngüsel bekleme (circular wait)",
              ],
              a: 2,
              why: "Deadlock için kaynakların geri alınamaması gerekir; yani 'preemption yok' koşulu vardır. 'Kesme var' deadlock'u engelleyen şeydir.",
            },
            {
              q: "Filozofların çatalları numaraya göre alması (lock ordering) neyi engeller?",
              opts: [
                "Açlığı",
                "Döngüsel beklemeyi",
                "Bağlam geçişini",
                "Önbellek kaçırma oranını",
              ],
              a: 1,
              why: "Herkes aynı sırayla kilit alırsa bekleme zinciri döngü kuramaz; döngüsel bekleme kırılır.",
            },
            {
              q: "Livelock nedir?",
              opts: [
                "İş parçacıkları hiç çalışmaz",
                "İş parçacıkları sürekli durum değiştirir ama ilerleme olmaz",
                "Bellek dolduğu için sistem kilitlenir",
                "CPU sıcaklığı kritik seviyeye çıkar",
              ],
              a: 1,
              why: "Livelock'ta taraflar boşuna hareket eder; deadlock gibi donmazlar ama iş de ilerlemez.",
            },
            {
              q: "Aynı anda en fazla 4 filozofun masaya oturmasına izin vermek neden deadlock'u önler?",
              opts: [
                "Çatal sayısını artırır",
                "Beş filozofun aynı anda birer çatal tutup diğerini beklemesi imkânsız olur",
                "Filozofları hızlandırır",
                "Yemek süresini kısaltır",
              ],
              a: 1,
              why: "5 çatalın tamamı tutulup herkes ikincisini beklerse döngü oluşur. 4 kişiyle en az bir çatal her zaman boş kalır.",
            },
          ],
        },
        {
          id: "conc-lab",
          kind: "lab",
          lab: "phil",
          icon: "🍝",
          title: "Yemek Yiyen Filozoflar",
          desc: "Deadlock & Livelock yarat, lock ordering ile çöz",
          xp: 30,
        },
        {
          id: "conc-prodcon",
          kind: "lab",
          lab: "prodcon",
          icon: "🏭",
          title: "Üretici-Tüketici (Semafor)",
          desc: "Sınırlı tampon · mutex · empty & full semaforları",
          xp: 30,
        },
        {
          id: "conc-coffman",
          kind: "lab",
          lab: "coffman",
          icon: "🧩",
          title: "Deadlock Koşulları",
          desc: "4 koşul · hangisi kırılırsa kurtuluruz?",
          xp: 30,
        },
      ],
    },
  ],
};

// Dil "az" seçilibsə, tam Azərbaycanca kurs məzmununu istifadə et.
function pickCourse() {
  return (
    window.LuposI18n &&
    window.LuposI18n.language === "az" &&
    window.LUPOS_AZ_CONTENT &&
    window.LUPOS_AZ_CONTENT.course
  ) ? window.LUPOS_AZ_CONTENT.course : COURSE_TR;
}

function buildAllLessons() {
  return COURSE.units.flatMap((u) =>
    u.lessons.map((l) => ({ ...l, unitId: u.id, unitTitle: u.title }))
  );
}

let COURSE = pickCourse();
let ALL_LESSONS = buildAllLessons();

// Dil dəyişəndə app.js bu funksiyanı çağırır.
window.LuposCourse = {
  refresh() {
    COURSE = pickCourse();
    ALL_LESSONS = buildAllLessons();
  },
};
