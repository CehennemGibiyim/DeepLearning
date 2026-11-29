import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Clock3, GraduationCap, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { courses } from '../data/courses.js';
import { courseChecks } from '../data/course-checks.js';
import { DatasetInspector } from './DatasetInspector.jsx';
import { PageHeading } from './PageHeading.jsx';

const PROGRESS_KEY = 'derinlik-course-progress-v1';
const CHECK_KEY = 'derinlik-course-checks-v1';

export function TrainingPage() {
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('Tümü');
  const [selectedId, setSelectedId] = useState(courses[0]?.id ?? '');
  const [completed, setCompleted] = useState({});
  const [checkState, setCheckState] = useState({});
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
      const checks = window.localStorage.getItem(CHECK_KEY);
      if (checks) setCheckState(JSON.parse(checks));
    } catch {
      setCompleted({});
      setCheckState({});
    }
  }, []);

  const saveCheck = (courseId, value) => {
    const next = { ...checkState, [courseId]: value };
    setCheckState(next);
    try { window.localStorage.setItem(CHECK_KEY, JSON.stringify(next)); } catch { /* Check still works for this session. */ }
  };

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
  const passedChecks = Object.values(checkState).filter((item) => item?.passed).length;
  const activeCheck = selected ? courseChecks[selected.id] : null;
  const activeCheckState = selected ? (checkState[selected.id] ?? {}) : {};

  return <>
    <PageHeading eyebrow="ÜCRETSİZ ÖĞRENME YOLLARI" title="Derin öğrenme eğitimleri" description="Kısa demo sayfaları değil: temelden uygulamaya ilerleyen, görev ve proje içeren kendi kendine öğrenme planları." action={<span className="course-free-pill"><ShieldCheck size={14}/>Ücretsiz · hesap gerektirmez</span>} />
    <div className="course-overview"><div><span className="course-overview-icon violet"><GraduationCap size={18}/></span><b>{courses.length}</b><small>öğrenme yolu</small></div><div><span className="course-overview-icon blue"><BookOpen size={17}/></span><b>{totalLessons}</b><small>ders adımı</small></div><div><span className="course-overview-icon mint"><Check size={17}/></span><b>{finishedLessons}</b><small>tamamlanan adım</small></div><div><span className="course-overview-icon amber"><Check size={17}/></span><b>{passedChecks}/{courses.length}</b><small>öz kontrol geçildi</small></div></div>
    <div className="course-disclaimer"><Sparkles size={16}/><span><b>Nasıl çalışıyor?</b> Her adımda konu anlatımı ve uygulanabilir alıştırma; her öğrenme yolunun sonunda kısa, ücretsiz öz kontrol vardır. İlerleme bu tarayıcıda saklanır; bu kontroller sertifika veya resmî sınav değildir. Kaynak bağlantıları isteğe bağlıdır.</span></div>
    <DatasetInspector />
    <div className="course-toolbar"><label className="search-box"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Eğitim, konu veya beceri ara…"/></label><div className="course-level-tabs">{levels.map((item) => <button key={item} className={level === item ? 'selected' : ''} onClick={() => setLevel(item)}>{item}</button>)}</div></div>
    {filtered.length ? <div className="course-grid">{filtered.map((course) => { const progress = courseProgress(course); return <button key={course.id} className={`course-card ${selected?.id === course.id ? 'active' : ''}`} onClick={() => setSelectedId(course.id)}><div className="course-card-top"><span className="course-category">{course.category}</span><span className="course-level">{course.level}</span></div><h3>{course.title}</h3><p>{course.description}</p><div className="course-card-meta"><span><Clock3 size={13}/>{course.duration}</span><span><BookOpen size={13}/>{course.lessons.length} ders</span><span>{progress}%</span></div><div className="progress-track"><i style={{ width: `${progress}%` }}/></div></button>; })}</div> : <div className="catalog-empty"><Search size={22}/><b>Bu filtrelerle eğitim bulunamadı.</b><span>Başka bir konu veya seviye dene.</span></div>}
    {selected && <section className="course-detail" key={selected.id}><div className="course-detail-header"><div><div className="course-detail-kicker">{selected.category} · {selected.level} · {selected.duration}</div><h2>{selected.title}</h2><p>{selected.description}</p></div><div className="course-progress-ring"><b>{courseProgress(selected)}%</b><small>ilerleme</small></div></div>
      <div className="course-detail-grid"><div className="course-goals"><h3>Bu yolda ne öğreneceksin?</h3><ul>{selected.goals.map((goal) => <li key={goal}><Check size={14}/>{goal}</li>)}</ul><div className="course-project"><b>Uygulama projesi</b><p>{selected.project}</p></div></div><div className="course-meta-panel"><div><span>Ön koşul</span><b>{selected.prereq}</b></div><div><span>Donanım</span><b>{selected.hardware}</b></div><div className="course-resources"><span>Ücretsiz resmî kaynaklar</span>{selected.resources.map((resource) => <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer">{resource.label}<ArrowRight size={12}/></a>)}</div></div></div>
      <div className="lesson-list-heading"><div><h3>Ders adımları</h3><p>Tamamladığın adımları işaretle; ilerleme bu tarayıcıda saklanır.</p></div><span>{completed[selected.id]?.length ?? 0} / {selected.lessons.length}</span></div>
      <div className="lesson-list">{selected.lessons.map((lesson, index) => { const done = (completed[selected.id] ?? []).includes(index); return <article className={`lesson-row ${done ? 'done' : ''}`} key={lesson.title}><button className="lesson-check" onClick={() => toggleLesson(selected.id, index)} aria-label={done ? 'Tamamlandı olarak işaretini kaldır' : 'Dersi tamamlandı olarak işaretle'}>{done ? <Check size={14}/> : index + 1}</button><div className="lesson-content"><h4>{lesson.title}</h4><p>{lesson.concept}</p><div className="lesson-exercise"><b>Uygula</b><span>{lesson.practice}</span></div></div><button className="lesson-toggle" onClick={() => toggleLesson(selected.id, index)}>{done ? 'Tamamlandı' : 'Tamamla'}</button></article>; })}</div>
      {activeCheck && <section className="knowledge-check" aria-labelledby="knowledge-check-title"><div className="knowledge-check-heading"><div><span>KISA ÖZ KONTROL · SINAV/SERTİFİKA DEĞİLDİR</span><h3 id="knowledge-check-title">Anladığını dene</h3></div><span className={activeCheckState.passed ? 'check-status passed' : 'check-status'}>{activeCheckState.passed ? 'Geçildi' : 'İsteğe bağlı'}</span></div><p className="knowledge-check-question">{activeCheck.question}</p><div className="knowledge-check-options" role="group" aria-label="Cevap seçenekleri">{activeCheck.options.map((option, index) => { const isChosen = activeCheckState.answer === index; const isCorrect = index === activeCheck.answer; const resultClass = activeCheckState.passed ? (isCorrect ? 'correct' : '') : isChosen ? 'incorrect' : ''; return <button key={option} className={`knowledge-check-option ${resultClass}`} aria-pressed={isChosen} disabled={activeCheckState.passed} onClick={() => saveCheck(selected.id, { answer: index, passed: activeCheckState.passed || isCorrect })}><span>{String.fromCharCode(65 + index)}</span>{option}</button>; })}</div>{activeCheckState.answer !== undefined && activeCheckState.answer !== null && <div className={`knowledge-check-feedback ${activeCheckState.passed ? 'success' : 'retry'}`} role="status">{activeCheckState.passed ? `Doğru. ${activeCheck.explanation}` : `Bu yanıt doğru değil. Konu anlatımını gözden geçirip başka seçeneği deneyebilirsin.`}</div>}{activeCheckState.passed && <button className="knowledge-check-reset" onClick={() => saveCheck(selected.id, { answer: null, passed: false })}>Kontrolü yeniden dene</button>}</section>}
    </section>}
  </>;
}
