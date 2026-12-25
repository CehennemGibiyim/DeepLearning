import { Activity, AudioLines, BarChart3, Blocks, Database, FileImage, Film, FolderOpen, LayoutDashboard, Library, MessageSquareText, Settings2, Sparkles, Video, WandSparkles } from 'lucide-react';

export const sections = [
  { id: 'home', label: 'Genel Bakış', labelEn: 'Overview', icon: LayoutDashboard, group: 'ÇALIŞMA ALANI' },
  { id: 'library', label: 'Model Kütüphanesi', labelEn: 'Model Library', icon: Library },
  { id: 'quick', label: 'Hızlı İşlem', labelEn: 'Quick Task', icon: WandSparkles },
  { id: 'chat', label: 'Yerel Sohbet', labelEn: 'Local Chat', icon: MessageSquareText },
  { id: 'studio', label: 'AI Stüdyosu', labelEn: 'AI Studio', icon: Blocks },
  { id: 'vision', label: 'Görüntü Analizi', labelEn: 'Image Analysis', icon: FileImage, group: 'ÜRETİM' },
  { id: 'audio', label: 'Ses İşleme', labelEn: 'Audio Processing', icon: AudioLines },
  { id: 'live', label: 'Canlı Medya', labelEn: 'Live Media', icon: Video },
  { id: 'training', label: 'Eğitimler', labelEn: 'Training', icon: BarChart3 },
  { id: 'outputs', label: 'Sonuçlar', labelEn: 'Outputs', icon: FolderOpen },
  { id: 'settings', label: 'Ayarlar', labelEn: 'Settings', icon: Settings2, group: 'SİSTEM' },
];

export const models = [
  { name: 'DeepSeek R1', task: 'Akıl yürütme · Sohbet', taskEn: 'Reasoning · Chat', category: 'Metin', badge: 'Dil modeli', badgeEn: 'Language model', color: 'violet', icon: MessageSquareText, size: 'Boyuta göre değişir', sizeEn: 'Size varies', provider: 'DeepSeek', license: 'MIT (model weights)', licenseEn: 'MIT (model weights)', licenseUrl: 'https://github.com/deepseek-ai/DeepSeek-R1/blob/main/LICENSE', source: 'https://github.com/deepseek-ai/DeepSeek-R1', sourceLabel: 'github.com/deepseek-ai/DeepSeek-R1', hardware: 'Distile küçük sürümler Ollama ile yerelde çalışabilir; tam 671B modeli sunucu sınıfı donanım ister.', hardwareEn: 'Distilled small variants can run locally via Ollama; the full 671B model needs server-class hardware.', install: 'ollama pull deepseek-r1'  },
  { name: 'ResNet-50', task: 'Görüntü sınıflandırma', taskEn: 'Image classification', category: 'Görüntü', badge: 'Görsel', badgeEn: 'Vision', color: 'blue', icon: FileImage, size: '~100 MB (ağırlıklar)', sizeEn: '~100 MB (weights)', provider: 'TorchVision', license: 'Kod: BSD-3-Clause; ağırlık koşullarını ayrıca kontrol et', licenseEn: 'Code: BSD-3-Clause; check the weight conditions separately', licenseUrl: 'https://github.com/pytorch/pytorch/blob/main/LICENSE', source: 'https://pytorch.org/vision/stable/models/resnet.html', sourceLabel: 'pytorch.org/vision · ResNet', hardware: 'CPU ile çalışır; GPU çıkarımı hızlandırır. ImageNet sınıf listesiyle kullanılır.', hardwareEn: 'Runs on CPU; GPU accelerates inference. Used with the ImageNet class list.', install: ''  },
  { name: 'Qwen2.5-VL 3B', task: 'Görsel anlama · Soru-cevap', taskEn: 'Vision understanding · Q&A', category: 'Görüntü', badge: 'Çok modlu', badgeEn: 'Multimodal', color: 'violet', icon: FileImage, size: '~3,2 GB (Ollama Q4)', sizeEn: '~3.2 GB (Ollama Q4)', provider: 'Ollama · Qwen', license: 'Apache-2.0', licenseUrl: 'https://github.com/QwenLM/Qwen2.5-VL/blob/main/LICENSE', source: 'https://github.com/QwenLM/Qwen2.5-VL', sourceLabel: 'github.com/QwenLM/Qwen2.5-VL', hardware: 'Yerelde bu uygulamanın Görüntü Analizi ve Canlı Medya ekranlarında kullanılır; ~8 GB RAM önerilir.', hardwareEn: 'Used in the app’s Vision Analysis and Live Media screens locally; ~8 GB RAM recommended.', install: 'ollama pull qwen2.5vl:3b'  },
  { name: 'Whisper', task: 'Ses → Metin', taskEn: 'Audio → Text', category: 'Ses', badge: 'Ses', badgeEn: 'Audio', color: 'mint', icon: AudioLines, size: 'tiny ~75 MB · large ~3 GB', sizeEn: 'tiny ~75 MB · large ~3 GB', provider: 'OpenAI · açık ağırlıklar', providerEn: 'OpenAI · open weights', license: 'MIT', licenseUrl: 'https://github.com/openai/whisper/blob/main/LICENSE', source: 'https://github.com/openai/whisper', sourceLabel: 'github.com/openai/whisper', hardware: 'Küçük sürümler CPU ile çalışır; büyük sürümlerde GPU ciddi hız sağlar. Bu uygulamada Ses İşleme ekranından (Whisper CLI ile) kullanılır.', hardwareEn: 'Small variants run on CPU; large variants see significant speedup on GPU. Used in the app via the Audio Processing screen (Whisper CLI).', install: ''  },
  { name: 'Video akış şablonu', task: 'Canlı medya işlem hattı', taskEn: 'Live media pipeline', category: 'Video', badge: 'Akış', badgeEn: 'Stream', color: 'orange', icon: Film, size: 'Boru hattına bağlı', sizeEn: 'Pipeline-dependent', provider: 'Topluluk eklentisi', providerEn: 'Community plugin', license: 'Şablon — lisans, kullanılan bileşenlere göre değişir', licenseEn: 'Template — license depends on the components used', licenseUrl: '', source: '', sourceLabel: 'Bu uygulama · Canlı Medya', sourceLabelEn: 'This app · Live Media', hardware: 'Canlı önizleme tarayıcıda çalışır; kare analizi yerel görsel model kullanır. GPU önerilir.', hardwareEn: 'Live preview runs in the browser; frame analysis uses the local vision model. GPU recommended.', install: ''  },
  { name: 'YOLO', task: 'Nesne tespiti', taskEn: 'Object detection', category: 'Görüntü', badge: 'Görsel', badgeEn: 'Vision', color: 'blue', icon: FileImage, size: 'Boyuta göre değişir', sizeEn: 'Size varies', provider: 'Ultralytics', license: 'AGPL-3.0 (ticari kullanım için kurumsal lisans gerekebilir)', licenseEn: 'AGPL-3.0 (a commercial license may be required for commercial use)', licenseUrl: 'https://github.com/ultralytics/ultralytics/blob/main/LICENSE', source: 'https://github.com/ultralytics/ultralytics', sourceLabel: 'github.com/ultralytics/ultralytics', hardware: 'Gerçek zamanlı tespit için GPU önerilir. Bu katalog kartı bilgilendirme amaçlıdır; görsel sorular için Görüntü Analizi ekranındaki yerel çok modlu modeli kullan. AGPL koşullarını kullanımından önce incele.', hardwareEn: 'GPU recommended for real-time detection. This catalog card is informational; for image questions use the local multimodal model in Vision Analysis. Review AGPL terms before use.', install: ''  },
  { name: 'Zaman serisi başlangıç modeli', task: 'Tahmin ve anomali', taskEn: 'Forecast and anomaly', category: 'Veri', badge: 'Tahmin', badgeEn: 'Forecast', color: 'mint', icon: Activity, size: 'Veri setine bağlı', sizeEn: 'Dataset-dependent', provider: 'Örnek şablon', providerEn: 'Example template', license: 'Şablon — bu uygulamadaki Eğitim modülü (kNN) ile başlar', licenseEn: 'Template — starts with the Training module (kNN) in this app', licenseUrl: '', source: '', sourceLabel: 'Bu uygulama · Eğitimler', sourceLabelEn: 'This app · Training', hardware: 'Eğitim modülündeki tarayıcı deneyi CPU ile anında çalışır; büyük veride yerel motor gerekir.', hardwareEn: 'The browser experiment in the Training module runs instantly on CPU; large datasets need the local engine.', install: ''  },
];

export const taskTiles = [
  { title: 'Metinle çalış', detail: 'Sohbet, özetleme, soru-cevap', icon: MessageSquareText, category: 'Metin', tone: 'violet' },
  { title: 'Görüntüyü analiz et', detail: 'Sınıflandırma, nesne tespiti', icon: FileImage, category: 'Görüntü', tone: 'blue' },
  { title: 'Ses işle', detail: 'Yazıya çevir, sınıflandır', icon: AudioLines, category: 'Ses', tone: 'mint' },
  { title: 'Video akışı kur', detail: 'Canlı veya kayıtlı medya', icon: Video, category: 'Video', tone: 'orange' },
  { title: 'Kendi modelini eğit', detail: 'Veri setinden deney oluştur', icon: BarChart3, category: 'Eğitim', tone: 'pink' },
];

export const pluginCatalog = [
  { id: 'dataset', label: 'Veri kaynağı', description: 'CSV veri seti içe aktarma ve istatistik', icon: Database, route: 'training' },
  { id: 'chat-model', label: 'Metin modeli', description: 'Akışlı yerel sohbet (Ollama)', icon: MessageSquareText, route: 'chat' },
  { id: 'vision-model', label: 'Görsel model', description: 'Görüntü analizi (yerel çok modlu model)', icon: FileImage, route: 'vision' },
  { id: 'live-capture', label: 'Canlı kare', description: 'Webcam karesi yakalama ve analiz', icon: Video, route: 'live' },
  { id: 'audio-transcribe', label: 'Ses → Metin', description: 'Whisper ile yerel deşifre', icon: AudioLines, route: 'audio' },
  { id: 'training-run', label: 'Eğitim deneyi', description: 'Tarayıcı kNN veya yerel motor MLP eğitimi', icon: Sparkles, route: 'training' },
  { id: 'evaluation', label: 'Değerlendirme', description: 'Sonuç geçmişi, metrikler ve dışa aktarma', icon: BarChart3, route: 'outputs' },
];
