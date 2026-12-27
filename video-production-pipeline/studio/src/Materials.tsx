import React, { useEffect, useMemo, useState } from 'react';
import { Player } from '@remotion/player';
import { ShotFrame } from './ShotFrame';

/**
 * 素材预览：把 asset-report.json 里的东西直接摆出来看。
 *
 * 为什么不做成表格：素材的验收标准里有一半是「长什么样」——
 * 字读不读得清、压暗后还看不看得见、这张图和那句台词对不对得上。
 * 这些只能看图，不能看行。
 *
 * 两个视角：
 *   按文件——一共 16 个文件，逐个看，顺带看它被哪几镜用
 *   按镜头——27 镜，每镜标出它用什么素材、压暗多少、是哪个档位
 */

type Asset = {
  rel: string;
  exists: boolean;
  kind: 'image' | 'video';
  bytes: number;
  w: number;
  h: number;
  brightness: number | null;
  usedBy: { shot: string; key: string }[];
};

type Shot = {
  id: string;
  component: string;
  start: number;
  end: number;
  dur: number;
  material: 'recording' | 'image' | 'backdrop-only' | 'component-only';
  backdrop: string | null;
  backdropDim: number | null;
  realCount: number;
};

type Data = {
  report: {
    episode: string;
    summary: Record<string, number | string>;
    assets: Asset[];
    shots: Shot[];
    unused?: { rel: string; bytes: number; kind: 'candidate' | 'intermediate' }[];
  };
  manifest: {
    segments: {
      id: string;
      component: string;
      props?: Record<string, unknown>;
      backdrop?: string;
      backdropBlur?: number;
      backdropDim?: number;
      frame?: boolean;
      start: number;
      end: number;
    }[];
  };
};

const TIER: Record<Shot['material'], { label: string; note: string }> = {
  recording: { label: '录屏', note: '真实操作画面' },
  image: { label: '真图', note: '论文图 / 文档' },
  'backdrop-only': { label: '底色', note: '组件 + 真实底图' },
  'component-only': { label: '纯组件', note: '没有真实像素' },
};

const url = (rel: string) => `/media/public/${rel}`;

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

/** 从 props 里挑一句最能说明「这镜在讲什么」的摘要 */
const summaryOf = (props: Record<string, unknown> = {}) => {
  const pick = (k: string) => (typeof props[k] === 'string' ? (props[k] as string) : null);
  const s = pick('title') ?? pick('text') ?? pick('command') ?? pick('caption') ?? pick('question');
  if (s) return s;
  if (Array.isArray(props.rows)) return `${(props.rows as unknown[]).length} 行表`;
  if (Array.isArray(props.steps)) return `${(props.steps as unknown[]).length} 步流程`;
  if (Array.isArray(props.items)) return `${(props.items as unknown[]).length} 张卡`;
  if (typeof props.value === 'number') return `数字 ${props.value}`;
  if (typeof props.src === 'string') return String(props.src).split('/').pop()!;
  return '';
};

export const Materials: React.FC<{ id?: string }> = () => {
  const [id, setId] = useState('');
  const [eps, setEps] = useState<string[]>([]);
  const [d, setD] = useState<Data | null>(null);
  const [view, setView] = useState<'files' | 'shots' | 'unused'>('files');
  const [open, setOpen] = useState<Asset | null>(null);
  const [zoom, setZoom] = useState<Shot | null>(null);

  useEffect(() => {
    fetch('/api/episodes')
      .then((r) => r.json())
      .then((list: { id: string }[]) => {
        const num = (x: string) => Number((x.match(/^(\d+)/) ?? [0, '0'])[1]);
        const ids = list.map((x) => x.id).sort((a, b) => num(a) - num(b) || a.localeCompare(b));
        setEps(ids);
        if (ids.length) setId(ids[ids.length - 1]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) return;
    setD(null);
    fetch(`/api/materials?id=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setD)
      .catch(() => setD(null));
  }, [id]);

  const byShot = useMemo(() => {
    const map = new Map<string, { main: Asset[]; bg: Asset | null }>();
    if (!d) return map;
    for (const s of d.report.shots) {
      const main = d.report.assets.filter((a) =>
        a.usedBy.some((u) => u.shot === s.id && u.key !== 'backdrop'),
      );
      const bg = d.report.assets.find((a) => a.rel === s.backdrop) ?? null;
      map.set(s.id, { main, bg });
    }
    return map;
  }, [d]);

  const segOf = (sid: string) => d?.manifest.segments.find((x) => x.id === sid) ?? null;

  const propsOf = useMemo(() => {
    const m = new Map<string, Record<string, unknown>>();
    d?.manifest.segments.forEach((s) => m.set(s.id, s.props ?? {}));
    return m;
  }, [d]);

  return (
    <div className="mat">
      <div className="rv-head" style={{ marginBottom: 14 }}>
        <select
          value={id}
          onChange={(e) => setId(e.target.value)}
          style={{
            background: '#17171d', color: '#f2f2f5', border: '1px solid rgba(255,255,255,.16)',
            borderRadius: 8, padding: '6px 10px', fontFamily: 'inherit', fontSize: 12, marginBottom: 10,
          }}
        >
          {eps.map((e) => (
            <option key={e} value={e}>{e}</option>
          ))}
        </select>
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <button className="chip" data-on={view === 'files'} onClick={() => setView('files')}>
            按文件 · {d?.report.assets.length ?? 0}
          </button>
          <button className="chip" data-on={view === 'shots'} onClick={() => setView('shots')}>
            按镜头 · {d?.report.shots.length ?? 0}
          </button>
          <button className="chip" data-on={view === 'unused'} onClick={() => setView('unused')}>
            未分配 · {(d?.report.unused ?? []).filter((u) => u.kind === 'candidate').length}
          </button>
          {d ? (
            <span className="sub" style={{ margin: 0 }}>
              {String(d.report.summary.seconds)} 秒 · 缺文件 {String(d.report.summary.missingAssets)} · 非 16:9{' '}
              {String(d.report.summary.not16x9)}
            </span>
          ) : null}
        </div>
      </div>

      {!d ? <div className="empty">这一期还没有 asset-report.json，先跑 check-assets.mjs</div> : null}

      {d && view === 'files' ? (
        <div className="mat-grid">
          {d.report.assets.map((a) => (
            <figure className="mat-card" key={a.rel} onClick={() => setOpen(a)}>
              <div className="mat-thumb">
                {a.kind === 'video' ? (
                  <video src={url(a.rel)} muted playsInline preload="metadata" />
                ) : (
                  <img src={url(a.rel)} alt={a.rel} loading="lazy" />
                )}
              </div>
              <figcaption>
                <div className="mat-name">{a.rel.split('/').pop()}</div>
                <div className="mat-meta">
                  {a.w}×{a.h} · {kb(a.bytes)}
                  {a.brightness != null ? ` · 亮度 ${a.brightness}` : ''}
                </div>
                <div className="mat-used">
                  {a.usedBy.map((u) => (
                    <span key={u.shot + u.key} className="pill">
                      {u.shot}
                      {u.key === 'backdrop' ? ' 底' : ''}
                    </span>
                  ))}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      {d && view === 'unused' ? (
        <div className="mat-grid">
          {(d.report.unused ?? [])
            .filter((u) => u.kind === 'candidate')
            .map((u) => (
              <figure className="mat-card" key={u.rel} onClick={() => setOpen({ rel: u.rel, exists: true, kind: /mp4$/.test(u.rel) ? 'video' : 'image', bytes: u.bytes, w: 0, h: 0, brightness: null, usedBy: [] })}>
                <div className="mat-thumb">
                  <img src={url(u.rel)} alt={u.rel} loading="lazy" />
                </div>
                <figcaption>
                  <div className="mat-name">{u.rel.split('/').pop()}</div>
                  <div className="mat-meta">候选件 · 还没分配给任何镜头</div>
                </figcaption>
              </figure>
            ))}
        </div>
      ) : null}

      {d && view === 'shots' ? (
        <div className="shot-grid">
          {d.report.shots.map((s) => {
            const { main, bg } = byShot.get(s.id) ?? { main: [], bg: null };
            const t = TIER[s.material];
            return (
              <figure className="shot-card" key={s.id} onClick={() => setZoom(s)}>
                <div className="shot-thumb">
                  {segOf(s.id) ? (
                    <Player
                      component={ShotFrame}
                      inputProps={{
                        component: segOf(s.id)!.component,
                        props: segOf(s.id)!.props ?? {},
                        backdrop: segOf(s.id)!.backdrop ?? null,
                        backdropBlur: segOf(s.id)!.backdropBlur,
                        backdropDim: segOf(s.id)!.backdropDim,
                        frame: segOf(s.id)!.frame ?? null,
                      }}
                      durationInFrames={Math.max(30, Math.round(s.dur * 30))}
                      initialFrame={Math.round(Math.max(30, Math.round(s.dur * 30)) * 0.78)}
                      fps={30}
                      compositionWidth={1920}
                      compositionHeight={1080}
                      style={{ width: '100%', height: '100%' }}
                      controls={false}
                      acknowledgeRemotionLicense
                    />
                  ) : (
                    <div className="fallback only">纯组件 · {s.component}</div>
                  )}
                </div>
                <figcaption>
                  <div className="shot-head">
                    <span className="shot-id">{s.id}</span>
                    <span className={`tier tier-${s.material}`}>{t.label}</span>
                    <span className="shot-dur">{s.dur}s</span>
                  </div>
                  <div className="mat-meta">
                    {s.component}
                    {bg ? ` · 底 ${bg.rel.split('/').pop()} 压暗 ${s.backdropDim}` : ''}
                  </div>
                  <div className="shot-line">{summaryOf(propsOf.get(s.id))}</div>
                </figcaption>
              </figure>
            );
          })}
        </div>
      ) : null}

      {open ? (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <div className="lb-inner" onClick={(e) => e.stopPropagation()}>
            {open.kind === 'video' ? (
              <video src={url(open.rel)} controls autoPlay muted loop playsInline />
            ) : (
              <img src={url(open.rel)} alt={open.rel} />
            )}
            <div className="lb-bar">
              <strong>{open.rel}</strong>
              <span>
                {open.w}×{open.h} · {kb(open.bytes)}
                {open.brightness != null ? ` · 亮度 ${open.brightness}` : ''} · 用于{' '}
                {open.usedBy.map((u) => u.shot).join(' ')}
              </span>
              <button className="chip" onClick={() => setOpen(null)}>关</button>
            </div>
          </div>
        </div>
      ) : null}

      {zoom && d ? (
        <div className="lightbox" onClick={() => setZoom(null)}>
          <div className="lb-inner" onClick={(e) => e.stopPropagation()}>
            <div className="lb-shot">
              {segOf(zoom.id) ? (
                <Player
                  component={ShotFrame}
                  inputProps={{
                    component: segOf(zoom.id)!.component,
                    props: segOf(zoom.id)!.props ?? {},
                    backdrop: segOf(zoom.id)!.backdrop ?? null,
                    backdropBlur: segOf(zoom.id)!.backdropBlur,
                    backdropDim: segOf(zoom.id)!.backdropDim,
                    frame: segOf(zoom.id)!.frame ?? null,
                  }}
                  durationInFrames={Math.max(30, Math.round(zoom.dur * 30))}
                  fps={30}
                  compositionWidth={1920}
                  compositionHeight={1080}
                  style={{ width: 'min(1240px, 90vw)', height: 'auto', aspectRatio: '16 / 9' }}
                  controls
                  autoPlay
                  loop
                  acknowledgeRemotionLicense
                />
              ) : (
                <div className="fallback only">纯组件 · {zoom.component}</div>
              )}
            </div>
            <div className="lb-bar">
              <strong>
                {zoom.id} · {zoom.component}
              </strong>
              <span>
                {zoom.start}s–{zoom.end}s · {TIER[zoom.material].label} · {summaryOf(propsOf.get(zoom.id))}
              </span>
              <button className="chip" onClick={() => setZoom(null)}>关</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
