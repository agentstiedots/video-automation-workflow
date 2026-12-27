#!/usr/bin/env node
/**
 * OpenAI 音频能力体检：一次跑完，看清哪些能用、哪些是账号权限问题。
 *
 *   node scripts/oa-audio-probe.mjs
 *
 * 它只回答一个问题：这个 key 在音频这一块，到底能做什么。
 * 每一行给出 HTTP 码 + 一句判断，不要猜。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = 'https://api.openai.com';
const TIMEOUT = 45_000;

function loadEnv() {
  const f = path.join(ROOT, '.env');
  if (!fs.existsSync(f)) return {};
  const out = {};
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
  }
  return out;
}
const KEY = process.env.OPENAI_API_KEY || loadEnv().OPENAI_API_KEY;
if (!KEY) {
  console.error('✗ 缺 OPENAI_API_KEY');
  process.exit(1);
}
const auth = { Authorization: `Bearer ${KEY}` };

async function call(label, url, init = {}) {
  const t0 = Date.now();
  let res;
  try {
    res = await fetch(BASE + url, { ...init, headers: { ...auth, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(TIMEOUT) });
  } catch (e) {
    const why = e?.cause?.code ?? e?.name ?? String(e);
    console.log(`✗ ${label.padEnd(34)} 连不上 (${why})`);
    return { ok: false, net: true };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString('utf8').slice(0, 300);
  const ms = Date.now() - t0;
  let msg = '';
  try {
    const j = JSON.parse(text);
    msg = j?.error?.message ?? '';
  } catch {
    msg = `${(buf.length / 1024).toFixed(0)} KB 二进制`;
  }
  console.log(`${res.ok ? '✓' : '✗'} ${label.padEnd(34)} ${String(res.status).padEnd(4)} ${ms}ms  ${msg.slice(0, 90)}`);
  return { ok: res.ok, status: res.status, msg, buf, text };
}

console.log(`\nOpenAI 音频体检  ${new Date().toLocaleString('zh-CN')}\n`);

/* 0 网络与 key */
await call('GET /v1/models', '/v1/models');

/* 1 语音合成：两个模型 × 中文 */
const wavOut = path.join(ROOT, 'out', 'oa-probe');
fs.mkdirSync(wavOut, { recursive: true });
for (const model of ['gpt-4o-mini-tts', 'tts-1-hd']) {
  const r = await call(`TTS ${model}`, '/v1/audio/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, voice: 'alloy', input: '这是一次测试，用来量一下中文的自然度。', response_format: 'mp3' }),
  });
  if (r.ok) fs.writeFileSync(path.join(wavOut, `${model}.mp3`), r.buf);
}

/* 2 转写（后面做字幕对轴要用） */
const sample = path.join(ROOT, '..', 'voice', 'src', 'ref-clip.wav');
if (fs.existsSync(sample)) {
  const f = new FormData();
  f.append('model', 'gpt-4o-transcribe');
  f.append('file', new Blob([fs.readFileSync(sample)], { type: 'audio/wav' }), 'ref-clip.wav');
  await call('STT gpt-4o-transcribe', '/v1/audio/transcriptions', { method: 'POST', body: f });
}

/* 3 声音克隆的两道门 */
await call('POST voice_consents（同意书）', '/v1/audio/voice_consents', {
  method: 'POST',
  body: (() => { const f = new FormData(); f.append('name', 'probe'); f.append('language', 'zh-CN'); return f; })(),
});

const vf = new FormData();
vf.append('name', 'probe-sample');
vf.append('type', 'audio_sample');
if (fs.existsSync(sample)) vf.append('audio_sample', new Blob([fs.readFileSync(sample)], { type: 'audio/wav' }), 'ref-clip.wav');
await call('POST voices type=audio_sample', '/v1/audio/voices', { method: 'POST', body: vf });

await call('GET /v1/audio/voices', '/v1/audio/voices');

console.log('\n判读：');
console.log('  TTS 通过 → 能配音，但用的是内置音色，不是你的声音');
console.log('  voice_consents 404/403 → 克隆被账号权限挡在门外，换 key 没用，要申请');
console.log('  voices type=audio_sample 缺 consent → 两个端点互相咬死，克隆走不通\n');
