# Velmora V0.9.7

Çalışan sürüm Velmora_0_9_7.html dosyasıdır. Düzenlemeler modüllerde yapılır ve node build.cjs ile tek dosya oluşturulur. README.md derleme ve oynanış bilgilerini, DURUM.md güncel test dökümünü içerir. plan klasörü V0.9.5 ve V0.9.6 döneminden tasarım arşividir. Kullanıcının daha yeni kararlarını ve mevcut sürümü esas al.

- world.js içindeki PIN, paths, sites ve crossings değerleri yürüyüşe, M haritasına ve mini haritaya ortaktır. Değişince node terrain/bake.cjs ve node build.cjs çalıştır. Yeni çizimlerin kırpma verileri terrain/pack.cjs ile üretilir. art/overview.webp hem M hem mini harita için ortaktır.
- Kamera varsayılanı %215 görüş ve %40 yükseklik. 2B sprite oranları korunur. İleri ve ters dönüşümleri birlikte test et.
- model.js kayıt sürümü 12, anahtar Velmora:slot:097. Daha eski sürümlerden yalnızca kopya alınır. Kayıt göçü, eski eşya ve beceri kimlikleri, F1–F8 ve kalıcı depo desteğini koru.
- smith.js örs, destek mührü ve stat iadesini, windows.js beceri iadesini yönetir. Yükseltme yalnız işlem sonunda kaydedilir. 2,46 saniye boyunca ikinci deneme ve pencere değişimi engellenir.
- economy.js ganimet ve av defteri için ortaktır. Şanslar kullanıcı arayüzünde gizlidir. Arayüzde en son yüklenen stil crown.css dosyasıdır.
- Testleri README.md içindeki sırayla çalıştır. Test profilleri, örnek karakterler ve test malzemeleri oyun dosyasına eklenmez.
- ground.js nesneleri zemine oturtur: siluet gölgesi, temas gölgesi, tabandaki ot/kar geçişi ve bölge rengine uyum. Güneş yönü SUN, gölge koyuluğu castShadows içindedir. settlePixels ve castShape terrain/bake.cjs ile ortaktır, /*RUNTIME*/ satırından önce kalmalıdır. valley dosyalarına bulanık gövde gölgesi ekleme.
- terrain/placement.cjs doğal yerleşimi üretir: land ağaç türlerini, scenes bölgeye özgü küçük kompozisyonları belirler. Bir bölgeye ait olmayan parçayı o listeye ekleme. terrain/bridge.cjs köprüyü çizer. Kar ve kül görünümü ground.js içindeki climatePixels ile verilir. Değişince node terrain/bake.cjs, ardından node build.cjs çalıştır.
- Şehrin planı world.js içindeki CITY nesnesidir: sur çizgisi (walls), kemerli kapılar (arches), sokaklar (lanes). Evler sites listesindedir, son sayı çatı rengidir. terrain/walls.cjs bu çizgiden art/walls.webp ile 60 ve üstü numaralı sur parçalarını üretir. Şehir ağaçları placement.cjs içinde yalnız avlulara dikilir. Değişince node terrain/bake.cjs, ardından node build.cjs çalıştır.
- Bataklık suları world.js içindeki POOLS, iskeleler BOARDS listesindedir. Suyun derin ortası yürünmez, iskele yürünür. Su terrain/bake.cjs içindeki bog ile, sazlık ve iskele terrain/edges.cjs ile çizilir. İskeleyi yolun eğrisi dışında bir yere koyma.

## Kara arayüz kalıbı
- Bütün pencere ve oyun ekranı görünümü `kara.css` dosyasındadır. Eski stil dosyaları `build.cjs` içinde `@layer eski` altına alınır; yerleşim değerlerini hâlâ onlar verir, görünümü daima `kara.css` belirler.
- Dokular `terrain/kara.py` ile üretilir (`art/kara/*.webp`) ve `--k-<ad>` değişkeni olur. Bordo/Bakır/Gece/Kül yalnız btn, btnh, row, tab, smoke dokularını değiştirir.
- Pencere: `kwin(başlık, gövde, css)`. Altın rengi yalnız para içindir (`coins()`). Yeni pencere düz dolgu, yuvarlak köşe veya altın çerçeve kullanmaz.
- Stat artıları taslaktır; `statApply` ile işlenir, `statUndo` veya pencereyi kapatmak iptal eder.
- Boyutların %100 değeri `sizeUnit` içindedir; eski kayıtlar `resizeUnits` ile çevrilir (`opts.unit`).

## V0.9.7 sonrası güncelleme (kayıt sürümü 13)
- Kayıt anahtarı `Velmora:slot:098`. İlk açılışta `097` okunur, ona yazılmaz. Aktarım `model.js` içinde `mergeState`: av kesesi → 10 bölgesel malzeme, 8 sayfa → 22 yuva, en yüksek dal → ana dal. Çantaya sığmayan malzeme `reserve` içinde Depocu'da bekler.
- `G.bar` 22 yuvadır: 0–7 ana, 8–12 Alt, 13–17 Ctrl, 18–21 F1–F4 (`hotSlot`, `hotName`).
- `catalog` 52 etkin parça, `retired` yalnız eski kayıtlar içindir ve düşmez. `isPaper(id)` Paper Mage setini ayırt eder.
- `G.main` ana daldır. İlk dal puanıyla belirlenir, Skill Sıfırla ile boşalır. Pasifler `eligible` içinde buna bağlıdır.
- Örs: `panData.piece/scroll/trina` oyuncunun koyduklarıdır. `rehearsal` önizlemedir; kayda, `forging` ve `forgeLight` değerlerine dokunmaz.
- `terrain/matter.cjs` malzeme simgelerini üretir (`art/matter.webp`).
- Hız: işlemcide hazırlanan resimler `toTexture` ile verilir, yarı saydam katmanlar `cellMap` ile yalnız dolu hücrelerde çizilir, yeni objeler `propTile` ile kare başına 5 ms sınırla hazırlanır, `keepPace` gerekirse dünya çözünürlüğünü düşürür.
- Kontrol listesi testi: `node tests/core09.cjs patch98.js`.

## Bölgesel ganimet ve zırh çizimleri
- Her ekipman parçasının tek bölgesi vardır: `catalog` satırındaki yaratık (5. alan) bölgeyi belirler. `regionGrade`: 1–4 Low, 5–7 Middle, 8–10 High. Oranlar `fieldRates` ve `eliteRates`, yükseltme malzemeleri `extras` içindedir.
- `art/armor.webp` 6×5 karodur ve `terrain/armor.py` ile üretilir (bpy gerekir). Katalogda çizim numarası 200 ve üstü bu dosyayı gösterir. Sütunlar: Keten, İpek, Gölge, Çırak, Bilge, Başbüyücü.

## Yuvalar, örs ve pencere düzeni
- Yığının yuvası `at` alanıdır. `G.bag` ve `G.bank` sıkışık dizidir; yuvalı hâli yalnız `seat(liste, kapasite)` verir. Taşıma ve takas `moveStack` ile yapılır. Izgaralar `data-list` ve `data-cell` taşır.
- Örs: `panData.piece`, `scroll`+`scrollAt`, `trina`+`trinaAt`. Sonuç veya önizleme belirince `panData` yalnız `attempt/result/win/trial` tutar.
- `regionLoot(z)` haritadaki tek listedir, ganimet oranlarını etkilemez.
- `layout.js`: pencere yeri ve boyutu `Velmora:windows` anahtarında, oyun kaydından ayrıdır. Yeni pencere türü `openWindows` içinde ad almalıdır.

## Birlikte oynama (ortak/)
- Tek kişilik oyun değişmez. `node build-ortak.cjs <klasör>` onun üstüne `ortak/on.js` (kayıt yükleme, ilk sırada) ve `ortak/son.js` (init'ten hemen önce) ekler; `oyun.gz`, `oyun.boyut`, `giris.html` üretir.
- `ortak/sunucu.js` hesaplı genel sunucudur (127.0.0.1:4177). `program/` Electron uygulamalarıdır: `oyuncu.js` (herkese verilen Velmora), `sunucu-ana.js` (yalnız sunucu sahibinde). Aralarını `kopru.js` bağlar: hyperdht ile doğrudan bağlantı, yedeği Radmin VPN adresinde TCP 4178.
- Sunucunun gizli anahtarı (`sunucu.gizli`) HİÇBİR ZAMAN depoya konmaz. Sunucu sahibinin bilgisayarında Belgeler/Velmora Sunucu içinde durur. `program/sunucu.acik` onun açık karşılığıdır; değişirse eski oyuncu programları bağlanamaz.

## Yayınlama (otomatik güncelleme)
- Kaynağı değiştir, dene, sonra `node yayinla.cjs ../yayin "kısa not"` çalıştır ve `yayin/` ile `kaynak/` klasörlerini `main` dalına gönder. Sunucu programı 10 dakikada bir `yayin/surum.json` dosyasına bakar, oyuncular girişte sunucunun sürümüne geçer. Zip dağıtılmaz.
- Sürüm; özetiyle adlandırılmış gzip parçalarından oluşur, yalnız değişen parça iner. `program/basla.js` sürümü seçer, iki kez açılmayan sürümü atlar.
- `program/*.js` ve ekranlar da böyle güncellenir. Yalnız `basla.js`, Electron veya `node_modules` değişirse `TABAN` (basla.js) ve yayinla.cjs üçüncü değeri artırılır, yeni programlar `program/paket.sh` ile paketlenip dağıtılır.
- Kayıt biçimi değişirse göç kodu eski kaydı korumalı; geri dönülen sürüm yeni kaydı okuyamayabilir.
- `son.js` var olan işlevleri sarar (drawWorld, castShadows, drawUnit, effect, skill, save…). Bu işlevlerin adı veya imzası değişirse burası da güncellenmeli.
- `avlar.js` (son.js'ten sonra): yaratıklar, EXP, ganimet ortaktır. Her yaratığı tek oyuncu yönetir; sahip listesi sunucudadır (al, birak, ver → s). Yaratık yöneticisine saldırır. Diğerlerinin vuruşu `h` ile yöneticiye gider, can `m`, saldırı hazırlığı `w`, ölüm `d` ile yayılır. Menü açan, ölen veya sekmesi gizli oyuncu yönetimi bırakır.
- Ödül: yaratığa vuranlar (canının en az %2’si veya son vuruş). Kutular kişiye özeldir, EXP payı iki kişide 0,75. Ağır saldırı alanı her ekranda kendi oyuncusunu vurur.

## Büyük güncelleme: dal, parti, ganimet, sohbet (kayıt sürümü 14)
- Dal puanı yoktur. `G.main` tek daldır (5. seviyede seçilir), büyüler `spells[i].lvl` ile açılır (`eligible`). `chooseBranch` ilk seçimde ücretsiz, sonra `fee()` alır ve barı boşaltır. Yeni büyü bara kendiliğinden konmaz.
- `G.bar` 23 yuvadır; 22 numaralı yuva Space'tir ve yalnız `mobile` listesindeki hareket büyülerini alır (`fitsSlot`, `dash`).
- Ölüm: 10. seviyeden sonra `deathLoss` (%2). Yalnız gerçek ölümde çalışır, yeniden girişte tekrarlanmaz.
- Yığın alanları: `o.kilit` (Alt+tık), `o.yeni` (parlama). Kuşanılanların kilidi `G.wlock`. `isPrized(id)`: zarla dağıtılan ve ışık saçan eşyalar.
- Sağ tık: `poke` (hedefi değiştirmeyen asa atışı). Bar kilidi `G.opts.barLock` (tanımsızsa kilitli).
- Pencereler yalnız başlığından (`.ribbon`, `h2`) taşınır.
- `ortak/parti.js`: parti, zar, sohbet, arkadaş, Dost Çağır (büyü 40) arayüzü. Kararların hepsi `ortak/sunucu.js` içindedir: `shareOut` (EXP ve ganimet payı), `giveTurn` (sıra), `startDice`/`throwDice` (zar), `offer`/`answer` (çanta doluysa sıradaki).
- Konuşma kuralı sürümü `pr: 2`. İstemci ve sunucu uyuşmazsa oyun kaydı korunur ve oyuncuya yeniden girmesi söylenir. Mesaj biçimi değişirse iki tarafta da artır.
- Kararlar: parti 4 kişi; EXP 1/0,75/0,60/0,50; 5 seviyeden fazla fark varsa düşük olan EXP almaz; boss %5 hasar veren herkese ayrı ganimet ve ek kişi başına %60 can. Sırada: takas (önce eşya denetimi sunucuya), sonra ayrı haritada PvP.

## Yürüyüş kareleri ve deneme düellosu
- `terrain/gait.py` 32 yaratığın tek pozundan 12 karelik yürüyüş üretir → `art/walk0..3.webp` (her sayfada 8 yaratık). Eklem yerleri `RIG` içindedir. Çizim değişirse `python3 terrain/gait.py <önizleme klasörü>` yeniden çalıştırılır (opencv, Pillow). `PAD` ile bestiary.js `walkPad` aynı olmalıdır.
- `walkFrame` kareleri birer birer hazırlar ve önbellekler; hazır değilse en yakın kare çizilir. Adım, `m.step` (gidilen yol) ile ilerler; `cadence` tür başına sıklıktır. Uçanlar, hayaletler ve yılanlar dururken de oynar. Vuruşta pack2/3 pozu, ölümde sabit poz kullanılır. `m.shade` gölge maskesidir.
- `foes()` vurulabilecekler listesidir; büyüler, Z ve tıklama `monsters` yerine bunu kullanır. `duelFall()` ölümden hemen önce sorulur.
- `ortak/duello.js` + `ortak/sunucu.js` (duelMessage, duelRelay, endDuel, watchDuels). Rakip, `rival` adlı sahte yaratıktır; vuran ham hasarı `dvur` ile yollar, savunan kendi zırhıyla hesaplar ve `dsay` ile bildirir. `DUELHIT` 0,4. Şehir dışında, 760 birimlik alan, 3 dakika; ölüm, EXP ve eşya kaybı yok.
- `tests/duello.cjs`: üç oyunculu deneme (yollar bu bilgisayara göredir).

## Görsel yenileme (büyü, vuruş, ölüm, yol, gece)
- `terrain/fx.py` büyü dokularını üretir → `art/fxfire.webp`, `art/fxcold.webp`. Kare yerleri `sorcery.js` içindekiyle aynı olmalıdır. Temel parçalar: `flameTongue`, `blast`, `mist`, `wave`, `flash`, `crystal`, `shardAt`, `boulder`, `lightningPath`, `glyph`; hepsi kendi karışım kipini kurar.
- `fxPass`: 1 patlamanın yaratık arkasında kalan yarısı, 2 önde kalan yarısı. `detonate` içinde taban noktası y ≤ 0 olan parça arkada çizilir.
- `standOut` (ground.js) yaratığa kenar ışığı ve koyu çizgi verir; karda (bölge 8) yaratık koyulaştırılır.
- Ölüm: `endOf` → buz, kır, yan, şimşek veya düşme. `m.lastEl` son vuruşun türüdür. Ceset 2,1 sn kalır. Vuruş izi `slashMark`.
- Sakin ve canı tam yaratığın can barı gizlidir. Sayılar `floating` içinde boş sıraya çıkar.
- Gece: `gloomLayer` karanlığı, `pierce` ışıkları deler. `companyLights` diğer oyuncuların ışığıdır (son.js). Bulut gölgesi yalnız hızlı makinede çizilir.
- Yol kenarı `terrain/bake.cjs` içindeki `roadGap` ve `cellAt` ile dağılır. Yürüme alanı değişmez.
- Sırada (kullanıcı erteledi): kamerayı yaklaştırma, kuşanılan asa ve zırhın büyücüde görünmesi, ekonomi (35. seviye süresi, düşüş, parçalama, +8 ve üstü).

## Yaratık slotları
- Oyundaki yaratıklar `camps.js` içindedir (`terrain/camps.cjs` üretir, sayılar elle de değiştirilebilir). Bölge başına 3 tek kişilik slot (4 yaratık), 1 parti slotu (5) ve 3. bölgeden sonra 1 elit. Her slotta tek tür ve tek seviye vardır; yolların, köprülerin ve şehir kapılarının çevresi boştur. Toplam 180.
- `camps` slot listesidir (`assignHabitats` doldurur). Haritada seçili bölgenin slotları seviyeleriyle görünür, tıklanınca oraya yol çizilir.
- Doğma: tek kişilik 13 + 0,54 × seviye sn, parti 20 sn, elit ve son boss 480 sn, Kül Yele 180 sn.
- Yaratık sırası (anahtar) herkeste aynı olmalıdır: slotlar değişince `pr` (son.js ve sunucu.js) artırılır. Şu an 3.
- `world.js` içindeki spawnGroups yalnız zemin çizimi içindir; değiştirilirse ağaç ve taşların yeri kayar.

## Deneme alanı
- `ortak/deneme.js` yalnız `window.VELMORA_DENEME` varken çalışır.  Haritadaki gerçek yaratıklar yerindedir; kuklalar (`m.record` taşıyanlar) onların ardına eklenir, "Ölmesin" yalnız kuklalar içindir. Sunucu programındaki "Deneme alanı" düğmesi oyunu geçici bir dosyaya yazıp ayrı pencerede açar (sunucu-ana.js, `deneme`). Sunucuya bağlanmaz, kayıt tutmaz.
- Kullanıcı büyüleri "kalsın / kalksın" diye işaretleyip listeyi kopyalayabilir. Büyü sadeleştirme (17 → 11 aktif büyü) önerildi, kullanıcı denedikten sonra karar verecek; ondan önce büyü çıkarma.

## Batık Mezarlık (11. bölge), zindan kapısı ve anahtar
- Yerler `world.js` içindeki `CRYPT`'tedir (ada, su, kapı önü, patikalar, iskeleler). `zoneAt` önce mezarlığa bakar, eski bölge hesabı `baseZone`'dur. `bake.cjs` mezarlığı bilmez; zemin ve eşyaları `terrain/crypt.cjs` ekler.
- `bake.cjs` yeniden çalıştırılırsa çıktıları `terrain/source/valley7-taban.webp`, `overview-taban.webp`, `scene-taban.json` olarak kopyala, sonra `node terrain/crypt.cjs` çalıştır.
- Bekçiler `areas.js` içindeki `GUARDS` listesidir ve `spawn` sonuna eklenir (eski anahtarlar kaymaz). Çizimleri hazır karelerdir, rengi `ground.js` `SKINS` verir (`artIndex.skin` 13–15).
- `warden` koşar, `stomp` ile sersemletir (`stunned`, 1,1 sn; ardından 3,5 sn bağışıklık). `fury` canı %35 altında `raging`. İkisi üç vuruşta bir kanatır. `wyrm` zehirler, ateş atar; 2–3 kişiliktir, 240 sn'de doğar.
- Anahtar `cryptKey` gerçek bir çanta eşyasıdır (yığılır, depoya konur; satılmaz, silinmez). `rewardKill` içinde `keyRoll` her hak sahibinde ayrı çalışır (`G.keyLuck`: %3, en geç 80. bekçide kesin) ve anahtar kişinin kendi kutusundan çıkar; partide de kutu düşer. Anahtarlı kutu 180 sn durur. Kullanıcı kutudan toplama hissini istiyor. Takas eklenirse anahtar dışarıda kalmalı.
- Kapı `gate` (`areas.js`), penceresi `gateWindow` (`windows.js`). Zindanın içi henüz yok; kullanıcı onayı beklenir (1–4 kişi, 3 oda, ara boss, son boss önerildi).
- Mezarlık ganimeti Kara Surlar ile ortaktır (`lootZone`). `pr: 4`.

## Flame yenilemesi (Sürüm 12) ve Alev Mızrağı efekti
- Sürüm 13: Lav Kırığı (10) da kalktı, Flame 6 etkin büyüdür. Kombolar `combos` (magic.js) içinde yazılıdır ve büyü açıklamasında ayrı satırda görünür; kural değişirse yazı da değişmeli. Alev Duvarı'nın içinden geçen Alev Mızrağı ×1,4 (`wallOnPath`, arkadaşın duvarı da sayılır). Duvar ve nefes 4 moba kadar tam vurur (`crowdShare`).
- Flame 7 etkin büyüdür: Alev Mızrağı 8 (ilk mobda durur), Tutuşturma 28, Ejder Nefesi 30, Alev Duvarı 29, Lav Kırığı 10, Alev Sütunu 11, Göktaşı 13. 9, 12, 31 numaraları boştur (`spells[i]` null). Kuralları ve çizimi `flame.js` içindedir (`flameCast`, `breathStep`, `flameUnits`, `flameGround`, `flameLights`).
- Kullanıcı kararları: Lav Kırığı mobları savurmaz ve yerde ateş bırakmaz; Tutuşturulmuş moba yalnız Alev Sütunu ekstra verir (sütun büyür, ×1,35); Göktaşı değişmez; nefes imlece bakar; temel atışlar Flame'de 10. seviyenin gücünde kalır (`fadeOf`). Mana Kalkanı Flame'de vuranı yakar.
- Yerden yükselen alevler `sorted` listesine `kind: 'alev'` olarak girer, derinliği doğrudur. Süren alanlar `alan`, uzaktaki oyuncunun nefesi `nefes` efekt türüdür (son.js `kinds`).
- `prepSound`, `spearArt`, `spearUnits`: ChatGPT paketi (`art/alev_mizragi_*.webp`, `sfx/alev_mizragi_*.ogg`). Çarpma `SPEARHIT` ile %25 küçültülür. Uzak oyuncularda yanık izi ve darbe tepkisi çarpma olayından türetilir, ek ağ verisi yoktur.
- Kaldırılan veya seviyesi değişen büyü `migrate` içinde bardan düşer.
- `/tmp` yerine kalıcı ölçüm: `tests/pace09.js`. Flame öbür dallarla %5 içinde tutuldu. Sırada Glacier ve Lightning'in aynı biçimde sadeleştirilmesi (konuşulacak); Kar Fırtınası ve Fırtına Bulutu hâlâ yanıp söner.
- Büyücünün büyüye özel hareketleri yoktur; ChatGPT hazırlarsa kare düzeni 240×240, 8 yön, ayak (120,184).
