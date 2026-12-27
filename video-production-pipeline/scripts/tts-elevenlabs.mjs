#!/usr/bin/env node
/**
 * ElevenLabs 配音：单句合成 / 列模型 / 多音色对比
 *
 * 用法：
 *   node scripts/tts-elevenlabs.mjs --models                     # 这个账号能用哪些模型
 *   node scripts/tts-elevenlabs.mjs --text "一句话" --voice <id> --out out/voice/t.mp3
 *   node scripts/tts-elevenlabs.mjs --text "..." --voice <id> --model eleven_v3
 *
 * 需要 .env：ELEVENLABS_API_KEY=sk_...
 *
 * 两个参数最影响「像不像」：
 *   stability        低 = 更像本人但可能不稳；高 = 稳但更平。口播建议 0.35–0.5
 *   similarity_boost 拉高更贴样本的音色。口播建议 0.75–0.9
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = 'https://api.elevenlabs.io';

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
const KEY = process.env.ELEVENLABS_API_KEY || loadEnv().ELEVENLABS_API_KEY;
if (!KEY) {
  console.error('✗ 缺 ELEVENLABS_API_KEY');
  process.exit(1);
}

const args = process.argv.slice(2);
const pick = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const auth = { 'xi-api-key': KEY };

if (args.includes('--models')) {
  const r = await fetch(BASE + '/v1/models', { headers: auth });
  const j = await r.json();
  if (!r.ok) {
    console.error('✗', r.status, JSON.stringify(j).slice(0, 300));
    process.exit(1);
  }
  console.log(`\n${j.length} 个模型（只列能做 TTS 的）：\n`);
  for (const m of j) {
    if (!m.can_do_text_to_speech) continue;
    const langs = (m.languages ?? []).map((l) => l.language_id ?? l.name).join(',');
    console.log(`  ${m.model_id.padEnd(28)} ${String(m.name ?? '').slice(0, 22).padEnd(24)} ${langs.slice(0, 60)}`);
  }
  console.log();
  process.exit(0);
}

const text = pick('--text') ?? (pick('--file') ? fs.readFileSync(pick('--file'), 'utf8').trim() : null);
if (!text) {
  console.error('缺 --text（或 --file）');
  process.exit(1);
}
const voice = pick('--voice');
if (!voice) {
  console.error('缺 --voice <voice_id>（跑 --models 或 --check 看）');
  process.exit(1);
}
const model = pick('--model', 'eleven_multilingual_v2');
const stability = Number(pick('--stability', '0.4'));
const similarity = Number(pick('--similarity', '0.85'));
const out = pick('--out', path.join(ROOT, 'out', 'voice', 'el-line.mp3'));
const fmt = pick('--format', 'mp3_44100_192');

const body = {
  text,
  model_id: model,
  voice_settings: { stability, similarity_boost: similarity, style: 0, use_speaker_boost: true },
};
// 多语言模型对中文有帮助，v3 才吃语言码
if (args.includes('--lang')) body.language_code = pick('--lang', 'zh');

const res = await fetch(`${BASE}/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=${fmt}`, {
  method: 'POST',
  headers: { ...auth, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

if (!res.ok) {
  const t = await res.text();
  console.error(`✗ HTTP ${res.status}`, t.slice(0, 400));
  process.exit(2);
}
const buf = Buffer.from(await res.arrayBuffer());
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, buf);
console.log(`✓ ${path.relative(ROOT, out)}  ${(buf.length / 1024).toFixed(0)} KB  模型=${model} 音色=${voice}`);
