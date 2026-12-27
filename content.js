/* =====================================================================
   BÜTÜN KİŞİSEL İÇERİK BURADA.  Sadece bu dosyayı düzenlemen yeterli.
   - Metinleri tırnak ("...") içinde tut.
   - Satır sonlarındaki virgülleri silme.
   - Mektupta boş satır bırakmak için \n\n kullan.
   - Metinlerde 🐰 yazarsan sitede pembe minik tavşan kafasına dönüşür.
   ===================================================================== */
window.CONTENT = {

  /* ---------- Ses ---------- */
  sound: true,                           // false yaparsan site sessiz başlar (sağ üstteki düğmeyle açılabilir)

  /* ---------- Açılış ekranı ---------- */
  introText: "Sana bir şey getirdim 💌",
  introHint: "Zarfa tıkla",
  introOpening: "Aç bakalım…",

  /* ---------- Mektup ---------- */
  nickname: "Biricik tavşanım",          // mektubun ilk satırı: "Biricik tavşanım,"
  letter:
    "Biliyorum bugün canın sıkkın. Keşke şu an yanında olsam, sana sımsıkı sarılsam ve hiçbir şey demeden yanında otursam.\n\n" +
    "İstanbul'la İzmir arası kâğıt üstünde bir sürü kilometre ama ben kendimi sana hiç uzak hissetmiyorum. Aklım hep sende.\n\n" +
    "Bu site senin için. Canın ne zaman sıkılsa aç, butona bas, kuponlarını kullan, fotoğraflarımıza bak. Ve unutma: sen çok değerlisin, ben de hep buradayım.",
  letterSign: "Seni çok seven tavşanın panpinipon 🐰",
  letterSpeed: 24,                       // küçük sayı = daha hızlı yazar (milisaniye)
  letterSkipHint: "Hepsini görmek için mektuba tıkla",
  scrollHint: "Aşağı kaydır",

  /* ---------- "Canın sıkılınca bas" ---------- */
  notesTitle: "Canın sıkılınca bas",
  notesSub: "Her basışta tavşan sana yeni bir not söyleyecek.",
  notesButton: "Bana bir not ver",
  notesFirstBubble: "Hazırım, bas bakalım!",
  notes: [
    "Şu an burada olsaydım sana sımsıkı sarılırdım.",
    "Sen benim en sevdiğim insansın.",
    "Canın sıkıldıysa bil ki bu geçecek. Ben de her zaman buradayım.",
    "Gülüşün aklıma geldi, ben de gülümsedim.",
    "İstanbul'la İzmir arası sadece bir telefon kadar.",
    "Bugün kendine biraz daha nazik ol. Sen çok değerlisin.",
    "Bir tavşan sana kocaman bir sarılma gönderdi. Panpinipon.",
    "Seni düşünmeden geçen bir günüm yok.",
    "Zor günler de geçer. Sen düşündüğünden çok daha güçlüsün.",
    "Dünyanın en tatlı ve en güzel insanı şu an bu ekrana bakıyor.",
    "İstersen hiçbir şey anlatma. Telefonda sessizce yanında durayım.",
    "Sen varsın diye bazı günler çok daha güzel.",
    "En çok sana sarılınca huzur bulacakmışım gibi hissediyorum.",
    "Kavuşacağımız günü sayıyorum.",
    "Bir tavşandan daha tatlı olduğunu söylemiş miydim? Şimdi söyledim.",
    "Canın sıkılınca bu butona basmayı unutma. Ben hep burada olacağım.",
    "Sen çok güzel bir insansın ve seni çok seviyorum.",
    "Gözlerini kapat, şimdi sana sımsıkı sarıldığımı düşün.",
    "Dünyanın en güzel gülüşü sende, saklama onu.",
    "Bir kere daha bas, sana bir öpücük borçluyum.",
    "Sen benim en sevdiğim tesadüfsün.",
    "Panpinipon sana uzaktan kocaman bir öpücük yolladı.",
    "Seninle konuşmak günümün en güzel anı."
  ],

  /* ---------- Kupon kitapçığı ---------- */
  couponsTitle: "Kupon kitapçığın",
  couponsSub: "Kullanmak istediğin kuponun üstüne tıkla. Yırtılınca geri dönüşü yok!",
  couponUsedLabel: "Kullanıldı",
  coupons: [
    "1 sınırsız sarılma",
    "Birlikte film gecesi",
    "Sana özel bir şarkı söyleme kuponu",
    "Panpinipon sarılması (en sıkısından)",
    "Saç okşama kuponu"
  ],

  /* ---------- Anılarımız (fotoğraflar) ----------
     Dosyaları images/ klasörüne koy, adlarını buraya yaz.
     Liste boşsa bu bölüm hiç görünmez. Sıra burada yazdığın sıradır.
  */
  photosTitle: "Anılarımız",
  photosSub: "Birine tıkla, büyüsün. Ok tuşlarıyla diğerlerine geç.",
  photos: [
    { src: "IMG_20261218_162156_862.jpg", caption: "Dünyanın en güzeli" },
    { src: "Screenshot_20261210_115842_WhatsApp.jpg", caption: "Pufpuf yanaklar" },
    { src: "55e7f847-0812-49c1-88db-0bbf0ecb82c3-1_all_1319.jpg", caption: "Bu minnoş kim acaba?" },
    { src: "5b4b8878-a334-4aab-a0e3-66cd8429882c-1_all_5527.jpg", caption: "Şapkalı minik poz" },
    { src: "5b4b8878-a334-4aab-a0e3-66cd8429882c-1_all_5567.jpg", caption: "Külahını takmış, hazır" },
    { src: "attachment.jpg", caption: "About You çalarken" },
    { src: "ItTakesTwo_GuC5r8UdA2.jpg", caption: "Beni yakarken" },
    { src: "ItTakesTwo_5SxtpxyDpE.jpg", caption: "Sen neredeysen ben orada" },
    { src: "ItTakesTwo_H7x4Bzp45a.jpg", caption: "Denizanalarında zıplarken" },
    { src: "2011401.jpg", caption: "Karanlıkta bile ışığımsın" },
    { src: "2034451.jpg", caption: "Kocaman dünyada ikimiz" },
    { src: "203CF51.jpg", caption: "Seninleyken zaman durmalı" },
    { src: "2052001.jpg", caption: "Seninle her yer masal" },
    { src: "2082D11.jpg", caption: "Parlayan palamut tapınağı" },
    { src: "20751C1.jpg", caption: "Kalpli uçağımızla" },
    { src: "20EDD21.jpg", caption: "Sincapla pazarlık" },
    { src: "20F2681.jpg", caption: "Mor çimlerde ikimiz" },
    { src: "FortniteClient-Win64-Shipping_0C33JKIvDv.jpg", caption: "Bankta ikimiz" },
    { src: "FortniteClient-Win64-Shipping_gmMOWwVac0.jpg", caption: "Dans molası" },
    { src: "FortniteClient-Win64-Shipping_ItGBFaUPk3.jpg", caption: "Bir dans daha" },
    { src: "FortniteClient-Win64-Shipping_JzFr2uGKG5.jpg", caption: "Göl kenarında bank" },
    { src: "FortniteClient-Win64-Shipping_t1B9NacCpC.jpg", caption: "Hayalimiz" },
    { src: "FortniteClient-Win64-Shipping_TRtJs6NUgL.jpg", caption: "Birazda arabada dans" },
    { src: "image.jpg", caption: "Arabayla gezinti" },
    { src: "imasge.jpg", caption: "Kıvırırkene" },
    { src: "imagsadae.jpg", caption: "Birlikte çizdiğimiz kalp" },
    { src: "imasadge.jpg", caption: "Minik tavşan çizimimiz" },
    { src: "imsage.jpg", caption: "Efsane mesaj" }
  ],

  /* ---------- Video ----------
     Dosyayı videos/ klasörüne koy, adını yaz (örn. "tavsan.mp4").
     Boş bırakırsan bölüm görünmez. */
  videoTitle: "Senin için yaptım",
  videoSub: "",
  video: "",
  videoPoster: "",                       // isteğe bağlı kapak resmi (images/ içinden, örn. "kapak.jpg")

  /* ---------- Kapanış ---------- */
  closing: "Canın sıkılmasın, ben hep buradayım 🐰",
  myName: "Senin tavşanın panpinipon",   // "— Senin tavşanın panpinipon" diye imza olur
  whatsappButton: "Bana yaz",
  whatsappNumber: "",                    // örn. "905321234567" (başında + yok). Boşsa buton görünmez.
  whatsappText: "Canım sıkıldı, bana sarılır mısın? 🐰",

  /* ---------- Ortak not panosu ----------
     İkinizin istediği zaman not bırakabileceği pano.
     Çalışması için README'deki "Not panosunu kurmak" adımlarını yap ve
     Firebase'in verdiği bilgileri aşağıdaki firebase kısmına yapıştır.
     firebase boşken pano görünmez (demo: true ise sadece bu bilgisayarda denenir). */
  board: {
    title: "Not panomuz",
    sub: "İstediğin zaman bir not bırak. Ben de bırakırım.",
    meName: "Panpinipon",                // sen
    youName: "Tatlım",                   // o
    placeholder: "Aklından geçen bir şey yaz…",
    button: "Panoya as",
    empty: "Pano daha boş. İlk notu sen as.",
    demo: false,                         // true: Firebase olmadan sadece bu bilgisayarda dener
    firebase: {
      apiKey: "",
      authDomain: "",
      projectId: "",
      appId: ""
    }
  },

  /* ---------- Sağ alttaki tavşan: karanlıkta mektup, güller ve buket ----------
     letter boşsa sağ alttaki tavşan hiç görünmez.
     Paragraf arası için \n\n yaz.
     Mektubu değiştirince id'yi 1 artır: "1" bildirimi yeniden çıkar. */
  gift: {
    id: 1,
    title: "Gül bahçesi",                // "Geçmiş mesajlar" bölümünde görünen adı
    date: "25 Aralık",
    tease: "Pişt, bi bakar mısın?",
    teaseButton: "Mesaja git",
    say: "Sana bi mesaj getirdim",
    letter: "Güzelim,\n\nBugün tüm gün sabah söylediklerini düşündüm. Sadece onları değil, seni de düşündüm. Düşündüklerimi sana da söylemek istedim.\n\nÖncelikle dün için senden özür dilerim. Senin yanındayken bazen salaklaşabiliyorum. Bazen ne diyeceğimi bilemiyorum. Kilitlenip kalıyorum öyle. Söylediklerime dikkat etmeye çalışıyorum ama bazen unutuyorum ve saçmalayabiliyorum. Seni gerçekten çok seviyorum. İnsan sevdiğinin yanında saçmalar derlermiş, doğruymuş, bunu öğrendim. Ama bu böyle davranacağım anlamına gelmiyor tabii ki de. Bunun farkındayım. Dikkat ediyorum. Çabalıyorum. Uğraşıyorum.\n\nBelki yazı yazma konusunda iyi değilimdir ama içimdekileri sana anlatmak isterim.\n\nHayatıma girdiğinden beri ben ve hayatım çok değişti. Artık dünyaya farklı bir gözle bakıyorum. Tüm gün seni düşünüyorum. Seninle konuşmak bile çok iyi geliyor. Mesela bugün seninle konuştuğumuzda yüzüm hemen gülmeye başladı. Yani ne diyeceğimi bilmiyorum ama iyi ki hayatımdasın. İyi ki varsın.\n\nBundan sonra da hareketlerime daha dikkat edicem, buna emin olabilirsin.\n\nSevgili tavşanın panpinipon",
    letterEnd: "Sana bir hediyem var",
    speed: 45,                           // bir harfin süresi (milisaniye). Büyüdükçe yavaşlar
    hint: "bir yere dokun",
    tag: "Senin için",
    wish: "Dünyanın en güzel ve tatlı kızına",   // sonuna beyaz kalp kendiliğinden gelir
    exit: "Siteye dön",
    music: "sarki.mp3",                  // arka plan şarkısı: dosyayı music/ klasörüne koy, adını yaz ("sarki.mp3"). Boşsa şarkı yok
    soundEffects: false,                 // karanlık sahnede tıkırtı, zil gibi efektler. false: sadece şarkı
    musicVolume: 0.03,                   // 0 ile 1 arası
    words: ["tatlım", "panpinipon", "güzelim"]   // tavşanı, gülleri ve buketi ören kelimeler
  },

  /* ---------- Geçmiş mesajlar: tavşanın eskiden getirdikleri burada durur ---------- */
  gecmis: {
    title: "Geçmiş mesajlar",
    sub: "Tavşanın getirdikleri burada. İstediğini yeniden aç."
  },

  /* ---------- Yıldızların altında: uzanıp konuşan iki tavşan ----------
     konusma kısmına her satıra bir cümle yaz:
       E: erkeğin cümlesi
       K: kızın cümlesi
       (el ele)       el ele tutuşurlar
       (yıldız)       bir yıldız kayar
       (kızarır)      yanakları kızarır
       (gülerler)     gözleri kapanıp gülerler
       Son yazı: yıldızlar ayda birleşip patladıktan sonra çıkan cümle (beyaz kalp kendiliğinden gelir)
     konusma boşsa bu sahne çıkmaz, tavşan yine eski mektubu getirir.
     Konuşmayı değiştirince id'yi 1 artır: "1" bildirimi yeniden çıkar. */
  gece: {
    id: 1,
    tease: "Pişt, bir şey daha var",
    teaseButton: "Gel bak",
    title: "Yıldızların altında",         // "Geçmiş mesajlar" bölümünde görünen adı
    date: "",
    speed: 42,                           // bir harfin süresi (milisaniye)
    wait: 1.5,                           // cümle bitince bekleme (saniye). Uzun cümlede kendiliğinden artar
    music: "dandelions.mp3",             // bu sahnenin şarkısı. Dosyanın kendisi de çok kısıldı
    musicVolume: 0.4,                    // 0 ile 1 arası. Biraz daha duyulsun istersen büyüt
    konusma: `
      E: Biliyor musun…
      E: Seninle yatıp yıldızları izlemek çok huzur verici.
      (yıldız)
      E: Bazı şeyler istediğimiz gibi gitmeyebiliyor.
      E: Özellikle elimizde olmayan sebepler yüzünden olması daha da can sıkıcı.
      E: Ama beraber olduğumuz sürece ne yapıp edip istediğimiz her şeyi yapabiliriz.
      E: Ben senin her zaman yanındayım güzelim. Seninle her şeye varım.
      (kızarır)
      E: Canın sıkkın oldu mu benim de canım sıkkın oluyor.
      E: Sen anlatmasan bile ben sessizce yanında dururum.
      E: Konuşmadan sarılırız. Uzaklara dalarız.
      E: Sen konuşmadan ben seni yine anlarım.
      (el ele)
      E: Bir gün gelicek ve gerçekten de seninle beraber bu yıldızların altında uzanıcaz.
      E: İstediğimiz kasaba hayatını yaşicaz. Herkesten uzak, sadece ikimiz.
      E: Seni seviyorum tatlım.
      Son yazı: Gökyüzündeki bütün yıldızlar birleşti, yine de senin kadar parlayamadı güzelim
    `
  },

  /* ---------- Saklı tavşan ---------- */
  secretTitle: "Beni buldun! 🐰",
  secretMessage: "Gizli mesaj: Seni her şeyden çok seviyorum tatlım. Bunu hep hatırla.",
  secretClose: "Kapat"
};
