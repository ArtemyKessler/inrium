'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Rnd } from 'react-rnd';
import CoverAdjustDialog from '@/components/CoverAdjustDialog';
import BannerCanvas from '@/components/banner/BannerCanvas';
import BannerSlider from '@/components/banner/BannerSlider';
import {
  apiCreateHomeBannerSlide,
  apiDeleteHomeBannerSlide,
  apiDuplicateHomeBannerSlide,
  apiListHomeBannerSlides,
  apiPatchHomeBannerSlide,
  apiPublishHomeBannerSlide,
  apiReorderHomeBannerSlides,
  apiSaveHomeBannerDraft,
  apiUploadImage,
  type HomeBannerSlideAdmin,
} from '@/lib/api';
import {
  BANNER_BREAKPOINT_LABEL,
  BANNER_BREAKPOINTS,
  clampBox,
  cloneDocument,
  createBannerElement,
  deriveMobileLayouts,
  layoutFor,
  newElementId,
  type BannerBox,
  type BannerBreakpoint,
  type BannerDocument,
  type BannerElement,
} from '@/lib/banner-document';
import { formatApiError } from '@/lib/formatApiError';

const GRID = 8;
const SNAP_PX = 8;

function snap(value: number, enabled: boolean) {
  return enabled ? Math.round(value / GRID) * GRID : value;
}

function picker(value: string | undefined, fallback: string) {
  const raw = value || fallback;
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) return `#${[...raw.slice(1)].map((c) => c + c).join('')}`;
  return fallback;
}

export default function BannerBuilder() {
  const [slides, setSlides] = useState<HomeBannerSlideAdmin[]>([]);
  const [slideId, setSlideId] = useState<string | null>(null);
  const [document, setDocument] = useState<BannerDocument | null>(null);
  const [saved, setSaved] = useState('');
  const [history, setHistory] = useState<BannerDocument[]>([]);
  const [future, setFuture] = useState<BannerDocument[]>([]);
  const [breakpoint, setBreakpoint] = useState<BannerBreakpoint>('desktop');
  const [zoom, setZoom] = useState(0.7);
  const [snapGrid, setSnapGrid] = useState(true);
  const [guidesOn, setGuidesOn] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [crop, setCrop] = useState<'background' | 'mobile' | 'element' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [styleClip, setStyleClip] = useState<Partial<BannerElement> | null>(null);
  const [guide, setGuide] = useState<{ x?: number; y?: number }>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<'background' | 'mobile' | 'element'>('background');
  const documentRef = useRef<BannerDocument | null>(null);
  documentRef.current = document;

  const selected = document?.elements.find((element) => element.id === selectedId) ?? null;
  const dirty = Boolean(document && JSON.stringify(document) !== saved);
  const canvas = document?.canvas[breakpoint];
  const currentSlide = slides.find((slide) => slide.id === slideId);

  const applySlide = (slide: HomeBannerSlideAdmin) => {
    setSlideId(slide.id);
    setDocument(cloneDocument(slide.draftDocument));
    setSaved(JSON.stringify(slide.draftDocument));
    setHistory([]);
    setFuture([]);
    setSelectedId(null);
    setEditingId(null);
  };

  const load = useCallback(async (preferred?: string | null) => {
    const list = await apiListHomeBannerSlides();
    setSlides(list);
    const current = list.find((slide) => slide.id === preferred) ?? list[0];
    if (!current) {
      setSlideId(null);
      setDocument(null);
      return;
    }
    applySlide(current);
  }, []);

  useEffect(() => { void load().catch((e) => setError(formatApiError(e))); }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const onLeave = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [dirty]);

  const commit = (next: BannerDocument) => {
    const current = documentRef.current;
    if (!current) return;
    setHistory((items) => [...items.slice(-40), cloneDocument(current)]);
    setFuture([]);
    setDocument(next);
    setStatus('');
  };

  const patchElement = (id: string, patch: Partial<BannerElement>) => {
    const current = documentRef.current;
    if (!current) return;
    commit({ ...current, elements: current.elements.map((element) => element.id === id ? { ...element, ...patch } : element) });
  };

  const undo = () => {
    const previous = history.at(-1);
    if (!previous || !document) return;
    setFuture((items) => [cloneDocument(document), ...items]);
    setHistory((items) => items.slice(0, -1));
    setDocument(previous);
  };
  const redo = () => {
    const next = future[0];
    if (!next || !document) return;
    setHistory((items) => [...items, cloneDocument(document)]);
    setFuture((items) => items.slice(1));
    setDocument(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); }
      if (typing || !document) return;
      if (event.key === 'Escape') { setSelectedId(null); setEditingId(null); }
      if (!selected) return;
      if (event.key === 'Delete' && !selected.locked) {
        commit({ ...document, elements: document.elements.filter((element) => element.id !== selected.id) });
        setSelectedId(null);
      }
      const step = event.shiftKey ? 2 : 0.5;
      const box = layoutFor(selected, breakpoint);
      const move = (dx: number, dy: number) => {
        if (selected.locked) return;
        event.preventDefault();
        patchElement(selected.id, { layouts: { ...selected.layouts, [breakpoint]: clampBox({ ...box, x: box.x + dx, y: box.y + dy }) } });
      };
      if (event.key === 'ArrowLeft') move(-step, 0);
      if (event.key === 'ArrowRight') move(step, 0);
      if (event.key === 'ArrowUp') move(0, -step);
      if (event.key === 'ArrowDown') move(0, step);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const layers = useMemo(() => [...(document?.elements ?? [])].sort((a, b) => b.zIndex - a.zIndex), [document]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(); } catch (e) { setError(formatApiError(e)); } finally { setBusy(false); }
  }

  function confirmLeave() {
    return !dirty || window.confirm('Є незбережені зміни. Продовжити без збереження?');
  }

  async function saveDraft() {
    if (!slideId || !document) return;
    await run(async () => {
      const next = await apiSaveHomeBannerDraft(slideId, document);
      setSaved(JSON.stringify(next.draftDocument));
      setDocument(cloneDocument(next.draftDocument));
      setStatus('Чернетку збережено. На сайті лишається опублікована версія.');
      setSlides(await apiListHomeBannerSlides());
    });
  }

  async function publish() {
    if (!slideId || !document) return;
    await run(async () => {
      if (dirty) {
        const next = await apiSaveHomeBannerDraft(slideId, document);
        setSaved(JSON.stringify(next.draftDocument));
      }
      await apiPublishHomeBannerSlide(slideId);
      setStatus('Опубліковано на головній.');
      setSlides(await apiListHomeBannerSlides());
    });
  }

  async function onUpload(file: File) {
    const uploaded = await apiUploadImage(file);
    const current = documentRef.current;
    if (!current) return;
    if (uploadTarget.current === 'background') {
      commit({ ...current, background: { ...current.background, imageUrl: uploaded.url, overlayOpacity: current.background.overlayOpacity || 45 } });
    } else if (uploadTarget.current === 'mobile') {
      commit({ ...current, background: { ...current.background, mobileImageUrl: uploaded.url } });
    } else if (selectedId) {
      patchElement(selectedId, { imageUrl: uploaded.url });
    }
  }

  function placeBox(box: BannerBox, x: number, y: number): BannerBox {
    if (!canvas || !document) return box;
    let nextX = snap(x, snapGrid);
    let nextY = snap(y, snapGrid);
    const width = (box.w / 100) * canvas.width;
    const height = (box.h / 100) * canvas.height;
    const marksX = [0, canvas.width / 2 - width / 2, canvas.width - width];
    const marksY = [0, canvas.height / 2 - height / 2, canvas.height - height];
    for (const element of document.elements) {
      if (element.id === selectedId || element.hidden) continue;
      const other = layoutFor(element, breakpoint);
      marksX.push((other.x / 100) * canvas.width, ((other.x + other.w) / 100) * canvas.width - width);
      marksY.push((other.y / 100) * canvas.height, ((other.y + other.h) / 100) * canvas.height - height);
    }
    const hitX = marksX.find((mark) => Math.abs(mark - nextX) <= SNAP_PX);
    const hitY = marksY.find((mark) => Math.abs(mark - nextY) <= SNAP_PX);
    if (guidesOn && hitX != null) nextX = hitX;
    if (guidesOn && hitY != null) nextY = hitY;
    setGuide({ x: guidesOn && hitX != null ? hitX : undefined, y: guidesOn && hitY != null ? hitY : undefined });
    return clampBox({
      x: (nextX / canvas.width) * 100,
      y: (nextY / canvas.height) * 100,
      w: box.w,
      h: box.h,
    });
  }

  function alignSelected(kind: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') {
    if (!selected) return;
    const box = layoutFor(selected, breakpoint);
    const next = { ...box };
    if (kind === 'left') next.x = 0;
    if (kind === 'center') next.x = (100 - box.w) / 2;
    if (kind === 'right') next.x = 100 - box.w;
    if (kind === 'top') next.y = 0;
    if (kind === 'middle') next.y = (100 - box.h) / 2;
    if (kind === 'bottom') next.y = 100 - box.h;
    patchElement(selected.id, { layouts: { ...selected.layouts, [breakpoint]: clampBox(next) } });
  }

  if (!document || !canvas) {
    return (
      <div>
        {error && <p role="alert">{error}</p>}
        <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void run(async () => { const created = await apiCreateHomeBannerSlide(); await load(created.id); })}>Створити банер</button>
      </div>
    );
  }

  const cropSrc = crop === 'element' ? selected?.imageUrl : crop === 'mobile' ? document.background.mobileImageUrl : document.background.imageUrl;
  const cropFocus = crop === 'element' && selected
    ? { x: selected.focusX ?? 0.5, y: selected.focusY ?? 0.5, scale: selected.focusScale ?? 1 }
    : crop === 'mobile'
      ? { x: document.background.mobileFocusX, y: document.background.mobileFocusY, scale: document.background.mobileFocusScale }
      : { x: document.background.focusX, y: document.background.focusY, scale: document.background.focusScale };

  return (
    <div className="banner-builder">
      <aside className="banner-builder__panel">
        <div className="banner-builder__row">
          <strong>Слайди</strong>
          <button type="button" disabled={busy} onClick={() => confirmLeave() && void run(async () => { const created = await apiCreateHomeBannerSlide(); await load(created.id); })}>Створити</button>
        </div>
        {slides.map((slide) => (
          <button key={slide.id} type="button" className={slide.id === slideId ? 'is-active' : undefined} onClick={() => { if (slide.id === slideId || !confirmLeave()) return; applySlide(slide); }}>
            {slide.draftDocument.elements.find((element) => element.type === 'text')?.text || 'Банер'} {slide.publishedDocument ? '· опубліковано' : '· чернетка'} {slide.visible ? '' : '· сховано'}
          </button>
        ))}
        <div className="banner-builder__row">
          <button type="button" disabled={busy || !slideId} onClick={() => slideId && void run(async () => { const copy = await apiDuplicateHomeBannerSlide(slideId); await load(copy.id); })}>Дублювати</button>
          <button type="button" disabled={busy || !slideId} onClick={() => slideId && window.confirm('Видалити цей банер?') && void run(async () => { await apiDeleteHomeBannerSlide(slideId); await load(null); })}>Видалити</button>
        </div>
        <div className="banner-builder__row">
          <button type="button" disabled={busy || !slideId} onClick={() => slideId && void run(async () => { await apiPatchHomeBannerSlide(slideId, { visible: !currentSlide?.visible }); const list = await apiListHomeBannerSlides(); setSlides(list); })}>{currentSlide?.visible ? 'Сховати слайд' : 'Показати слайд'}</button>
          <button type="button" disabled={busy || slides.length < 2} onClick={() => void run(async () => { const ids = slides.map((slide) => slide.id); const index = ids.indexOf(slideId ?? ''); if (index > 0) { [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]]; setSlides(await apiReorderHomeBannerSlides(ids)); } })}>Вище</button>
          <button type="button" disabled={busy || slides.length < 2} onClick={() => void run(async () => { const ids = slides.map((slide) => slide.id); const index = ids.indexOf(slideId ?? ''); if (index >= 0 && index < ids.length - 1) { [ids[index + 1], ids[index]] = [ids[index], ids[index + 1]]; setSlides(await apiReorderHomeBannerSlides(ids)); } })}>Нижче</button>
        </div>
        <strong>Елементи</strong>
        <div className="banner-builder__row">
          {(['text', 'image', 'button', 'shape'] as const).map((type) => (
            <button key={type} type="button" onClick={() => { const element = createBannerElement(type, document.elements.length); commit({ ...document, elements: [...document.elements, element] }); setSelectedId(element.id); }}>
              {type === 'text' ? 'Текст' : type === 'image' ? 'Зображення' : type === 'button' ? 'Кнопка' : 'Фігура'}
            </button>
          ))}
        </div>
        <strong>Шари</strong>
        {layers.map((element) => (
          <div key={element.id} className="banner-builder__layer">
            <button type="button" className={element.id === selectedId ? 'is-active' : undefined} onClick={() => setSelectedId(element.id)}>{element.name}</button>
            <button type="button" onClick={() => patchElement(element.id, { hidden: !element.hidden })}>{element.hidden ? 'Показати' : 'Сховати'}</button>
            <button type="button" onClick={() => patchElement(element.id, { locked: !element.locked })}>{element.locked ? 'Розблок.' : 'Замок'}</button>
            <button type="button" onClick={() => patchElement(element.id, { zIndex: Math.min(100, element.zIndex + 1) })}>Вище</button>
            <button type="button" onClick={() => patchElement(element.id, { zIndex: Math.max(0, element.zIndex - 1) })}>Нижче</button>
            <button type="button" onClick={() => { const copy = { ...element, id: newElementId(), name: `${element.name} копія`, layouts: structuredClone(element.layouts) }; commit({ ...document, elements: [...document.elements, copy] }); setSelectedId(copy.id); }}>Копія</button>
            <button type="button" onClick={() => { commit({ ...document, elements: document.elements.filter((item) => item.id !== element.id) }); if (selectedId === element.id) setSelectedId(null); }}>Видалити</button>
          </div>
        ))}
      </aside>

      <section className="banner-builder__stage">
        <div className="banner-builder__row">
          {BANNER_BREAKPOINTS.map((item) => (
            <button key={item} type="button" aria-pressed={breakpoint === item} onClick={() => setBreakpoint(item)}>{BANNER_BREAKPOINT_LABEL[item]}</button>
          ))}
          <label>Масштаб <input type="range" min={0.3} max={1} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
          <label><input type="checkbox" checked={snapGrid} onChange={(e) => setSnapGrid(e.target.checked)} /> Сітка</label>
          <label><input type="checkbox" checked={guidesOn} onChange={(e) => setGuidesOn(e.target.checked)} /> Напрямні</label>
          <button type="button" onClick={() => setPreview((value) => !value)}>{preview ? 'Редагувати' : 'Перегляд'}</button>
          <button type="button" onClick={undo} disabled={!history.length}>Undo</button>
          <button type="button" onClick={redo} disabled={!future.length}>Redo</button>
          <button type="button" onClick={() => commit(deriveMobileLayouts(document))}>Скласти mobile</button>
        </div>
        <div className="banner-builder__row">
          {(['left', 'center', 'right', 'top', 'middle', 'bottom'] as const).map((kind) => (
            <button key={kind} type="button" disabled={!selected || selected.locked} onClick={() => alignSelected(kind)}>
              {kind === 'left' ? 'Ліворуч' : kind === 'center' ? 'Центр X' : kind === 'right' ? 'Праворуч' : kind === 'top' ? 'Вгору' : kind === 'middle' ? 'Центр Y' : 'Вниз'}
            </button>
          ))}
        </div>
        <div className="banner-builder__viewport">
          {preview ? (
            <BannerSlider slides={[{ id: slideId ?? 'preview', document }]} />
          ) : (
            <div style={{ width: canvas.width * zoom, height: canvas.height * zoom }}>
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left', width: canvas.width, height: canvas.height, position: 'relative' }}>
                <BannerCanvas document={{ ...document, elements: [] }} breakpoint={breakpoint} preview />
                {guide.x != null && <div className="banner-builder__guide banner-builder__guide--v" style={{ left: guide.x }} />}
                {guide.y != null && <div className="banner-builder__guide banner-builder__guide--h" style={{ top: guide.y }} />}
                {document.elements.filter((element) => !element.hidden).map((element) => {
                  const box = layoutFor(element, breakpoint);
                  return (
                    <Rnd
                      key={element.id}
                      scale={zoom}
                      bounds="parent"
                      disableDragging={element.locked || editingId === element.id}
                      enableResizing={!element.locked && editingId !== element.id}
                      position={{ x: (box.x / 100) * canvas.width, y: (box.y / 100) * canvas.height }}
                      size={{ width: (box.w / 100) * canvas.width, height: (box.h / 100) * canvas.height }}
                      onDrag={(_e, data) => { placeBox(box, data.x, data.y); }}
                      onDragStop={(_e, data) => {
                        const next = placeBox(box, data.x, data.y);
                        setGuide({});
                        patchElement(element.id, { layouts: { ...element.layouts, [breakpoint]: next } });
                      }}
                      onResizeStop={(_e, _dir, ref, _delta, position) => {
                        setGuide({});
                        patchElement(element.id, { layouts: { ...element.layouts, [breakpoint]: clampBox({
                          x: (position.x / canvas.width) * 100,
                          y: (position.y / canvas.height) * 100,
                          w: (ref.offsetWidth / canvas.width) * 100,
                          h: (ref.offsetHeight / canvas.height) * 100,
                        }) } });
                      }}
                      onMouseDown={() => setSelectedId(element.id)}
                      onDoubleClick={() => { if (element.type === 'text' || element.type === 'button') setEditingId(element.id); }}
                      style={{ zIndex: element.zIndex, outline: selectedId === element.id ? '2px solid #ffda55' : '1px dashed rgba(255,255,255,0.25)' }}
                    >
                      {editingId === element.id ? (
                        <textarea
                          autoFocus
                          value={element.text ?? ''}
                          onChange={(e) => setDocument({ ...document, elements: document.elements.map((item) => item.id === element.id ? { ...item, text: e.target.value } : item) })}
                          onBlur={(event) => { patchElement(element.id, { text: event.target.value }); setEditingId(null); }}
                          style={{ width: '100%', height: '100%', resize: 'none', background: 'transparent', color: element.color, fontSize: element.fontSize, border: 0 }}
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', pointerEvents: 'none' }}>
                          <BannerCanvas document={{ ...document, background: { ...document.background, imageUrl: null, mobileImageUrl: null, color: 'transparent' }, elements: [{ ...element, layouts: { ...element.layouts, [breakpoint]: { x: 0, y: 0, w: 100, h: 100 } } }] }} breakpoint={breakpoint} preview fill />
                        </div>
                      )}
                    </Rnd>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <aside className="banner-builder__panel">
        <strong>Властивості</strong>
        <label>Полотно {canvas.width}×{canvas.height}</label>
        <label>Колір тла
          <input type="color" value={picker(document.background.color, '#0a0a0a')} onChange={(e) => commit({ ...document, background: { ...document.background, color: e.target.value } })} />
        </label>
        <label>Затемнення, %<input type="number" min={0} max={90} value={document.background.overlayOpacity} onChange={(e) => commit({ ...document, background: { ...document.background, overlayOpacity: Number(e.target.value) } })} /></label>
        <label>Колір затемнення
          <input type="color" value={picker(document.background.overlayColor, '#0a0a0a')} onChange={(e) => commit({ ...document, background: { ...document.background, overlayColor: e.target.value } })} />
        </label>
        <label>Градієнт від
          <input type="color" value={picker(document.background.gradientFrom ?? '', '#0a0a0a')} onChange={(e) => commit({ ...document, background: { ...document.background, gradientFrom: e.target.value } })} />
        </label>
        <label>Градієнт до
          <input type="color" value={picker(document.background.gradientTo ?? '', '#ffda55')} onChange={(e) => commit({ ...document, background: { ...document.background, gradientTo: e.target.value } })} />
        </label>
        <button type="button" onClick={() => commit({ ...document, background: { ...document.background, gradientFrom: null, gradientTo: null } })}>Прибрати градієнт</button>
        <button type="button" onClick={() => { uploadTarget.current = 'background'; fileRef.current?.click(); }}>Зображення тла</button>
        <button type="button" onClick={() => { uploadTarget.current = 'mobile'; fileRef.current?.click(); }}>Мобільне тло</button>
        {document.background.imageUrl && <button type="button" onClick={() => setCrop('background')}>Кадр тла</button>}
        {document.background.mobileImageUrl && <button type="button" onClick={() => setCrop('mobile')}>Кадр мобільного тла</button>}
        {document.background.imageUrl && <button type="button" onClick={() => commit({ ...document, background: { ...document.background, imageUrl: null } })}>Прибрати тло</button>}
        {!selected && <p>Виберіть елемент на полотні або в шарах.</p>}
        {selected && (
          <>
            <label>Назва<input value={selected.name} onChange={(e) => patchElement(selected.id, { name: e.target.value })} /></label>
            {(selected.type === 'text' || selected.type === 'button') && <label>Текст<textarea value={selected.text ?? ''} onChange={(e) => patchElement(selected.id, { text: e.target.value })} /></label>}
            {(selected.type === 'text' || selected.type === 'button') && (
              <label>Шрифт
                <select value={selected.fontFamily ?? 'Inter'} onChange={(e) => patchElement(selected.id, { fontFamily: e.target.value })}>
                  <option value="Inter">Inter</option>
                  <option value="inherit">Як на сайті</option>
                </select>
              </label>
            )}
            {(selected.type === 'text' || selected.type === 'button') && <label>Розмір<input type="number" min={10} max={96} value={selected.fontSize ?? 16} onChange={(e) => patchElement(selected.id, { fontSize: Number(e.target.value) })} /></label>}
            {(selected.type === 'text' || selected.type === 'button') && (
              <label>Колір
                <input type="color" value={picker(selected.color, '#f9f9f9')} onChange={(e) => patchElement(selected.id, { color: e.target.value })} />
              </label>
            )}
            {(selected.type === 'text' || selected.type === 'button') && <label>Товщина<input type="number" min={400} max={800} step={100} value={selected.fontWeight ?? 700} onChange={(e) => patchElement(selected.id, { fontWeight: Number(e.target.value) })} /></label>}
            {(selected.type === 'text' || selected.type === 'button') && (
              <label>Вирівнювання
                <select value={selected.align ?? 'left'} onChange={(e) => patchElement(selected.id, { align: e.target.value as BannerElement['align'] })}>
                  <option value="left">Ліворуч</option><option value="center">Центр</option><option value="right">Праворуч</option>
                </select>
              </label>
            )}
            {selected.type === 'text' && <label>Інтервал<input type="number" step={0.1} min={1} max={2} value={selected.lineHeight ?? 1.2} onChange={(e) => patchElement(selected.id, { lineHeight: Number(e.target.value) })} /></label>}
            {selected.type === 'button' && <label>Посилання<input value={selected.href ?? ''} onChange={(e) => patchElement(selected.id, { href: e.target.value })} /></label>}
            {selected.type === 'button' && (
              <label>Стиль
                <select value={selected.buttonStyle ?? 'primary'} onChange={(e) => patchElement(selected.id, { buttonStyle: e.target.value as BannerElement['buttonStyle'] })}>
                  <option value="primary">Основна</option>
                  <option value="secondary">Другорядна</option>
                  <option value="outline">Контур</option>
                </select>
              </label>
            )}
            {selected.type === 'button' && (
              <label>Тло кнопки
                <input type="color" value={picker(selected.background, '#ffda55')} onChange={(e) => patchElement(selected.id, { background: e.target.value })} />
              </label>
            )}
            {selected.type === 'button' && (
              <label><input type="checkbox" checked={Boolean(selected.newTab)} onChange={(e) => patchElement(selected.id, { newTab: e.target.checked })} /> Відкривати в новій вкладці</label>
            )}
            {selected.type === 'image' && <button type="button" onClick={() => { uploadTarget.current = 'element'; fileRef.current?.click(); }}>Завантажити зображення</button>}
            {selected.type === 'image' && selected.imageUrl && <button type="button" onClick={() => setCrop('element')}>Кадр зображення</button>}
            {(selected.type === 'image' || selected.type === 'shape' || selected.type === 'button') && <label>Радіус<input type="number" min={0} max={80} value={selected.radius ?? 0} onChange={(e) => patchElement(selected.id, { radius: Number(e.target.value) })} /></label>}
            {(selected.type === 'image' || selected.type === 'shape') && <label>Прозорість<input type="number" step={0.05} min={0} max={1} value={selected.opacity ?? 1} onChange={(e) => patchElement(selected.id, { opacity: Number(e.target.value) })} /></label>}
            {selected.type === 'shape' && (
              <label>Колір фігури
                <input type="color" value={picker(selected.background, '#ffda55')} onChange={(e) => patchElement(selected.id, { background: e.target.value })} />
              </label>
            )}
            {selected.type === 'shape' && (
              <label>Форма
                <select value={selected.shape ?? 'rect'} onChange={(e) => patchElement(selected.id, { shape: e.target.value as BannerElement['shape'] })}>
                  <option value="rect">Прямокутник</option><option value="ellipse">Еліпс</option>
                </select>
              </label>
            )}
            {selected.type === 'shape' && (
              <label>Колір рамки
                <input type="color" value={picker(selected.borderColor, '#ffda55')} onChange={(e) => patchElement(selected.id, { borderColor: e.target.value })} />
              </label>
            )}
            {selected.type === 'shape' && <label>Товщина рамки<input type="number" min={0} max={12} value={selected.borderWidth ?? 0} onChange={(e) => patchElement(selected.id, { borderWidth: Number(e.target.value) })} /></label>}
            <label>Шар<input type="number" min={0} max={100} value={selected.zIndex} onChange={(e) => patchElement(selected.id, { zIndex: Number(e.target.value) })} /></label>
            {(['x', 'y', 'w', 'h'] as const).map((key) => (
              <label key={key}>{key}<input type="number" value={Math.round(layoutFor(selected, breakpoint)[key] * 10) / 10} onChange={(e) => patchElement(selected.id, { layouts: { ...selected.layouts, [breakpoint]: clampBox({ ...layoutFor(selected, breakpoint), [key]: Number(e.target.value) }) } })} /></label>
            ))}
            <div className="banner-builder__row">
              <button type="button" onClick={() => setStyleClip({
                color: selected.color, fontFamily: selected.fontFamily, fontSize: selected.fontSize, fontWeight: selected.fontWeight,
                align: selected.align, lineHeight: selected.lineHeight, background: selected.background, radius: selected.radius,
                opacity: selected.opacity, borderColor: selected.borderColor, borderWidth: selected.borderWidth, buttonStyle: selected.buttonStyle,
              })}>Копіювати стиль</button>
              <button type="button" disabled={!styleClip} onClick={() => styleClip && patchElement(selected.id, styleClip)}>Вставити стиль</button>
            </div>
          </>
        )}
        {dirty && <p role="status">Є незбережені зміни</p>}
        {status && <p role="status">{status}</p>}
        {error && <p role="alert">{error}</p>}
        <div className="banner-builder__row">
          <button type="button" className="btn btn--primary" disabled={busy || !dirty} onClick={() => void saveDraft()}>Зберегти чернетку</button>
          <button type="button" className="btn btn--primary" disabled={busy} onClick={() => void publish()}>Опублікувати</button>
          <button type="button" disabled={!dirty} onClick={() => { setDocument(JSON.parse(saved) as BannerDocument); setHistory([]); setFuture([]); }}>Скасувати</button>
        </div>
      </aside>

      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) void run(() => onUpload(file)); e.target.value = ''; }} />
      {crop && cropSrc && (
        <CoverAdjustDialog
          src={cropSrc}
          initial={cropFocus}
          aspectRatio={canvas.width / canvas.height}
          onApply={(focus) => {
            if (crop === 'element' && selected) patchElement(selected.id, { focusX: focus.x, focusY: focus.y, focusScale: focus.scale });
            else if (crop === 'mobile') commit({ ...document, background: { ...document.background, mobileFocusX: focus.x, mobileFocusY: focus.y, mobileFocusScale: focus.scale } });
            else commit({ ...document, background: { ...document.background, focusX: focus.x, focusY: focus.y, focusScale: focus.scale } });
            setCrop(null);
          }}
          onCancel={() => setCrop(null)}
        />
      )}
    </div>
  );
}
