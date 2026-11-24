import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const specs = JSON.parse(fs.readFileSync(path.join(root, 'src/fred/templates.json'), 'utf8'));
export const fredSpecs = new Map(specs.map(spec => [spec.id, spec]));
const registrySource = fs.readFileSync(path.join(root, 'src/registry.ts'), 'utf8');
const known = new Set([...fredSpecs.keys(), ...Array.from(registrySource.matchAll(/^\s+(T\d+):/gm), m => m[1])]);

const video = (src) => typeof src === 'string' && /\.(mp4|mov|webm)$/i.test(src);
const regions = (r) => r && [r.x, r.y, r.w, r.h].every(Number.isFinite) &&
  r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 && r.x + r.w <= 100 && r.y + r.h <= 100;
const text = (value) => typeof value === 'string' && Boolean(value.trim());

export function verifyFredSelection(segment) {
  const spec = fredSpecs.get(segment.component);
  if (!spec) return /^F\d+$/.test(segment.component ?? '') ? ['模板编号未注册'] : [];
  const p = segment.props ?? {};
  const errors = [];
  if (!text(segment.visualIntent)) errors.push('缺少画面对象和动作（visualIntent）');
  const candidates = (Array.isArray(segment.candidates) ? segment.candidates : []).map(c => c.id);
  if (new Set(candidates).size < 3 || !candidates.every(id => known.has(id)) || !candidates.includes(spec.id)) {
    errors.push('候选须为至少 3 个不同的已注册组件，并包含最终选择');
  }
  const multiAsset = spec.group === 'compare' || spec.group === 'index' ||
    (spec.group === 'bridge' && spec.required.includes('assets')) ||
    (spec.group === 'analysis' && spec.required.includes('assets')) || spec.mode === 'ranks';
  const minAssets = spec.mode === 'matrix' ? 4 : ['tri', 'ranks'].includes(spec.mode) ? 3 : multiAsset ? 2 : 1;
  const minItems = ['delta', 'ratio', 'relay', 'timeline', 'loop', 'signal', 'bypass', 'rewrite', 'roll', 'lineWalk'].includes(spec.mode) ? 2
    : ['split', 'merge'].includes(spec.mode) ? 3 : spec.mode === 'parallel' ? 4 : 1;
  const fields = new Set(spec.required);
  for (const key of ['target', 'targets', 'picture']) {
    if (p[key] !== undefined) fields.add(key);
  }
  for (const key of fields) {
    const value = p[key];
    const valid =
      key === 'target' || key === 'picture' ? regions(value) :
      key === 'targets' ? Array.isArray(value) && value.length >= 2 && value.every(regions) :
      key === 'items' ? Array.isArray(value) && value.length >= minItems && value.every(i => i && text(i.label)
        && (spec.group !== 'measure' || Number.isFinite(i.value))) :
      key === 'assets' ? Array.isArray(value) && value.length >= minAssets && value.every(text) : text(value);
    if (!valid) errors.push(`缺少或无效的模板参数 ${key}`);
  }
  if (spec.group === 'capture' && !video(p.src)) errors.push('录屏模板需要视频素材');
  if (spec.mode === 'ranks' && p.items?.length !== p.assets?.length) errors.push('测评名次需要每项对应一份素材');
  const media = [p.src, ...(Array.isArray(p.assets) ? p.assets : [])].filter(text);
  for (const src of media) {
    const abs = path.resolve(root, 'public', src);
    if (!abs.startsWith(path.join(root, 'public') + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      errors.push(`找不到本地素材 ${src}`);
    }
  }
  return errors;
}

export function fredMedia(segment) {
  const spec = fredSpecs.get(segment.component);
  if (!spec) return null;
  const p = segment.props ?? {};
  const sources = [p.src, ...(Array.isArray(p.assets) ? p.assets : [])].filter(text);
  const recording = spec.mode !== 'freeze' &&
    (spec.group === 'capture' || segment.sourceKind === 'recording') && sources.some(video);
  return { material: sources.length > 0, recording };
}
