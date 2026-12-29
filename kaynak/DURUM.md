# Velmora · V0.9.7 · İki Yaka

## Kapsam

Onaylanan V0.9.6 kamera sürümü temel alındı. Kraliyet Meydanı, batı ve doğu kapıları, kuzey ve güney bağlantıları, üç köprü, on av alanı, M haritası ve mini harita yeni koordinatları kullanıyor. Av bölgelerinde özgün çizimler, zemine işlenmiş ayrıntılar ve bölgesel hareket efektleri var. Çizim sistemi 2B izometrik. Görsel referanslar sanat yönünü belirledi.

Karakter, çanta, Büyü Kitabı ve Büyülü Örs pencereleri yeniden düzenlendi. Türkçe karakterli Lora yazı ailesi kullanıldı. Büyü Ustası stat ve beceri iadesini yönetiyor. Çırak, Ustalık ve Kutlu Parşömenleri ile Talih Mührü, eski eşya kimlikleri ve ücretleri korunarak yenilendi. Yükseltme ve ganimet yüzdeleri arayüzden kaldırıldı. Yükseltme sonucu 2,46 saniyenin sonunda hesaplanıp kayda işleniyor. Sonuç gelmeden sekme kapatılırsa deneme tamamlanmaz.

## İşlev testleri

- Çevrimdışı Chrome, ayrı tarayıcı profilleri ve örnek kayıtlarla test edildi. V0.9.6 ve kamera denemesinden alınan JSON aktarıldı. V0.9.5 biçimi örnek kayıtla mantık testinden geçti. Eski kayıt anahtarına yazılmadı.
- 11 bölge, 237 yaratık, 32 tür, 8 elit, 275 rota, 25 otomatik yürüyüş ve 8.505 koordinat dönüşümü kontrol edildi.
- 1280×720 ve 1920×1080’de harita, çanta, karakter, Büyü Kitabı ve 22 bölge seçimi sınandı. 1280×720’de 32 normal veya boss listesi ile 8 ayrı elit ganimet listesi tek sayfada doğrulandı. En kalabalık liste 39 simge.
- 90 temel ekipman, 12 yuva, 280.000 ganimet çekilişi, 6 iksir, sağ tık, dolu çanta, depo, satıcı, stat iadesi, beceri iadesi ve seviye ilerlemesi sınandı.
- Örste +1–10, destek malzemesi, bekleme sırasında çift tıklama, eksik malzeme, başarısız kayıt, yanma ve yeniden açma sınandı. Görsel örneklerdeki eşya ve paralar yalnızca izole test karakterine verildi.
- 38 beceri ve benzersiz simge, aktif atışlar, pasifler, iptal ve tepki kuralları kontrol edildi. Zincir ilk vuruştan sonra pasif normal, elit ve boss yaratıkları atladı. 4 hedef ve 5 saniye sınırı korundu. Şimşek Adımı 420 menzil, 18 MP ve 7 sn bekleme ile saldıranlara vuruyor. Nişan iptalinde harcama yok. Şok Halkası normalde 1,2 sn, elitte 0,744 sn, bossta 0,264 sn uygulandı. Tekrarlı kontrol direnci korundu.

## Kara Surlar av denemeleri

35. seviye, +3 Çiy Asası ve +3 Bilge zırhıyla oyun simülasyonunda dokuz ayrı yaklaşık 15 dakikalık av yapıldı. Yürüyüş ve alışveriş süresi dahildir. Grup, başlangıçta seçilen hedef sayısıdır. Alan büyüleri başka hedeflere de vurabilir. Net tutar, toplanan para ile av malzemelerinin satış değerinden iksir yenileme masrafı düşülerek saate çevrildi. Ekipman ve yükseltme malzemelerinin satış geliri hariçtir.

| Dal | Grup | Kesim | Ölüm | İksir gideri (M) | Net tahmin (M/saat) |
|---|---:|---:|---:|---:|---:|
| Flame | 1 | 89 | 0 | 1,14 | 14,70 |
| Flame | 3 | 69 | 1 | 1,92 | 7,40 |
| Flame | 5 | 95 | 2 | 1,84 | 9,33 |
| Glacier | 1 | 95 | 0 | 1,98 | 12,67 |
| Glacier | 3 | 92 | 1 | 2,08 | 9,93 |
| Glacier | 5 | 105 | 0 | 1,48 | 14,43 |
| Lightning | 1 | 90 | 1 | 2,32 | 9,14 |
| Lightning | 3 | 59 | 0 | 1,34 | 8,43 |
| Lightning | 5 | 90 | 0 | 1,54 | 11,91 |

Lightning tekli avda en yüksek iksir masrafını çıkardı. Beşli denemede ölmedi. Otomatik avın kararları ve tek rastgele dizi sonuçları etkiler. Otomatik saldırı listesi Şimşek Adımı’nı kaçış amaçlı kullanmıyor. Bu nedenle kaçış becerisinin etkisi ayrıca kontrollü savaşta sınandı. Coin ve ganimet oranları değiştirilmedi.

Ayrıca 4.464 kontrollü savaş yürütüldü. Düşen asalarla örnek ilerlemede 35. seviyeye ulaşma süreleri Flame için 125, Glacier için 122, Lightning için 118 dakika oldu. Gerçek oyuncu süreleri değişebilir. Ham kayıtlar kaynak paketinin results klasöründedir.
