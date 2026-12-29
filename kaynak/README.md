# Velmora · V0.9.7 · İki Yaka

## Oyuna başla

Velmora_0_9_7.html dosyasını Chrome veya Edge ile aç. Ağ bağlantısı gerekmiyor. Oyuna test eşyası, ek altın veya hazır karakter eklenmedi.

- Batı kapısı Taş Köprü’ye (Sv. 1–2), doğu kapısı Eski Değirmen’e (Sv. 3–4) açılıyor. Kuzey kapısı orman yoluna, güney kapısı Altın Vadi ile bataklık arasındaki yola çıkıyor.
- M ile haritayı aç. Bölgeye, sonra yaratığa tıkla. Ganimet simgelerinin üzerinde gezerek eşyaları incele. Ekipmana tıklayarak takibi aç veya kapat. Elit simgeli yaratıkların farklı ganimetleri var. Bir nokta veya hizmet seç, ardından Yola çık düğmesine bas.
- Yürümek için WASD, yön tuşları veya sol tık kullan. Z hedef seçer. R asa atışıdır. Yönlü büyü seçtikten sonra sol tıkla at, sağ tıkla iptal et. T ile şehre dön. C ile dinlen.
- I çantayı, U karakteri, K Büyü Kitabı’nı açar. Sağ tık eşyayı kuşanır veya çıkarır. Ctrl ile karşılaştırabilirsin. Çanta 28, ekipman 12 yuvadır. Av malzemelerini Potçu’da görebilir ve satabilirsin.
- Niteliklerde ve dallarda + düğmesi bir puan verir. Ctrl basılıyken tıklarsan mevcut puan ve dal sınırı içinde en fazla 10 puan verirsin. Büyü Ustası sağ üst dükkândadır. Stat iadesi ücretsizdir. Beceri iadesinde mevcut ücret kuralı ve onay adımı korunur. Sadece K ile açılan kitapta sıfırlama yoktur.
- Büyülü Örs meydandadır. Parşömenci hemen sağındadır. Çantandaki asa veya zırhı seç, gerekli parşömeni kontrol et, istersen uygun kademede Talih Mührü ekle. Önizle ve Onayla ile işlemi başlat. +1, +2 ve +3 garantilidir. +4 ile yanma riski başlar. Başarısız denemede eşya kaybolur. Kayıt başarısız olursa malzeme ve eşya korunur.
- Home onaylı geniş kamerayı (%215, yükseklik %40), End eski kamerayı (%145, yükseklik %0) açar. Fare tekerleği mesafeyi, Shift ile tekerlek yükseklik hissini değiştirir. Esc → Görüntü ve ses altında arayüz ve kamera ayrı ayarlanabilir.

## Eski kaydı getir

Yeni sürüm tarayıcıda Velmora:slot:097 anahtarına yazar. Eski kayıtları aynı alanda görürse önce kamera sürümünden, sonra V0.9.6 ve V0.9.5’ten kopyalamayı dener. Farklı yerel HTML dosyalarının kayıt alanları tarayıcıya göre ayrı olabilir.

Eski oyunda Esc → Kaydı indir kullan. Yeni oyunda Esc → Kayıt dosyası aç seçeneğiyle JSON dosyasını seçip onayla. Bu işlem yeni sürümdeki mevcut karakteri değiştirir. İstersen önce yeni karakterin kaydını indir. Harita değiştiği için eski konumlar ve süresi dolmamış ganimet kutuları kendi bölgelerinin yeni başlangıç noktalarına yerleşir. Karakter ilerlemesi, eski kayıtların orijinali ve eşyalar korunur. Yeni kaydın biçimi 12’dir.

## Kaynak paketinden derleme

Node.js 22+ ile kaynak dizininde `node build.cjs` çalıştır. Tüm görsel ve sesler HTML içine gömülür. Sadece bu işlem için ek paket gerekmez. Görsel kaynaklar terrain/source, oyuna giren dosyalar art altındadır. İki yeni görselin üretim istemleri terrain/source/istemler.txt içindedir.

Harita veya çizimler değişince sırasıyla `node terrain/pack.cjs`, `node terrain/bake.cjs`, `node build.cjs` çalıştır. Arazi hazırlamak için sharp ve @napi-rs/canvas, tarayıcı testleri için playwright ile Chrome gerekir. Chrome farklı konumdaysa BROWSER_PATH değişkenini kullan. Bağımlılık klasörü arşive dahil değildir.

## Testler

Aşağıdaki komutlar geçici bir oyun ve tarayıcı profilleri kullanır. Kullanıcı kaydına yazmaz.

```sh
node tests/core09.cjs
node tests/core09.cjs roads97.js
node tests/core09.cjs lightning97.js
node tests/core09.cjs deep97.js
node tests/core09.cjs field96.js
node tests/core09.cjs pace09.js
node tests/play97.cjs
node view.cjs
```

Tarayıcı testinde LEGACY ortam değişkenine önceki HTML dosyasının yolu verilirse kayıt aktarımı da sınanır. view.cjs ekranları results klasörüne kaydeder. ALL=1 her bölgeyi, FULL=1 tam çözünürlüğü seçer. Örs ve beceri ekranı örneklerinde otomatik test verisi kullanılır.
