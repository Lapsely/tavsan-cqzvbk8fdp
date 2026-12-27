# Tavşanlı sürpriz site 🐰

Saf HTML + CSS + JavaScript. Kurulum, derleme ya da paket gerekmez.

```
index.html          sayfa iskeleti
style.css           görünüm
script.js           davranışlar (tavşan, mektup, kuponlar…)
gift.js             sağ alttaki tavşanın karanlık sahnesi (mektup, gül bahçesi, buket)
content.js          ← BÜTÜN METİNLER BURADA, sadece bunu düzenle
images/             fotoğraflar
videos/             video (örn. origami tavşan stop-motion)
optimize-images.ps1 fotoğraf küçültme scripti
```

---

## 1. Metinleri değiştirmek

`content.js` dosyasını Not Defteri ya da VS Code ile aç. Bütün kişisel içerik orada duruyor:

| Alan | Ne işe yarar |
|---|---|
| `nickname` | Mektubun ilk satırı (sonuna virgül otomatik eklenir) |
| `letter` | Mektup metni. Paragraf arası için `\n\n` |
| `letterSign` | Mektubun altındaki el yazısı imza |
| `notes` | "Canın sıkılınca bas" notları (istediğin kadar ekle) |
| `coupons` | Kuponlar |
| `photos` | Fotoğraf listesi (aşağıya bak) |
| `video` | Video dosyasının adı (`videos/` içinde) |
| `closing`, `myName` | Kapanış cümlesi ve imzan |
| `whatsappNumber` | Numaran, ülke koduyla: `905321234567`. Boşsa buton gizlenir |
| `secretMessage` | Saklı tavşanı bulunca çıkan gizli mesaj |
| `gift` | Sağ alttaki tavşanın getirdiği mektup ve buket (aşağıda 8. bölüm) |
| `board` | En alttaki ortak not panosu (aşağıda 7. bölüm) |

Metnin herhangi bir yerine 🐰 yazarsan sitede o emoji yerine minik pembe bir tavşan kafası çizilir.

Kurallar:
- Metinler çift tırnak içinde kalsın: `"Merhaba"`.
- Metnin içinde çift tırnak kullanacaksan başına ters bölü koy: `"O gün \"evet\" dedin"`.
- Satır sonlarındaki virgülleri silme.
- Dosyayı **UTF-8** olarak kaydet (VS Code ve Not Defteri varsayılan olarak öyle kaydeder). Türkçe harfler böyle düzgün görünür.

Bozduysan tarayıcıda sayfa boş/yarım gelir. `F12` → Console sekmesi hangi satırda hata olduğunu söyler.

## 2. Fotoğraf eklemek

1. Orijinal fotoğrafları proje klasöründe `photos-original` adında bir klasöre koy.
2. Klasörde PowerShell aç (klasörde boş yere Shift + sağ tık → "PowerShell penceresini burada aç") ve çalıştır:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\optimize-images.ps1
   ```
   Script her fotoğrafın uzun kenarını 1600 piksele indirip JPEG kalite 82 ile `images/` klasörüne yazar. Telefonun yan çektiği fotoğrafları düzeltir ve konum (GPS) bilgisini siler. Tipik sonuç: fotoğraf başı 200–450 KB.
3. `content.js` içinde `photos` listesine ekle:
   ```js
   photos: [
     { src: "foto1.jpg", caption: "İlk buluşmamız" },
     { src: "foto2.jpg", caption: "Kordon'da yürürken" }
   ],
   ```
4. Liste boşsa ya da dosyalar bulunamazsa fotoğraf bölümü kendiliğinden gizlenir.

WebP istersen: [squoosh.app](https://squoosh.app) sitesinde fotoğrafı sürükle, sağda WebP seç, genişliği 1600 yap, indir, `images/` klasörüne koy ve adını `content.js`'ye `.webp` uzantısıyla yaz.

`photos-original` klasörü `.gitignore` içinde, yani GitHub'a yüklenmez.

## 3. Video eklemek

`videos/` klasörüne `.mp4` (H.264) koy, `content.js` içinde `video: "tavsan.mp4"` yaz. Telefonla çektiysen 50 MB'ın altında tut (GitHub tek dosya için 100 MB sınırı koyuyor). Gerekirse [HandBrake](https://handbrake.fr) ile "Fast 1080p30" ayarıyla küçült.

## 4. Bilgisayarda test etmek

En kolayı: `index.html` dosyasına çift tıkla. Chrome ya da Edge'de açılır. Fontlar için internet gerekir.

GitHub Pages'e en yakın test için klasörde PowerShell aç (Node.js yüklü olmalı):
```powershell
npx --yes http-server -p 8000 -c-1
```
Sonra tarayıcıda `http://localhost:8000` adresini aç. Durdurmak için `Ctrl + C`.

Kontrol listesi:
- `F12` → üstteki telefon/tablet simgesi → "Dimensions" kısmına 1920×1080, sonra 1366×768 yazıp bak.
- Tab ile gezin, Enter ile zarfı aç, büyüttüğün fotoğrafı Esc ile kapat.
- Kuponları sıfırlamak için: `F12` → Application → Local Storage → `tavsan-kuponlari-v2` sil (ya da Console'a `localStorage.clear()` yaz).

## 5. GitHub Pages'e yüklemek (adım adım)

1. [github.com](https://github.com) hesabına gir (yoksa ücretsiz aç).
2. Sağ üstte **+ → New repository**.
3. **Repository name**: tahmin edilmesi zor bir şey yaz, örneğin `tavsan-k7m2q9xz` (kendi rastgele harflerini uydur).
4. **Public** seç. Ücretsiz hesapta Pages için şart. Uyarı: Public repo, kodun ve fotoğrafların repo adresini bilen herkes tarafından görülebileceği anlamına gelir. Arama motorlarına kapalı (`noindex`) ve adı tahmin edilemez ama gerçek bir şifre koruması yok. Çok özel bir fotoğraf koyma.
5. **Create repository**.
6. Açılan sayfada **uploading an existing file** bağlantısına tıkla. Proje klasöründeki her şeyi sürükle-bırak: `index.html`, `style.css`, `script.js`, `content.js`, `.nojekyll`, `images` ve `videos` klasörleri. `photos-original` klasörünü yükleme.
   - `.nojekyll` gizli dosya olduğu için görünmüyorsa: Dosya Gezgini → Görünüm → "Gizli öğeler" işaretle.
7. Aşağıda **Commit changes**.
8. Repoda **Settings → Pages**. "Build and deployment" altında Source: **Deploy from a branch**, Branch: **main** / **(root)** → **Save**.
9. 1–2 dakika bekle, sayfayı yenile. Üstte adres çıkar:
   `https://KULLANICI-ADIN.github.io/tavsan-k7m2q9xz/`

Sonradan değişiklik yapmak için repoda dosyaya tıkla → kalem simgesi → düzenle → **Commit changes**. Yeni fotoğraf için **Add file → Upload files**. Değişiklik 1–2 dakikada siteye yansır. Tarayıcıda eski hâli görürsen `Ctrl + F5`.

Git biliyorsan aynısı komut satırından:
```powershell
git init
git add .
git commit -m "Sürpriz"
git branch -M main
git remote add origin https://github.com/KULLANICI-ADIN/tavsan-k7m2q9xz.git
git push -u origin main
```

## 6. Linki paylaşmak

- Önce linki kendin, gizli sekmede (`Ctrl + Shift + N`) bir kez aç ve her şeyin geldiğini gör.
- WhatsApp'tan gönder. Bilgisayarda açacağı için "Bilgisayarından aç, sesini de aç 🐰" gibi küçük bir not ekleyebilirsin.
- Önizleme kartı çıkmayabilir. Bu normal, site bilerek sade tutuldu.

## 7. Ortak not panosunu kurmak (Firebase, ücretsiz)

En alttaki panoya ikiniz de istediğiniz zaman not asabilirsiniz. Notların ikinizde de görünmesi için ortak bir yerde saklanması lazım. Bunun için Google'ın ücretsiz Firebase hizmeti kullanılıyor. Kurulmazsa pano hiç görünmez, sitenin geri kalanı aynen çalışır.

1. [console.firebase.google.com](https://console.firebase.google.com) adresine Google hesabınla gir → **Proje oluştur**. Adı fark etmez (`tavsan-pano` gibi). Google Analytics sorarsa kapat.
2. Proje ana sayfasında **</>** (Web) simgesine tıkla. Uygulamaya bir takma ad ver, "Firebase Hosting" işaretleme → **Uygulamayı kaydet**.
3. Ekranda `const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", ... }` görünecek. İçinden 4 değeri `content.js` içindeki `board.firebase` kısmına kopyala:
   ```js
   firebase: {
     apiKey: "AIza...",
     authDomain: "tavsan-pano.firebaseapp.com",
     projectId: "tavsan-pano",
     appId: "1:1234:web:abcd"
   }
   ```
4. Sol menüde **Derleme → Firestore Database → Veritabanı oluştur**. Konum olarak `eur3 (europe-west)` seç, **production modunda başlat**.
5. Aynı sayfada üstte **Kurallar (Rules)** sekmesine geç, içini silip şunu yapıştır → **Yayınla**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /notlar/{id} {
         allow read: if true;
         allow create: if request.resource.data.keys().hasOnly(['who', 'text', 'createdAt'])
                       && request.resource.data.who in ['me', 'you']
                       && request.resource.data.text is string
                       && request.resource.data.text.size() > 0
                       && request.resource.data.text.size() <= 300
                       && request.resource.data.createdAt == request.time;
         allow update: if false;
         allow delete: if true;
       }
     }
   }
   ```
6. `content.js`'yi kaydet, siteyi yenile. Panoda "Kim yazıyor?" kısmından kendini seç, bir not yaz, **Panoya as**. Diğer bilgisayarda sayfayı yenilemeden birkaç saniyede görünür.

Bilmen gerekenler:
- **Bu gerçek bir şifre koruması değil.** `apiKey` gizli bir anahtar değil, sitenin kodunda herkes görebilir. Site adresini bilen biri teorik olarak panoya not yazabilir ya da silebilir. Adres tahmin edilemez olduğu için pratikte sorun olmaz ama panoya çok özel şeyler yazmayın.
- "Kim yazıyor?" seçimi her bilgisayarda bir kez yapılır, hatırlanır. İsimleri `board.meName` ve `board.youName` ile değiştirebilirsin.
- Notun üstüne gelince sağ üstte × çıkar, onunla silinir.
- Ücretsiz plan günde 50.000 okuma ve 20.000 yazmaya izin veriyor. İki kişi için bitmesi imkânsız.
- Firebase olmadan denemek istersen `board.demo: true` yap: notlar sadece o bilgisayarda saklanır. Göndermeden önce `false`'a geri al.

## 8. Sağ alttaki tavşan: mektup ve gül buketi

`content.js` içindeki `gift` bölümü:

| Alan | Ne işe yarar |
|---|---|
| `letter` | Mektubun yazısı. Paragraf arası için `\n\n`. Boş bırakırsan tavşan hiç görünmez |
| `letterEnd` | Mektubun en sonunda büyük çıkan cümle |
| `id` | Yeni mektup yazınca 1 artır, "1" bildirimi yeniden çıkar |
| `speed` | Harf başına milisaniye. Büyüdükçe yazı yavaşlar |
| `tag`, `wish` | Buketin etiketi ve altındaki yazı (beyaz kalp kendiliğinden gelir) |
| `words` | Tavşanı, gülleri ve buketi ören kelimeler |
| `music`, `musicVolume` | Arka plan şarkısı. `music` adında bir klasör aç, mp3'ü içine koy, adını yaz: `music: "sarki.mp3"` |

Mektup ilk okunuşta atlanamaz. Sonraki açılışlarda yazı hazır gelir.
İlk hâlini yeniden görmek için: `F12` → Application → Local Storage → `tavsan-mesaj-1` sil, sayfayı yenile.

## Yıldızların altında (uzanıp konuşan tavşanlar)

`content.js` içindeki `gece` bölümü. Tavşan bildirimi artık bu sahneyi açar, eski mektup "Geçmiş mesajlar" bölümünde durur.

| Alan | Ne işe yarar |
|---|---|
| `konusma` | Her satıra bir cümle. `E:` erkek, `K:` kız. Araya `(el ele)`, `(yıldız)`, `(kızarır)`, `(gülerler)` yazılabilir. `Son yazı:` patlamadan sonra çıkar |
| `id` | Konuşmayı değiştirince 1 artır, "1" bildirimi yeniden çıkar |
| `title`, `date` | "Geçmiş mesajlar" bölümündeki adı ve tarihi |
| `speed`, `wait` | Harf hızı (milisaniye) ve cümle sonunda bekleme (saniye). Konuşma kendiliğinden akar, dokunarak geçilmez |
| `music`, `musicVolume` | Bu sahnenin şarkısı ve sesi. Boş bırakırsan mektubun şarkısı çalar |

"Geçmiş mesajlar" bölümünün başlığı ve alt yazısı `gecmis` içinde.

## Sesler ve animasyonlar

- Karanlık sahnede ses efektleri susar, sadece şarkı çalar. Orada da efekt istersen `content.js` içindeki `gift` bölümünde `soundEffects: true` yap.
- Efektler için ses dosyası yok. Hepsi (zarf hışırtısı, not düğmesinde kalimba "tiriring"i, tavşan zıplarken "fiyuuv" ve minik zil, kupon yırtılma, kalp yağmurunda zil, daktilo tıkırtısı, panoya not asınca "pıt") tarayıcının kendi ses motoruyla üretiliyor.
- Tarayıcılar sayfa açılır açılmaz ses çalmaya izin vermez. Sesler zarfa tıklayınca başlar.
- Sağ üstteki 🔊 düğmesiyle ses açılıp kapanır, tercih hatırlanır. Site sessiz başlasın istersen `content.js` içinde `sound: false` yap.
- Tavşanlar nefes alıyor, kendi kendine zıplıyor, kafalarından kalp çıkarıyor, dokununca hoplıyor. Boş bir yere tıklayınca minik kalpler açıyor. Bölümlere gelince başlıklar jöle gibi sallanıyor, kuponlar ve fotoğraflar sırayla zıplayarak geliyor.

## Küçük sırlar

- Sol alt köşede kenardan sadece kulakları ve gözleri görünen küçük bir tavşan var. Arada bir başını uzatıp bakıyor. Tıklanınca kalp yağmuru, zil sesi ve gizli mesaj çıkar. Bulamazsa ipucu verebilirsin.
- Tavşanların gözleri fareyi takip ediyor.
- İşletim sisteminde "animasyonları azalt" açıksa site hareketleri kendiliğinden kısar.
