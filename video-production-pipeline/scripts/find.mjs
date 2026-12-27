#!/usr/bin/env node
/**
 * 组件检索
 *
 * 用法：
 *   node scripts/find.mjs "前景遮挡换机位"
 *   node scripts/find.mjs --all
 *
 * 铁律：query 写「画面里看得见的对象和动作」，不要复述旁白。
 */
import fs from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const bank = path.resolve(ROOT, '../03-资产库/03-模型与镜头/精选组件');
const archive = process.argv.includes('--legacy');
function legacyCatalog() {
  const catalogSrc = fs.readFileSync(path.join(ROOT, 'src', 'catalog.ts'), 'utf8');

  // 直接从 catalog.ts 里读数据，避免维护两份
  function parseCatalog() {
    const entries = [];
    const blocks = catalogSrc.split(/\n  \{\n/).slice(1);
    for (const b of blocks) {
      const id = b.match(/id:\s*'([^']+)'/)?.[1];
      const label = b.match(/label:\s*'([^']+)'/)?.[1];
      const use = b.match(/use:\s*\[([^\]]*)\]/)?.[1]?.replace(/['\s]/g, '');
      const desc = b.match(/desc:\s*'([^']+)'/)?.[1];
      const props = b.match(/props:\s*'([^']+)'/)?.[1];
      const frames = b.match(/frames:\s*(\d+)/)?.[1];
      if (id && label && desc) entries.push({ id, label, use, desc, props, frames });
    }
    return entries;
  }

  const fredTemplates = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'fred', 'templates.json'), 'utf8'));
  const motionStudies = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'motion', 'catalog.json'), 'utf8'));
  return [...parseCatalog(), ...motionStudies.map(spec => ({ ...spec, group: 'motion', use: spec.use.join(', '), props: spec.file, frames: 150 })), ...fredTemplates.map(spec => ({
    ...spec,
    use: spec.use.join(', '),
    props: spec.required.join(', '),
    frames: 150,
  }))];
}
const entries = archive ? legacyCatalog() : createRequire(import.meta.url)(path.join(bank, '目录.js'));
const query = process.argv.slice(2).filter((a) => !a.startsWith('--')).join(' ');
const family = process.argv.find(arg => arg.startsWith('--family='))?.slice('--family='.length);
const options = family ? entries.filter(e => e.group === family || e.tool === family) : entries;
function show(e) {
  if (archive) {
    console.log(`[${e.id}] ${e.label} · ${e.desc}  (${e.props || '参阅源码'})`);
    return;
  }
  for (const file of [e.file, e.ref, e.video]) {
    if (!fs.existsSync(path.join(bank, file))) throw Error('精选组件缺件 ' + file);
  }
  console.log(`[${e.id}] ${e.tool} · ${e.group} · ${e.label}
  ${e.desc}
  ${e.edit}
  ${e.stop}
  ${path.join(bank, e.file)}
  样片 ${path.resolve(bank, e.video)}  ${e.from}–${e.to}s
`);
}
console.log(archive ? '历史工程检索 · 未经精选' : '精选组件 · 先看动作，合适才用');

if (process.argv.includes('--all') || !query) {
  options.forEach(show);
  console.log(`共 ${options.length} 项`);
  process.exit(0);
}

/** 中文按 2-gram 切，英文按词切。整串匹配给高权重。 */
function tokenize(q) {
  const out = new Set();
  for (const m of q.matchAll(/[a-zA-Z][a-zA-Z0-9_.-]*/g)) out.add(m[0].toLowerCase());
  const zh = q.replace(/[^\u4e00-\u9fa5]/g, '');
  if (zh.length === 1) out.add(zh);
  for (let i = 0; i < zh.length - 1; i++) out.add(zh.slice(i, i + 2));
  return [...out];
}

const qLower = query.toLowerCase();
const tokens = tokenize(query);

const all = options
  .map((e) => {
    const hay = `${e.label} ${e.desc} ${e.use} ${e.tool || ""} ${e.group || ""}`.toLowerCase();
    let score = e.id.toLowerCase() === qLower ? 100 : e.label === query ? 30 : hay.includes(qLower) ? 5 : 0;
    for (const t of tokens) if (hay.includes(t)) score += 1;
    return { e, score };
  })
  .sort((a, b) => b.score - a.score);

// 具体动作有明确命中时，不用只沾到一个词的弱匹配凑数。
const threshold = archive ? 1 : Math.max(1, (all[0]?.score ?? 0) * 0.6);
const scored = all.filter(x => x.score >= threshold);
if (!scored.length) {
  console.log('没有合适的匹配。先试实拍或硬切，需要新动作就另做试镜。');
} else {
  for (const {e} of scored.slice(0, 3)) show(e);
}
