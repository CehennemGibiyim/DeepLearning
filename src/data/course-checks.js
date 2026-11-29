// One free, offline self-check per learning path. Answers are short concept checks, not formal certification.
export const courseChecks = {
  'python-tensors': {
    question: 'RGB görüntü batch’inin yaygın [N, C, H, W] gösteriminde N neyi belirtir?',
    options: ['Batch içindeki örnek sayısını', 'Renk kanal sayısını', 'Görüntü yüksekliğini', 'Veri tipini'], answer: 0,
    explanation: 'N batch içindeki örnek sayısıdır; RGB kanal sayısı C=3 olur.',
  },
  'data-pipeline': {
    question: 'Test kümesini model seçimi boyunca tekrar tekrar incelemek neden risklidir?',
    options: ['Test etiketlerini otomatik siler', 'Test kümesine uyum sağlayıp son başarı ölçümünü iyimserleştirebilir', 'Eğitim batch boyutunu değiştirir', 'Modeli kendiliğinden küçültür'], answer: 1,
    explanation: 'Test kümesi son, tarafsız değerlendirme için saklanır; model/ayar seçimi validation verisiyle yapılır.',
  },
  'perceptron-mlp': {
    question: 'Geri yayılımın temel işi nedir?',
    options: ['Veriyi rastgele etiketlemek', 'Loss gradyanını zincir kuralıyla parametrelere taşımak', 'GPU belleğini boşaltmak', 'Test kümesini eğitime eklemek'], answer: 1,
    explanation: 'Backpropagation zincir kuralını kullanarak loss’un parametrelere göre türevini hesaplar; optimizer bu gradyanla güncelleme yapar.',
  },
  'training-loop': {
    question: 'Dropout katmanı çoğunlukla hangi durumda rastgele birimleri kapatır?',
    options: ['Model eğitim modundayken', 'Her zaman, eval modunda da', 'Yalnızca veri yüklenirken', 'Optimizer oluşturulunca'], answer: 0,
    explanation: 'Eğitim modunda dropout düzenlileştirme uygular; değerlendirme/çıkarımda model.eval() ile kapatılır.',
  },
  'cnn-resnet': {
    question: 'Convolution katmanındaki kernel’in temel işlevi nedir?',
    options: ['Görüntü etiketlerini değiştirmek', 'Yerel uzamsal örüntülerden özellik çıkarmak', 'Train/test ayrımını yapmak', 'Loss değerini normalize etmek'], answer: 1,
    explanation: 'Kernel küçük komşuluklar üzerinde kayarak kenar ve doku gibi yerel özellikleri hesaplar.',
  },
  'transfer-learning': {
    question: 'Az etiketli veriyle transfer learning’e başlarken yaygın ve temkinli ilk adım hangisidir?',
    options: ['Tüm ağırlıkları rastgele başlatmak', 'Ön eğitimli backbone’u dondurup sınıflandırma başlığını eğitmek', 'Test etiketlerini eğitimde kullanmak', 'Learning rate’i sınırsız artırmak'], answer: 1,
    explanation: 'Backbone’u dondurup yeni head’i eğitmek başlangıç baseline’ı sağlar; checkpoint lisansını ve ön işlemeyi ayrıca doğrula.',
  },
  'object-detection': {
    question: 'IoU (Intersection over Union) neyi ölçer?',
    options: ['İki bounding box’ın kesişiminin birleşime oranını', 'Modelin epoch süresini', 'Sınıf sayısını', 'GPU belleği kullanımını'], answer: 0,
    explanation: 'IoU, tahmin kutusu ile gerçek kutunun kesişim alanını birleşim alanına böler.',
  },
  'segmentation-unet': {
    question: 'U-Net’te encoder’dan decoder’a giden skip bağlantıları ne sağlar?',
    options: ['Yüksek çözünürlüklü uzamsal ayrıntıyı decoder’a taşır', 'Etiketleri otomatik üretir', 'Batch normalization’ı siler', 'Görüntüyü metne çevirir'], answer: 0,
    explanation: 'Skip bağlantıları encoder’daki ince konum bilgisini decoder özellikleriyle birleştirerek sınırların kurulmasına yardım eder.',
  },
  'bert-text': {
    question: 'Tokenizer’ın temel görevi nedir?',
    options: ['Metni modelin işleyebileceği token kimliklerine dönüştürmek', 'Model ağırlıklarını lisanslamak', 'GPU’yu seçmek', 'Tahminleri doğrulamak'], answer: 0,
    explanation: 'Tokenizer metni alt parçalara ayırıp token ID’leri üretir; padding ve truncation gibi işlemler de uygulayabilir.',
  },
  'attention-transformer': {
    question: 'Causal attention mask’in next-token eğitimindeki amacı nedir?',
    options: ['Modelin gelecekteki token’ları görmesini engellemek', 'Tüm token’ları aynı embedding’e çevirmek', 'Loss’u sıfırlamak', 'Batch’i sıralamak'], answer: 0,
    explanation: 'Causal maske, konum i’deki tahminin i’den sonraki token’lardan bilgi sızdırmasını önler.',
  },
  'local-llm': {
    question: 'Yerel LLM’i Ollama gibi bir runtime’da kullandığında hangisi doğrudur?',
    options: ['Model indirildikten sonra çıkarım yerelde API anahtarsız yapılabilir; ağırlık lisansı yine kontrol edilir', 'Her checkpoint ticari kullanıma koşulsuz açıktır', 'Model hiçbir disk/RAM kullanmaz', 'Hosted API ücreti her zaman zorunludur'], answer: 0,
    explanation: 'Yerel çıkarım hosted API anahtarı gerektirmez; indirme, donanım ve checkpoint kullanım koşulları modele göre değişir.',
  },
  'lora-peft': {
    question: 'LoRA’nın ana fikri nedir?',
    options: ['Tüm temel ağırlıkları her zaman kopyalamak', 'Ağırlık güncellemesini düşük-rank adapter’larla yaklaşık temsil etmek', 'Tokenizer’ı kaldırmak', 'Veri kümesini kuantize etmek'], answer: 1,
    explanation: 'LoRA çoğu temel ağırlığı dondurup düşük-rank güncelleme matrislerini eğitir; temel model lisansı geçerliliğini korur.',
  },
  'speech-whisper': {
    question: 'Whisper’ı yerel transkripsiyonda kullanmak için ne gerekir?',
    options: ['Uygun ağırlıklar ve bilgisayar kaynakları; hosted API anahtarı şart değildir', 'Her zaman ücretli bulut API’si', 'Yalnızca kamera izni', 'Test kümesinin eğitimde kullanılması'], answer: 0,
    explanation: 'Whisper yerelde çalıştırılabilir; model boyutu kaynak ihtiyacını etkiler. Ses kaydı ve kullanım izinlerini de gözet.',
  },
  'vision-language': {
    question: 'Görsel-dil modeline görüntü hakkında soru sormak için tipik olarak ne gerekir?',
    options: ['Görüntü girdisi ve metin talimatının çok modlu modele verilmesi', 'Yalnızca CSV etiketi', 'Mutlaka ayrı bir hosted API', 'Modelin eğitiminin her istekte sıfırdan yapılması'], answer: 0,
    explanation: 'Çok modlu model görsel temsili ve metin talimatını birlikte işler; yerel çalışma için uyumlu ağırlık ve runtime gerekir.',
  },
  diffusion: {
    question: 'Diffusion tabanlı görüntü üretiminde çıkarım sırasında temel süreç nedir?',
    options: ['Gürültüyü adım adım azaltarak örnek üretmek', 'Etiketleri alfabetik sıralamak', 'Her pikseli doğrudan dosyadan kopyalamak', 'Yalnızca bir sınıflandırma skoru döndürmek'], answer: 0,
    explanation: 'Denoiser ve scheduler gürültüden başlayarak bir dizi adımda örnek oluşturur; checkpoint lisansı ayrıca geçerlidir.',
  },
  forecasting: {
    question: 'Zaman serisi doğrulamasında hangi bölme genellikle bilgi sızıntısını önlemeye yardım eder?',
    options: ['Zaman sırasını koruyup geçmişle eğitmek, daha ileri dönemi doğrulamak', 'Tüm tarihleri rastgele karıştırmak', 'Gelecek hedefleri girişe eklemek', 'Test dönemini eğitimle birleştirmek'], answer: 0,
    explanation: 'İleriye dönük split geçmişten geleceğe akışı korur; rolling/backtesting ile farklı tahmin başlangıçları da ölçülebilir.',
  },
  'gnn-course': {
    question: 'GNN’lerde message passing neyi ifade eder?',
    options: ['Düğümlerin komşularından özellik toplayıp güncellenmesini', 'Dosyaları ağ üzerinden yüklemeyi', 'Gradient’leri tamamen kapatmayı', 'Grafı görüntüye çevirmeyi'], answer: 0,
    explanation: 'Message passing her düğüm temsilini komşularından toplanan bilgiyle günceller.',
  },
  reinforcement: {
    question: 'Pekiştirmeli öğrenmede ajan çevreden tipik olarak ne alır?',
    options: ['Gözlem ve ödül; ardından eylem seçer', 'Yalnızca hazır doğru etiket', 'Tokenizer ve attention mask', 'Model lisans anahtarı'], answer: 0,
    explanation: 'Ajan gözleme göre eylem seçer; ortam sonraki gözlem, ödül ve bitiş durumunu döndürür.',
  },
  'experiment-tracking': {
    question: 'Deney takibinde parametre ve metrikleri kaydetmenin temel faydası nedir?',
    options: ['Deneyleri karşılaştırıp tekrarlanabilirliği artırmak', 'Validation’ı gereksiz kılmak', 'Modelin lisansını değiştirmek', 'GPU belleğini sınırsız yapmak'], answer: 0,
    explanation: 'Parametre, metrik ve artefact kayıtları hangi ayarın hangi sonuca yol açtığını görmeyi ve deneyleri yeniden kurmayı kolaylaştırır.',
  },
  'evaluation-ethics': {
    question: 'Dengesiz sınıflı bir problemde yalnızca accuracy’ye güvenmek neden yanıltıcı olabilir?',
    options: ['Çoğunluk sınıfını tahmin edip azınlık sınıfını kaçıran model yüksek accuracy alabilir', 'Accuracy hiçbir zaman hesaplanamaz', 'Accuracy veri lisansını değiştirir', 'Accuracy train/test ayrımı yapar'], answer: 0,
    explanation: 'Sınıf başına precision/recall, F1 ve karışıklık matrisi gibi ölçüler hataların nerede yoğunlaştığını gösterir.',
  },
  'deployment-optimization': {
    question: 'Kuantizasyonun olası fayda ve bedeli hangisidir?',
    options: ['Daha az bellek kullanımı; hız/kalite etkisini ölçmek gerekir', 'Her modelin doğruluğunu kesin artırması', 'Modeli veri olmadan eğitmesi', 'Tüm donanım gereksinimlerini kaldırması'], answer: 0,
    explanation: 'Daha düşük hassasiyet bellek ve bazen hız avantajı sağlar; kalite ve donanım uyumluluğu gerçek iş yükünde test edilmelidir.',
  },
  'research-reproduction': {
    question: 'Bir araştırma sonucunu yeniden üretirken hangi kayıt en yararlıdır?',
    options: ['Kod sürümü, veri kaynağı/lisansı, ayarlar, seed ve değerlendirme protokolü', 'Yalnızca en iyi skor', 'Eğitim verisinin gizlenmesi', 'Sadece ekran görüntüsü'], answer: 0,
    explanation: 'Sürüm, veri, ayar, rastgele seed ve protokolü kaydetmek farkları teşhis etmeyi ve çalışmayı yeniden kurmayı sağlar.',
  },
};
