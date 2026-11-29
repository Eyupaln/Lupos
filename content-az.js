// ============================================================
//  Lupos · Azərbaycanca məzmun
//  Dərs mətnləri, bələdçi kartları və laboratoriya girişləri.
//  i18n.js-dən əvvəl yüklənir; dil "az" olduqda course.js və
//  learn.js bu məlumatı Türkcə mənbə yerinə istifadə edir.
// ============================================================

// learn.js-dəki vizBlocks ilə eyni markup (bu fayl ondan əvvəl yüklənir)
function azViz(list, note) {
  const total = list.reduce((s, b) => s + b[1], 0);
  const bars = list.map((b) =>
    `<i style="flex:${b[1]};background:${b[2]}" title="${b[0]}: ${b[1]}">${b[0]}</i>`
  ).join("");
  return `<div class="viz"><div class="viz-bar">${bars}</div><div class="viz-axis"><span>0</span><span>${total}</span></div>${note ? `<div class="viz-note">${note}</div>` : ""}</div>`;
}
const AZ_G = "#58cc02", AZ_B = "#1cb0f6", AZ_P = "#ce82ff", AZ_O = "#ff9600";

window.LUPOS_AZ_CONTENT = {
  // ---------------- KURS ----------------
  course: {
    units: [
      {
        id: "cpu",
        title: "CPU Planlaşdırma",
        subtitle: "FIFO · SJF · STCF · MLFQ",
        color: "#58cc02",
        colorDark: "#3f8c00",
        lessons: [
          { id: "cpu-learn", kind: "learn", learn: "cpu", icon: "📖", title: "CPU Planlaşdırma Bələdçisi", desc: "6 qısa kart · əvvəlcə anla", xp: 15 },
          {
            id: "cpu-q",
            kind: "quiz",
            icon: "🧠",
            title: "Planlaşdırma Anlayışları",
            desc: "4 sual · anlayışları təzələ",
            xp: 20,
            questions: [
              {
                q: "FIFO-da uzun sürən bir iş arxasında gözləyən qısa işləri gecikdirir. Bu effektin adı nədir?",
                opts: ["Karvan effekti", "Belady anomaliyası", "Aclıq (starvation)", "Thrashing"],
                a: 0,
                why: "Uzun iş növbənin başında olanda qısa işlər arxasında gözləyir: buna karvan effekti deyilir. FIFO-nun ən məşhur zəifliyidir.",
              },
              {
                q: "SJF nə üçün real sistemlərdə tək başına istifadə oluna bilmir?",
                opts: [
                  "Çox yaddaş sərf edir",
                  "İşlərin CPU vaxtını (burst) əvvəlcədən bilmirik",
                  "Yalnız tək nüvədə işləyir",
                  "Kəsməni (interrupt) dəstəkləmir",
                ],
                a: 1,
                why: "SJF ən qısa işi seçmək istəyir, amma burst müddətləri əvvəlcədən bilinmir. Realda keçmiş davranışdan təxmin edilir.",
              },
              {
                q: "STCF (kəsilməli SJF) hansı metrikanı minimuma endirir?",
                opts: [
                  "Orta cavab vaxtı (response time)",
                  "Orta tamamlanma vaxtı (turnaround time)",
                  "Kontekst keçidi sayı",
                  "Yaddaş istifadəsi",
                ],
                a: 1,
                why: "Qalan vaxtı ən az olanı işlətmək orta turnaround-ı minimuma endirir. Cavab vaxtı üçün Round Robin daha yaxşıdır.",
              },
              {
                q: "MLFQ-da dövri priority boost nə üçün lazımdır?",
                opts: [
                  "CPU sürətini artırmaq üçün",
                  "Uzun müddət gözləyən işlərin aclığını qabaqlamaq üçün",
                  "Yaddaş səhifələrini boşaltmaq üçün",
                  "Keşi təmizləmək üçün",
                ],
                a: 1,
                why: "Daim aşağı növbəyə düşən işlər heç CPU ala bilməz. Boost hamını ən üst növbəyə keçirərək aclığı qırır.",
              },
            ],
          },
          {
            id: "cpu-lab",
            kind: "lab",
            lab: "sched",
            icon: "📊",
            title: "Gantt Laboratoriyası",
            desc: "Proses əlavə et · alqoritmləri yarışdır",
            xp: 30,
          },
          {
            id: "cpu-mlfq",
            kind: "lab",
            lab: "mlfq",
            icon: "🪜",
            title: "MLFQ Simulyatoru",
            desc: "Növbələr, quantum və priority boost",
            xp: 30,
          },
        ],
      },
      {
        id: "mem",
        title: "Virtual Yaddaş",
        subtitle: "FIFO · LRU · Optimal · Clock",
        color: "#1cb0f6",
        colorDark: "#1287c4",
        lessons: [
          { id: "mem-learn", kind: "learn", learn: "mem", icon: "📖", title: "Virtual Yaddaş Bələdçisi", desc: "6 qısa kart · əvvəlcə anla", xp: 15 },
          {
            id: "mem-q",
            kind: "quiz",
            icon: "🧠",
            title: "Səhifə Dəyişdirmə Anlayışları",
            desc: "4 sual · yaddaş idarəsi",
            xp: 20,
            questions: [
              {
                q: "Optimal (Belady) alqoritmi nə üçün real sistemlərdə istifadə oluna bilmir?",
                opts: [
                  "Çox yavaş işləyir",
                  "Gələcək müraciətləri bilməyi tələb edir",
                  "Yalnız tək çərçivə ilə işləyir",
                  "Aparat dəstəyi yoxdur",
                ],
                a: 1,
                why: "Optimal ən uzun müddət istifadə olunmayacaq səhifəni seçir; bunun üçün gələcəyi bilmək lazımdır. Ona görə yalnız müqayisə ölçütüdür.",
              },
              {
                q: "Belady anomaliyası hansı alqoritmdə görünür?",
                opts: ["LRU", "Optimal", "FIFO", "Clock"],
                a: 2,
                why: "FIFO-da çərçivə sayını artırmaq səhifə xətası sayını artıra bilər. LRU və Optimal-da bu olmur (yığın alqoritmi).",
              },
              {
                q: "TLB nədir?",
                opts: [
                  "Diskdəki takas sahəsi",
                  "Virtual → fiziki ünvan çevirməsini keşləyən kiçik aparat cədvəli",
                  "Səhifə xətasını sayan sayğac",
                  "Nüvə planlaşdırıcısı",
                ],
                a: 1,
                why: "TLB səhifə cədvəlinə getmədən çevirməni sürətləndirən kiçik və çox sürətli keşdir. İsabet nisbəti yüksəkdirsə, yaddaşa müraciət sürətlənir.",
              },
              {
                q: "LRU-nun praktikada ən böyük problemi nədir?",
                opts: [
                  "Səhifə xətası yaratmır",
                  "Hər müraciətin tarixçəsini saxlamaq bahadır",
                  "Yalnız FIFO ilə işləyir",
                  "Optimal-dan daha pisdir",
                ],
                a: 1,
                why: "LRU tam tarixçə istəyir; hər müraciətdə vaxt damğası yeniləmək aparat dəstəyi tələb edir. Clock LRU-ya ucuz yaxınlaşmadır.",
              },
            ],
          },
          {
            id: "mem-lab",
            kind: "lab",
            lab: "paging",
            icon: "🧩",
            title: "Səhifə Dəyişdirmə Laboratoriyası",
            desc: "Addım-addım yaddaş · TLB · statistika",
            xp: 30,
          },
          {
            id: "mem-belady",
            kind: "lab",
            lab: "paging",
            mode: "belady",
            icon: "📈",
            title: "Belady Anomaliyası",
            desc: "Çərçivə artarkən xəta artırmı?",
            xp: 30,
          },
        ],
      },
      {
        id: "conc",
        title: "Eyni vaxtlılıq",
        subtitle: "Mutex · Semaphore · Deadlock",
        color: "#ce82ff",
        colorDark: "#a568cc",
        lessons: [
          { id: "conc-learn", kind: "learn", learn: "conc", icon: "📖", title: "Eyni vaxtlılıq Bələdçisi", desc: "5 qısa kart · əvvəlcə anla", xp: 15 },
          {
            id: "conc-q",
            kind: "quiz",
            icon: "🧠",
            title: "Kilidlənmə Anlayışları",
            desc: "4 sual · deadlock & livelock",
            xp: 20,
            questions: [
              {
                q: "Aşağıdakılardan hansı deadlock şərtlərindən biri DEYİL?",
                opts: [
                  "Qarşılıqlı istisna (mutual exclusion)",
                  "Tut və gözlə (hold and wait)",
                  "Kəsmə (preemption) var",
                  "Dairəvi gözləmə (circular wait)",
                ],
                a: 2,
                why: "Deadlock üçün resursların geri alına bilməməsi lazımdır; yəni “preemption yoxdur” şərti var. “Kəsmə var” deadlock-u məhz qabaqlayan şeydir.",
              },
              {
                q: "Filosofların çəngəlləri nömrəyə görə alması (lock ordering) nəyi qabaqlayır?",
                opts: [
                  "Aclığı",
                  "Dairəvi gözləməni",
                  "Kontekst keçidini",
                  "Keş qaçırma nisbətini",
                ],
                a: 1,
                why: "Hamı eyni sıra ilə kilid alsa, gözləmə zənciri dövrə qura bilməz; dairəvi gözləmə qırılır.",
              },
              {
                q: "Livelock nədir?",
                opts: [
                  "İş parçacıqları heç işləmir",
                  "İş parçacıqları daim vəziyyət dəyişir, amma irəliləyiş olmur",
                  "Yaddaş dolduğu üçün sistem kilidlənir",
                  "CPU temperaturu kritik səviyyəyə qalxır",
                ],
                a: 1,
                why: "Livelock-da tərəflər boş yerə hərəkət edir; deadlock kimi donmurlar, amma iş də irəliləmir.",
              },
              {
                q: "Eyni vaxtda ən çoxu 4 filosofun masaya oturmasına icazə vermək nə üçün deadlock-u qabaqlayır?",
                opts: [
                  "Çəngəl sayını artırır",
                  "Beş filosofun eyni anda bir çəngəl tutub digərini gözləməsi qeyri-mümkün olur",
                  "Filosofları sürətləndirir",
                  "Yemək vaxtını qısaldır",
                ],
                a: 1,
                why: "5 çəngəlin hamısı tutulub hamı ikincisini gözləsə, dövrə yaranır. 4 nəfərlə ən azı bir çəngəl həmişə boş qalır.",
              },
            ],
          },
          {
            id: "conc-lab",
            kind: "lab",
            lab: "phil",
            icon: "🍝",
            title: "Yemək Yeyən Filosoflar",
            desc: "Deadlock & Livelock yarat, lock ordering ilə həll et",
            xp: 30,
          },
          {
            id: "conc-prodcon",
            kind: "lab",
            lab: "prodcon",
            icon: "🏭",
            title: "İstehsalçı-İstehlakçı (Semafor)",
            desc: "Məhdud bufer · mutex · empty & full semaforları",
            xp: 30,
          },
          {
            id: "conc-coffman",
            kind: "lab",
            lab: "coffman",
            icon: "🧩",
            title: "Deadlock Şərtləri",
            desc: "4 şərt · hansı pozulsa qurtarırıq?",
            xp: 30,
          },
        ],
      },
    ],
  },

  // ---------------- BƏLƏDÇİ KARTLARI ----------------
  learn: {
    cpu: [
      {
        e: "🚦", t: "CPU planlaşdırıcısı nə edir?",
        p: "Kompüterində onlarla proqram açıqdır, amma prosessor nüvəsi azdır. <b>Planlaşdırıcı (scheduler)</b> “indi CPU kimdə olsun?” sualına cavab verən əməliyyat sistemi hissəsidir.",
        life: "Tək kassalı marketdə kassir CPU, növbədəki müştərilər isə proseslərdir. Növbəni kimin təyin etməsi hamının nə qədər gözlədiyini dəyişir.",
        keys: ["Məqsəd: işləri ədalətli və sürətli bitirmək", "Hər alqoritm bir şey qazandırır, başqa bir şeydən güzəşt edir"],
      },
      {
        e: "⏱️", t: "İki ölçüt: turnaround və response",
        p: "<b>Turnaround</b> = işin bitmə vaxtı − gəlmə vaxtı. Yəni “işim nə vaxt tam bitdi?”<br><b>Response</b> = ilk işləmə anı − gəlmə vaxtı. Yəni “mənə ilk dəfə nə vaxt cavab verildi?”",
        life: "Yemək sifarişi verdin: yeməyin gəlməsi turnaround, ofisiantın “sifarişiniz qəbul edildi” deməsi response-dur.",
        keys: ["Turnaround: ümumi gözləmə", "Response: ilk reaksiyaya qədər keçən vaxt", "Hansına əhəmiyyət verdiyin alqoritmi seçdirir"],
      },
      {
        e: "🚛", t: "FIFO və karvan effekti",
        p: "FIFO “ilk gələn ilk işləyir” deyir. Qayda sadədir, amma uzun bir iş başa düşsə, arxadakı qısa işlər çox gözləyir. Məsələn: A=100, B=10, C=10 vaxt vahidi olsun, hamısı t=0-da gəlib.",
        viz: azViz([["A", 100, AZ_O], ["B", 10, AZ_B], ["C", 10, AZ_P]], "Orta turnaround = (100 + 110 + 120) / 3 = <b>110</b>"),
        life: "Marketdə qarşındakının arabası ağzına qədər doludur. Sən sadəcə süd alacaqdın, amma növbəni gözləyirsən.",
        keys: ["Bu vəziyyətə karvan effekti deyilir", "FIFO ədalətli görünür, amma ortanı poza bilər"],
      },
      {
        e: "⚡", t: "SJF və STCF: qısa iş əvvəl",
        p: "Eyni işləri ən qısadan başlayaraq sıralasaq, orta çox aşağı düşür. <b>SJF</b> iş başladıqdan sonra onu bölmür. <b>STCF</b> daha qısa bir iş gəlsə, işləyəni dayandırıb ona keçir (kəsilməli).",
        viz: azViz([["B", 10, AZ_B], ["C", 10, AZ_P], ["A", 100, AZ_O]], "Orta turnaround = (10 + 20 + 120) / 3 = <b>50</b> (FIFO-da 110 idi)"),
        life: "Marketdə “5 məhsuldan az sürətli kassa” açmaq kimi: qısa işlər tez çıxır, orta gözləmə azalır.",
        keys: ["STCF orta turnaround-ı minimuma endirir", "Problem: burst vaxtını əvvəlcədən bilmirik", "Uzun işlər aclıq yaşaya bilər"],
      },
      {
        e: "🔄", t: "Round Robin: növbə ilə kiçik dilimlər",
        p: "Hər kəsə növbə ilə <b>quantum</b> qədər CPU verilir, vaxtı bitən növbənin sonuna keçir. Response vaxtı çox yaxşı olur, çünki hər kəs tez bir tur alır. Bədəli: hər keçiddə <b>kontekst dəyişmə</b> (context switch) xərci.",
        life: "Müəllimin hər şagirdə növbə ilə 2 dəqiqə söz verməsi. Hər kəs danışır, amma heç kim mövzusunu tez bitirə bilmir.",
        keys: ["Quantum kiçik → response yaxşı, keçid xərci yüksək", "Quantum böyük → FIFO-ya yaxınlaşır", "Turnaround üçün pis seçimdir"],
      },
      {
        e: "🪜", t: "MLFQ: işi izləyib öyrənən planlaşdırıcı",
        p: "MLFQ bir neçə prioritet növbəsindən istifadə edir. Hamı ən üstdə başlayır. Quantumunu bitirən işin prioriteti düşür (CPU-a həssas sayılır), CPU-nu tez buraxan işlər yuxarıda qalır (interaktiv sayılır). Müəyyən aralıqlarla <b>priority boost</b> hamını yenidən ən üstə qaldırır.",
        life: "Sürətli iş görən işçiyə yeni tapşırıqlar gəlməyə davam edir, uzun sürən işlər arxa plana keçir. Boost isə “hamı yenidən masa başına” yığıncağıdır.",
        keys: ["Müddəti əvvəlcədən bilməyə ehtiyac yoxdur", "Boost olmasa, alt növbədəki işlər aclıqdan qalır", "Real əməliyyat sistemləri buna bənzər strukturlar istifadə edir"],
      },
    ],
    mem: [
      {
        e: "🗺️", t: "Virtual yaddaş: hər proqrama öz dünyası",
        p: "Hər proqram öz yaddaşını tək parça və geniş hesab edir. Əslində yaddaş bərabər ölçülü <b>səhifələrə</b> bölünür, fiziki RAM-dakı qarşılıqları <b>çərçivə (frame)</b> adlanır. Səhifə cədvəli hansı səhifənin hansı çərçivədə olduğunu saxlayır.",
        life: "Kitabxanada kitablar (səhifələr) rəflərin (çərçivələr) içində yer alır. Kataloq (səhifə cədvəli) kitabın hansı rəfdə olduğunu deyir.",
        keys: ["Səhifə = virtual tərəfin vahidi", "Çərçivə = RAM tərəfinin vahidi", "Hamısı eyni ölçüdədir"],
      },
      {
        e: "💥", t: "Səhifə xətası (page fault)",
        p: "Tələb olunan səhifə RAM-da deyilsə <b>səhifə xətası</b> olur. Əməliyyat sistemi səhifəni diskdən gətirir. RAM-da boş çərçivə yoxdursa, içəridən birini çıxarmalıdır. Hansı səhifənin çıxarılacağına <b>səhifə dəyişdirmə alqoritmi</b> qərar verir.",
        life: "Masan doludur və yeni kitab lazımdır. Bir kitabı rəfə qaytarmalısan. Hansını qaytaracağın seçimi alqoritmdir.",
        keys: ["Diskə müraciət RAM-dan minlərlə dəfə yavaşdır", "Yaxşı alqoritm = az səhifə xətası"],
      },
      {
        e: "⚡", t: "TLB: çevirməni sürətləndirən keş",
        p: "Hər yaddaş müraciətində səhifə cədvəlinə baxmaq yavaşdır. <b>TLB</b> son çevirmələri saxlayan kiçik və sürətli aparat cədvəlidir. Əvvəlcə oraya baxılır. Varsa (isabet/hit) sürətli yol, yoxsa (qaçırma/miss) səhifə cədvəlinə enilir.",
        life: "Tez-tez zəng etdiyin telefon nömrələrini kağıza yazıb cibində daşımaq kimi. Rehberi açmadan zəng edə bilərsən.",
        keys: ["İsabet nisbəti yüksək → müraciət sürətli", "Səhifə xətası ilə TLB qaçırması eyni şey deyil"],
      },
      {
        e: "📉", t: "FIFO və Belady anomaliyası",
        p: "FIFO ən köhnə gələn səhifəni çıxarır. Maraqlıdır ki, bəzən <b>daha çox çərçivə vermək xətanı artırır</b>. İstinad ardıcıllığı 1 2 3 4 1 2 5 1 2 3 4 5 ilə: 3 çərçivədə 9 xəta, 4 çərçivədə 10 xəta olur.",
        viz: azViz([["3 çərçivə: 9 xəta", 9, AZ_G], ["4 çərçivə: 10 xəta", 10, "#ff4b4b"]], "Daha çox yaddaş, daha çox xəta: Belady anomaliyası"),
        life: "Köhnə kitab həmişə ən az işə yarayan kitab deyil. Sadəcə ən əvvəl gəldiyi üçün atılır.",
        keys: ["FIFO-da görünür, LRU və Optimal-da görünmür", "Belady laboratoriyasında özün sına"],
      },
      {
        e: "🔮", t: "Optimal və LRU",
        p: "<b>Optimal</b> gələcəkdə ən gec istifadə olunacaq səhifəni çıxarır. Ən az xəta edir, amma gələcəyi bilmək lazımdır, yəni yalnız müqayisə ölçütüdür. <b>LRU</b> keçmişə baxır: ən uzun müddət istifadə olunmayan səhifə çıxarılır. Keçmiş gələcək üçün yaxşı təxmindir.",
        life: "Telefondakı “son istifadə olunan tətbiqlər” siyahısı: ən aşağıda qalanı bağlayırsan.",
        keys: ["Optimal: gələcək məlumatı lazımdır", "LRU: yaxşı təxmin, amma izləməsi bahalıdır"],
      },
      {
        e: "🕐", t: "Clock: LRU-nun ucuz qardaşı",
        p: "Hər səhifənin bir “istifadə olundu” biti var. Saat əqrəbi səhifələri dolaşır: bit 1-dirsə sıfırlayıb keçir (ikinci şans), 0-dırsa o səhifəni çıxarır. Tam tarixçə saxlamadan LRU-ya yaxın nəticə verir.",
        life: "Rəhbərin otaq-otaq gəzib “istifadə olunurmu?” soruşması. İşarə varsa silir və davam edir.",
        keys: ["Aparat xərci aşağıdır", "Real sistemlərdə Clock bənzəri üsullar geniş yayılıb"],
      },
    ],
    conc: [
      {
        e: "🧵", t: "Nə üçün kilid (mutex) lazımdır?",
        p: "İki iş parçacığı eyni məlumatı eyni anda dəyişsə, nəticə sıradan asılı olur (<b>race condition</b>). <b>Mutex</b> bir bölgəyə eyni anda yalnız bir iş parçacığını buraxır.",
        life: "Tək nəfərlik tualet kimi: içəri doludursa, qapıda gözləyirsən.",
        keys: ["Kritik bölgə: yalnız bir iş parçacığı", "Kilid təhlükəsizlik gətirir, amma yeni risk də: deadlock"],
      },
      {
        e: "🔒", t: "Deadlock və 4 şərt",
        p: "Deadlock-da iş parçacıqları bir-birinin tutduğu resursu gözləyib sonsuza qədər ilişib qalır. Dörd şərt <b>eyni anda</b> ödənməlidir:<br>1) Qarşılıqlı istisna · 2) Tut və gözlə · 3) Kəsmə yoxdur · 4) Dairəvi gözləmə",
        life: "Dar körpüdə iki maşın üz-üzə qalıb. İkisi də geri getmir.",
        keys: ["Birini belə pozsan, deadlock olmaz", "Praktikada ən asan pozulan: dairəvi gözləmə"],
      },
      {
        e: "🍝", t: "Yemək yeyən filosoflar",
        p: "5 filosof, 5 çəngəl. Yemək üçün hər iki tərəfdəki çəngəli də almaq lazımdır. Hamı əvvəlcə soldakını götürsə, hamı sağdakını gözləyir: tam dairəvi gözləmə və deadlock.",
        life: "Beş dost dəyirmi masada, aralarında bir-bir çəngəl var. Hamı bir çəngəl tutur, heç kim buraxmır.",
        keys: ["Klassik deadlock modeli", "Laboratoriyada əvvəlcə yarat, sonra həll et"],
      },
      {
        e: "🛠️", t: "Həll yolları",
        p: "<b>Kilid sıralaması:</b> hamı çəngəlləri nömrə sırası ilə alır, dövrə qurula bilmir.<br><b>Oturacaq məhdudiyyəti:</b> eyni anda ən çoxu 4 nəfər masaya oturur, ən azı bir çəngəl boş qalır.<br><b>Asimmetriya:</b> bir filosof əvvəlcə sağdakını alır.",
        life: "Yol hərəkəti qaydası kimi: hamı eyni istiqamətdə dönürsə, qovşaq kilidlənmir.",
        keys: ["Hər həll fərqli bir şərti pozur", "Kilid sıralaması dairəvi gözləməni qabaqlayır"],
      },
      {
        e: "🌀", t: "Livelock və aclıq",
        p: "<b>Livelock</b>: tərəflər daim reaksiya verib vəziyyət dəyişir, amma irəliləyiş olmur. <b>Aclıq (starvation)</b>: bir iş daim növbə tapa bilmir. İkisində də sistem donmur, amma iş bitmir.",
        life: "Dəhlizdə rastlaşıb ikiniz də eyni tərəfə çəkilirsiniz. Ayrılırsan, yenə eyni tərəfə gedirsən.",
        keys: ["Deadlock: heç kim hərəkət etmir", "Livelock: hamı hərəkət edir, irəliləyiş yoxdur"],
      },
      {
        e: "🏭", t: "İstehsalçı-İstehlakçı və Semaforlar",
        p: "İstehsalçı ortaq buferə məlumat qoyur, istehlakçı götürür. <b>empty</b> və <b>full</b> semaforları daşmanı/boşdan oxumağı qabaqlayır; <b>mutex</b> isə eyni anda yalnız bir iş parçacığının buferə toxunmasını təmin edir.",
        life: "Fırındakı piştaxta (5 çörəklik): fırınçı yer varsa bişirir (empty > 0), müştəri çörək varsa alır (full > 0).",
        keys: ["Əvvəlcə semafor (empty/full), sonra mutex al!", "Tərs sıra (əvvəlcə mutex) deadlock yarada bilər"],
      },
    ],
  },

  // ---------------- LABORATORİYA GİRİŞLƏRİ ----------------
  labIntro: {
    "cpu-lab": {
      t: "Gantt laboratoriyası",
      steps: ["Proseslər bölməsindən proses əlavə et və ya müddətlərini anlıq dəyiş.", "Alqoritm bölməsindən bir alqoritm seç, aşağıdakı ▶ Başlat ilə canlı oynat.", "⚖ düyməsi ilə bütün alqoritmləri müqayisə et; Gantt və göstəricilər Nəticə bölməsindədir."],
      goal: "Məqsəd: eyni işlərdə hansı alqoritmin turnaround, hansının response baxımından yaxşı olduğunu tapmaq.",
    },
    "cpu-mlfq": {
      t: "MLFQ simulyatoru",
      steps: ["Quantumları və Priority Boost aralığını tənzimlə (və ya söndür).", "▶▶ OYNAT ilə işlərin Q0 → Q1 → Q2 düşüşünü canlı izlə.", "Boost anında bütün işlərin necə Q0-a qalxdığını gör."],
      goal: "Məqsəd: işlərin niyə aşağı düşdüyünü və boost-un aclığı necə həll etdiyini anlamaq.",
    },
    "mem-lab": {
      t: "Səhifə dəyişdirmə laboratoriyası",
      steps: ["İstinad ardıcıllığını yaz, çərçivə sayını və alqoritmi seç.", "▶ Oynat və ya ◀ ▶ ilə yaddaşı və Clock əqrəbini addım-addım izlə.", "TLB-ni açaraq virtual→fiziki çevirmə isabet nisbətini gör."],
      goal: "Məqsəd: eyni ardıcıllıqda FIFO, LRU, Optimal və Clock-un neçə xəta etdiyini müqayisə etmək.",
    },
    "mem-belady": {
      t: "Belady anomaliyası",
      steps: ["Hazır ardıcıllıqdan istifadə et (1 2 3 4 1 2 5 1 2 3 4 5).", "Çərçivə sayını 3-dən 4-ə artır.", "Qrafikdə FIFO xətasının 9-dan 10-a necə atladığını yoxla."],
      goal: "Məqsəd: daha çox yaddaşın həmişə daha az xəta demək olmadığını öz gözünlə görmək.",
    },
    "conc-lab": {
      t: "Yemək yeyən filosoflar",
      steps: ["Sadə rejimdə “Hamı acsın” ilə deadlock-u canlı gör.", "Geri çəkilmə rejimi ilə livelock-u izlə.", "Bir toxunuşla Lock Ordering və ya Ən çox 4 nəfər həllini aç."],
      goal: "Məqsəd: deadlock və livelock yaradaraq OSTEP həllərinin dövrəni necə qırdığını anlamaq.",
    },
    "conc-prodcon": {
      t: "İstehsalçı-İstehlakçı (Semaforlar)",
      steps: ["Sinxronizasiya söndürülü olanda Race Condition / daşma xətasını gör.", "Mutex + Semafor-u açıb empty, full və mutex sayğaclarını izlə.", "İstehsalçı və istehlakçı sürətlərini dəyişərək buferi sına."],
      goal: "Məqsəd: məhdud bufer problemində mutex və semaforların niyə birlikdə lazım olduğunu görmək.",
    },
    "conc-coffman": {
      t: "Deadlock şərtləri",
      steps: ["Dörd şərt də açıq olanda vəziyyəti izlə: deadlock.", "Şərtlərdən birini bağla və vəziyyətin necə dəyişdiyinə bax.", "Həm deadlock, həm təhlükəsiz vəziyyəti gördükdən sonra bitirmə düyməsi açılır."],
      goal: "Məqsəd: dörd şərtin hər birinin niyə vacib olduğunu görmək.",
    },
  },
};
