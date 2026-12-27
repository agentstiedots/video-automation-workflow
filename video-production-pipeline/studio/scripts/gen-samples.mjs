#!/usr/bin/env node
/**
 * 从各组件的 Props 类型生成示例 props，供 studio 预览用。
 *
 * 为什么要有：素材库里 107 个组件，绝大多数 required props 是数组/对象，
 * 不给值就崩（T06Cards 读 items.map 直接 TypeError）。手写 107 份不现实，
 * 所以按类型签名推一个「结构正确、文案占位」的默认值。
 *
 * 产物：studio/src/samples.ts —— 生成物，勿手改。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const COMP = path.join(ROOT, 'src', 'components');
const OUT = path.join(ROOT, 'studio', 'src', 'samples.ts');

/** 抽出 export type XxxProps = { ... }; 的块 */
function propsBlock(src) {
  const m = src.match(/export type \w+Props\s*=\s*\{/);
  if (!m) return null;
  let i = src.indexOf('{', m.index);
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') {
      depth--;
      if (depth === 0) return src.slice(i + 1, j);
    }
  }
  return null;
}

/** 按深度 0 的 ; 或换行切字段 */
function fields(block) {
  const out = [];
  let buf = '';
  let depth = 0;
  for (const ch of block) {
    if ('{[(<'.includes(ch)) depth++;
    else if ('}])>'.includes(ch)) depth--;
    if (depth === 0 && (ch === ';' || ch === '\n')) {
      if (buf.trim()) out.push(buf.trim());
      buf = '';
    } else buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

const STRINGS = ['开场标题', '它不替你决定', '两张表，三个类型'];
const pick = (i) => STRINGS[i % STRINGS.length];

/** 按类型文本造值；造不出来返回 undefined */
function valueOf(type, name, depth = 0) {
  const t = type.replace(/\s+/g, ' ').trim();
  if (depth > 3) return undefined;

  // 联合字面量：'a' | 'b'
  const lits = [...t.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  if (lits.length && (t.includes('|') || t.startsWith("'"))) return `'${lits[0]}'`;

  if (t === 'string') {
    if (/^(title|headline|heading)$/i.test(name)) return '一句话说清这件事';
    if (/^(sub|subtitle|caption|desc|note|verdict|summary|goal)$/i.test(name)) return '副标题补一句说明';
    if (/^(label|kicker|tag|badge)$/i.test(name)) return '标签';
    if (/^(file|path|root)$/i.test(name)) return 'src/kit.ts';
    if (/^(command|cmd)$/i.test(name)) return 'node scripts/gate.mjs';
    if (/^(src|image|poster)$/i.test(name)) return 'shots/hf-explorer.png';
    if (/^(time)$/i.test(name)) return '2026';
    if (/^(lang|language)$/i.test(name)) return 'ts';
    return '示例文字';
  }
  if (t === 'number') {
    if (/^(decimals|precision)$/i.test(name)) return 1;
    if (/^(value|total|stars|count)$/i.test(name)) return 2142;
    if (/^(percent|ratio|opacity)$/i.test(name)) return 0.68;
    if (/^(fps)$/i.test(name)) return 30;
    return 42;
  }
  if (t === 'boolean') return true;

  if (t === 'string[]') return ['第一项', '第二项', '第三项'];

  // 元组数组：[string, string][]
  const tup = t.match(/^\[([^\]]+)\]\s*\[\]$/);
  if (tup) {
    const parts = tup[1].split(',').map((x) => x.trim());
    const vals = parts.map((pt) => valueOf(pt, name, depth + 1));
    if (vals.some((v) => v === undefined)) return undefined;
    return [vals, vals];
  }

  // 数组：{...}[] 或 Type[]
  const arr = t.match(/^\{([\s\S]*)\}\[\]$/) || t.match(/^Array<([\s\S]+)>$/);
  if (arr) {
    const inner = arr[1].trim();
    if (inner.includes(':')) {
      const objs = fields(inner)
        .map((f) => objectField(f, depth + 1))
        .filter(Boolean);
      return [buildObj(objs, 0), buildObj(objs, 1)];
    }
    const v = valueOf(inner, name, depth + 1);
    return v === undefined ? undefined : [v, v, v];
  }

  // 内联对象
  if (t.startsWith('{') && t.endsWith('}')) {
    const objs = fields(t.slice(1, -1))
      .map((f) => objectField(f, depth + 1))
      .filter(Boolean);
    return buildObj(objs, 0);
  }

  // 带 { } 的对象数组，字段用 ; 分隔（常见写法）
  return undefined;
}

function objectField(text, depth) {
  const m = text.match(/^([A-Za-z_$][\w$]*)\??\s*:\s*([\s\S]+)$/);
  if (!m) return null;
  const [, key, rawType] = m;
  const v = valueOf(rawType, key, depth);
  if (v === undefined) return null;
  return { key, v };
}

function buildObj(objs, i) {
  const o = {};
  for (const { key, v } of objs) {
    if (Array.isArray(v) && v.length && typeof v[0] === 'object') o[key] = v;
    else if (typeof v === 'string' && v.startsWith("'")) o[key] = v.slice(1, -1);
    else if (typeof v === 'string' && i > 0 && /示例|第一项/.test(v)) o[key] = v + i;
    else o[key] = v;
  }
  return o;
}

const samples = {};
for (const f of fs.readdirSync(COMP).filter((x) => x.endsWith('.tsx')).sort()) {
  const m0 = f.match(/^(T\d+)/);
  if (!m0) continue;
  const id = m0[1];
  const src = fs.readFileSync(path.join(COMP, f), 'utf8');
  const block = propsBlock(src);
  if (!block) {
    samples[id] = {};
    continue;
  }
  const obj = {};
  for (const line of fields(block)) {
    const m = line.match(/^([A-Za-z_$][\w$]*)\??\s*:\s*([\s\S]+)$/);
    if (!m) continue;
    const [, key, rawType] = m;
    const v = valueOf(rawType, key);
    if (v === undefined) continue;
    if (typeof v === 'string' && v.startsWith("'")) obj[key] = v.slice(1, -1);
    else obj[key] = v;
  }
  samples[id] = obj;
}

const body = Object.entries(samples)
  .map(([id, v]) => `  ${id}: ${JSON.stringify(v)},`)
  .join('\n');

fs.writeFileSync(
  OUT,
  `/**
 * 示例 props（自动生成，勿手改）
 * 重新生成：node studio/scripts/gen-samples.mjs
 * 来源：src/components/*.tsx 的 Props 类型。文案是占位，目的是让每个组件都能渲染出结构。
 */
export const SAMPLES: Record<string, Record<string, unknown>> = {
${body}
};
`,
  'utf8',
);

const filled = Object.values(samples).filter((v) => Object.keys(v).length).length;
console.log(`✓ ${Object.keys(samples).length} 个组件，${filled} 个拿到了非空示例`);
