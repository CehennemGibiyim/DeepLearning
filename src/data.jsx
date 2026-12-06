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
  { name: 'DeepSeek R1', task: 'Akıl yürütme · Sohbet', category: 'Metin', badge: 'Dil modeli', color: 'violet', icon: MessageSquareText, size: 'Boyuta göre değişir', provider: 'DeepSeek', license: 'MIT (model ağırlıkları)', licenseUrl: 'https://github.com/deepseek-ai/DeepSeek-R1/blob/main/LICENSE', source: 'https://github.com/deepseek-ai/DeepSeek-R1', sourceLabel: 'github.com/deepseek-ai/DeepSeek-R1', hardware: 'Distile küçük sürümler Ollama ile yerelde çalışabilir; tam 671B modeli sunucu sınıfı donanım ister.', install: 'ollama pull deepseek-r1' },
  { name: 'ResNet-50', task: 'Görüntü sınıflandırma', category: 'Görüntü', badge: 'Görsel', color: 'blue', icon: FileImage, size: '~100 MB (ağırlıklar)', provider: 'TorchVision', license: 'Kod: BSD-3-Clause; ağırlık koşullarını ayrıca kontrol et', licenseUrl: 'https://github.com/pytorch/pytorch/blob/main/LICENSE', source: 'https://pytorch.org/vision/stable/models/resnet.html', sourceLabel: 'pytorch.org/vision · ResNet', hardware: 'CPU ile çalışır; GPU çıkarımı hızlandırır. ImageNet sınıf listesiyle kullanılır.', install: '' },
  { name: 'Qwen2.5-VL 3B', task: 'Görsel anlama · Soru-cevap', category: 'Görüntü', badge: 'Çok modlu', color: 'violet', icon: FileImage, size: '~3,2 GB (Ollama Q4)', provider: 'Ollama · Qwen', license: 'Apache-2.0', licenseUrl: 'https://github.com/QwenLM/Qwen2.5-VL/blob/main/LICENSE', source: 'https://github.com/QwenLM/Qwen2.5-VL', sourceLabel: 'github.com/QwenLM/Qwen2.5-VL', hardware: 'Yerelde bu uygulamanın Görüntü Analizi ve Canlı Medya ekranlarında kullanılır; ~8 GB RAM önerilir.', install: 'ollama pull qwen2.5vl:3b' },
  { name: 'Whisper', task: 'Ses → Metin', category: 'Ses', badge: 'Ses', color: 'mint', icon: AudioLines, size: 'tiny ~75 MB · large ~3 GB', provider: 'OpenAI · açık ağırlıklar', license: 'MIT', licenseUrl: 'https://github.com/openai/whisper/blob/main/LICENSE', source: 'https://github.com/openai/whisper', sourceLabel: 'github.com/openai/whisper', hardware: 'Küçük sürümler CPU ile çalışır; büyük sürümlerde GPU ciddi hız sağlar. Bu uygulamada Ses İşleme ekranından (Whisper CLI ile) kullanılır.', install: '' },
  { name: 'Video akış şablonu', task: 'Canlı medya işlem hattı', category: 'Video', badge: 'Akış', color: 'orange', icon: Film, size: 'Boru hattına bağlı', provider: 'Topluluk eklentisi', license: 'Şablon — lisans, kullanılan bileşenlere göre değişir', licenseUrl: '', source: '', sourceLabel: 'Bu uygulama · Canlı Medya', hardware: 'Canlı önizleme tarayıcıda çalışır; kare analizi yerel görsel model kullanır. GPU önerilir.', install: '' },
  { name: 'YOLO', task: 'Nesne tespiti', category: 'Görüntü', badge: 'Görsel', color: 'blue', icon: FileImage, size: 'Boyuta göre değişir', provider: 'Ultralytics', license: 'AGPL-3.0 (ticari kullanım için kurumsal lisans gerekebilir)', licenseUrl: 'https://github.com/ultralytics/ultralytics/blob/main/LICENSE', source: 'https://github.com/ultralytics/ultralytics', sourceLabel: 'github.com/ultralytics/ultralytics', hardware: 'Gerçek zamanlı tespit için GPU önerilir. Bu katalog kartı bilgilendirme amaçlıdır; görsel sorular için Görüntü Analizi ekranındaki yerel çok modlu modeli kullan. AGPL koşullarını kullanımından önce incele.', install: '' },
  { name: 'Zaman serisi başlangıç modeli', task: 'Tahmin ve anomali', category: 'Veri', badge: 'Tahmin', color: 'mint', icon: Activity, size: 'Veri setine bağlı', provider: 'Örnek şablon', license: 'Şablon — bu uygulamadaki Eğitim modülü (kNN) ile başlar', licenseUrl: '', source: '', sourceLabel: 'Bu uygulama · Eğitimler', hardware: 'Eğitim modülündeki tarayıcı deneyi CPU ile anında çalışır; büyük veride yerel motor gerekir.', install: '' },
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
