import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Clock3, GraduationCap, HardDrive, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { courses } from '../data/courses.js';
import { PageHeading } from './PageHeading.jsx';

const PROGRESS_KEY = 'derinlik-course-progress-v1';

export function TrainingPage() {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('Tümü');
  const [selectedId, setSelectedId] = useState(courses[0]?.id ?? '');
  const [completed, setCompleted] = useState({});
  const levels = useMemo(() => ['Tümü', ...new Set(courses.map((course) => course.level))], []);
  const filtered = useMemo(() => courses.filter((course) => {
    const matchesLevel = level === 'Tümü' || course.level === level;
    const matchesQuery = `${course.title} ${course.category} ${course.description} ${course.goals.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesLevel && matchesQuery;
  }), [query, level]);
  const selected = filtered.find((course) => course.id === selectedId) ?? filtered[0] ?? null;

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(PROGRESS_KEY);
      if (stored) setCompleted(JSON.parse(stored));
    } catch {
      setCompleted({});
    }
  }, []);

  const toggleLesson = (courseId, lessonIndex) => {
    const current = new Set(completed[courseId] ?? []);
    current.has(lessonIndex) ? current.delete(lessonIndex) : current.add(lessonIndex);
    const next = { ...completed, [courseId]: [...current].sort((a, b) => a - b) };
    setCompleted(next);
    try { window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next)); } catch { /* Progress still works for this session. */ }
  };

  const courseProgress = (course) => {
    const done = completed[course.id]?.length ?? 0;
    return Math.round((done / course.lessons.length) * 100);
  };
  const totalLessons = courses.reduce((sum, course) => sum + course.lessons.length, 0);
  const finishedLessons = Object.values(completed).reduce((sum, items) => sum + items.length, 0);

  return <>
    <PageHeading eyebrow="ÜCRETSİZ ÖĞRENME YOLLARI" title="Derin öğrenme eğitimleri" description="Kısa demo sayfaları değil: temelden uygulamaya ilerleyen, görev ve proje içeren kendi kendine öğrenme planları." action={<span className="course-free-pill"><ShieldCheck size={14}/>Ücretsiz · hesap gerektirmez</span>} />
    <div className="course-overview"><div><span className="course-overview-icon violet"><GraduationCap size={18}/></span><b>{courses.length}</b><small>öğrenme yolu</small></div><div><span className="course-overview-icon blue"><BookOpen size={17}/></span><b>{totalLessons}</b><small>ders adımı</small></div><div><span className="course-overview-icon mint"><Check size={17}/></span><b>{finishedLessons}</b><small>tamamlanan adım</small></div><div><span className="course-overview-icon amber"><HardDrive size={17}/></span><b>Yerel</b><small>API anahtarı / kayıt yok</small></div></div>
    <div className="course-disclaimer"><Sparkles size={16}/><span><b>Nasıl çalışıyor?</b> Dersler metin tabanlıdır; her adımda açıklama ve uygulanabilir alıştırma bulunur. İlerleme bu tarayıcıda saklanır. Kaynak bağlantıları isteğe bağlı, ücretsiz açık kaynak proje depolarıdır.</span></div>
    <div className="course-toolbar"><label className="search-box"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Eğitim, konu veya beceri ara…"/></label><div className="course-level-tabs">{levels.map((item) => <button key={item} className={level === item ? 'selected' : ''} onClick={() => setLevel(item)}>{item}</button>)}</div></div>
    {filtered.length ? <div className="course-grid">{filtered.map((course) => { const progress = courseProgress(course); return <button key={course.id} className={`course-card ${selected?.id === course.id ? 'active' : ''}`} onClick={() => setSelectedId(course.id)}><div className="course-card-top"><span className="course-category">{course.category}</span><span className="course-level">{course.level}</span></div><h3>{course.title}</h3><p>{course.description}</p><div className="course-card-meta"><span><Clock3 size={13}/>{course.duration}</span><span><BookOpen size={13}/>{course.lessons.length} ders</span><span>{progress}%</span></div><div className="progress-track"><i style={{ width: `${progress}%` }}/></div></button>; })}</div> : <div className="catalog-empty"><Search size={22}/><b>Bu filtrelerle eğitim bulunamadı.</b><span>Başka bir konu veya seviye dene.</span></div>}
    {selected && <section className="course-detail" key={selected.id}><div className="course-detail-header"><div><div className="course-detail-kicker">{selected.category} · {selected.level} · {selected.duration}</div><h2>{selected.title}</h2><p>{selected.description}</p></div><div className="course-progress-ring"><b>{courseProgress(selected)}%</b><small>ilerleme</small></div></div>
      <div className="course-detail-grid"><div className="course-goals"><h3>Bu yolda ne öğreneceksin?</h3><ul>{selected.goals.map((goal) => <li key={goal}><Check size={14}/>{goal}</li>)}</ul><div className="course-project"><b>Uygulama projesi</b><p>{selected.project}</p></div></div><div className="course-meta-panel"><div><span>Ön koşul</span><b>{selected.prereq}</b></div><div><span>Donanım</span><b>{selected.hardware}</b></div><div className="course-resources"><span>Ücretsiz resmî kaynaklar</span>{selected.resources.map((resource) => <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer">{resource.label}<ArrowRight size={12}/></a>)}</div></div></div>
      <div className="lesson-list-heading"><div><h3>Ders adımları</h3><p>Tamamladığın adımları işaretle; ilerleme bu tarayıcıda saklanır.</p></div><span>{completed[selected.id]?.length ?? 0} / {selected.lessons.length}</span></div>
      <div className="lesson-list">{selected.lessons.map((lesson, index) => { const done = (completed[selected.id] ?? []).includes(index); return <article className={`lesson-row ${done ? 'done' : ''}`} key={lesson.title}><button className="lesson-check" onClick={() => toggleLesson(selected.id, index)} aria-label={done ? 'Tamamlandı olarak işaretini kaldır' : 'Dersi tamamlandı olarak işaretle'}>{done ? <Check size={14}/> : index + 1}</button><div className="lesson-content"><h4>{lesson.title}</h4><p>{lesson.concept}</p><div className="lesson-exercise"><b>Uygula</b><span>{lesson.practice}</span></div></div><button className="lesson-toggle" onClick={() => toggleLesson(selected.id, index)}>{done ? 'Tamamlandı' : 'Tamamla'}</button></article>; })}</div>
    </section>}
  </>;
}
