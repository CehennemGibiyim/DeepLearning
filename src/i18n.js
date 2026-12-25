export const STRINGS = {
  tr: {
    workspace: 'Çalışma alanı', personal: 'Kişisel çalışma alanı', localProfile: 'Yerel profil',
    localEngine: 'Yerel motor', ready: 'Servis hazır', offline: 'Bağlı değil', help: 'Yardım ve rehberler',
    user: 'Kullanıcı', localAccount: 'Yerel hesap', viewSetup: 'Kurulumu görüntüle',
    greeting: 'Merhaba, hoş geldin.', greetingSub: 'Bugün hangi fikri denemek istersin?',
    explore: 'Kütüphaneyi keşfet', whatToDo: 'Ne yapmak istiyorsun?', whatToDoSub: 'Bir görev seç, uygun araçlarla başlayalım.',
    allOps: 'Tüm işlemler', yourWorkspace: 'Çalışma alanın',
    heroTag: 'YENİ BAŞLAYANLAR İÇİN', heroTitleA: 'Yapay zekâ ile çalışmaya', heroTitleB: 'küçük bir adımla başla.',
    heroText: 'Görevini seç; sana uygun modeli ve sonraki adımları birlikte bulalım.', createOp: 'İşlem oluştur',
    savedModels: 'Kayıtlı modeller ve tahmin', batchCsv: 'TOPLU TAHMİN CSV (özellik sütunlarıyla)', predict: 'Tahmin yap', predictionHistory: 'TAHMİN GEÇMİŞİ', times: 'kez', noSaved: 'Henüz kayıtlı model yok.',
  },
  en: {
    workspace: 'Workspace', personal: 'Personal workspace', localProfile: 'Local profile',
    localEngine: 'Local engine', ready: 'Service ready', offline: 'Offline', help: 'Help and guides',
    user: 'User', localAccount: 'Local account', viewSetup: 'View setup',
    greeting: 'Hello, welcome.', greetingSub: 'What would you like to try today?',
    explore: 'Explore the library', whatToDo: 'What do you want to do?', whatToDoSub: 'Pick a task and start with the right tools.',
    allOps: 'All operations', yourWorkspace: 'Your workspace',
    heroTag: 'FOR BEGINNERS', heroTitleA: 'Start working with AI', heroTitleB: 'one small step at a time.',
    heroText: 'Choose your task; we will find the right model and next steps together.', createOp: 'Create operation',
    savedModels: 'Saved models & prediction', batchCsv: 'BATCH PREDICTION CSV (with feature columns)', predict: 'Predict', predictionHistory: 'PREDICTION HISTORY', times: 'times', noSaved: 'No saved models yet.',
  },
};
export function getLang() {
  try { return localStorage.getItem('derinlik-lang') === 'en' ? 'en' : 'tr'; } catch { return 'tr'; }
}
export function tr(key, lang) {
  return (STRINGS[lang] ?? STRINGS.tr)[key] ?? STRINGS.tr[key] ?? key;
}

import { useEffect, useState } from 'react';
export function useLang() {
  const [lang, setLang] = useState(getLang);
  useEffect(() => {
    const onLang = () => setLang(getLang());
    window.addEventListener('derinlik-lang', onLang);
    return () => window.removeEventListener('derinlik-lang', onLang);
  }, []);
  return lang;
}
// offline banner strings are added via the STRINGS extension below
export const OFFLINE_STRINGS = {
  tr: {
    offlineTitle: 'Bağlantı yok',
    offlineBody: 'İnternet bağlantısı kesildi; uygulamayı çevrimdışı çalıştırıyor. Motorsa hâlâ yerelde çalışabilir.',
    connEngine: 'Yerel servis',
    connReady: 'Model hazır', connApi: 'API hazır', offlineChip: 'Çevrimdışı',
  },
  en: {
    offlineTitle: 'Offline',
    offlineBody: 'Internet connection was lost; the app is running offline. The engine can still work locally.',
    connEngine: 'Local service',
    connReady: 'Model ready', connApi: 'API ready', offlineChip: 'Offline',
  },
};
export function offlineT(key, lang) {
  return (OFFLINE_STRINGS[lang] ?? OFFLINE_STRINGS.tr)[key] ?? OFFLINE_STRINGS.tr[key] ?? key;
}
