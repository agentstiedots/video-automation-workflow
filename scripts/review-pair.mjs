#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash, randomInt} from 'node:crypto';
import {parseEnv} from 'node:util';

const openAiModel = 'gpt-6.2-sol';
const openAiEffort = 'high';
// USD per million tokens, GPT-6.2 Sol Standard, checked 2026-11-24.
const solStandardRates = {
  short: {input: 2, output: 10, cached: 0.1, write30m: 2.5, write12h: 5},
  long: {input: 4, output: 15, cached: 0.2, write30m: 5, write12h: 10},
};
const variants = ['baseline', 'candidate'];
const axes = {
  composition: '构图与美术。视觉主次、字号、材质是否统一，证据是否抢占主体。',
  motion: '动作与焦点。是否跟得住同一对象，动作与证据出现的先后是否有理由。',
  expression: '内容与证据。画面是否让人看见变化、证据支持什么、有没有误导。',
};
const sides = ['clip-1', 'clip-2', 'tie', 'unknown'];
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

function run(command, args) {
  return execFileSync(command, args, {stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 16 * 1024 * 1024});
}

function videoInfo(file) {
  const data = JSON.parse(run('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', file]));
  const video = data.streams.find((stream) => stream.codec_type === 'video');
  const audio = data.streams.find((stream) => stream.codec_type === 'audio');
  const duration = Number(video?.duration ?? data.format.duration);
  if (!video || !audio || !Number.isFinite(duration) || duration <= 0) throw new Error(`缺少有效画面或音轨 ${file}`);
  run('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-map', '0:v:0', '-map', '0:a:0', '-f', 'null', '-']);
  const pcm = run('ffmpeg', ['-v', 'error', '-i', file, '-map', '0:a:0', '-c:a', 'pcm_s16le', '-f', 'hash', '-hash', 'sha256', '-']).toString().trim();
  return {duration, width: video.width, height: video.height, fps: video.avg_frame_rate,
    frames: Number(video.nb_read_frames), audioChannels: audio.channels, sampleRate: audio.sample_rate, pcm,
    fileHash: createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
}

function prepareMedia(source, target, frames, directory) {
  run('ffmpeg', ['-v', 'error', '-i', source, '-map', '0:v:0', '-map', '0:a:0', '-map_metadata', '-1',
    '-map_chapters', '-1', '-c', 'copy', '-movflags', '+faststart', target]);
  fs.mkdirSync(directory);
  for (const [index, seconds] of frames.entries()) {
    run('ffmpeg', ['-v', 'error', '-ss', String(seconds), '-i', target, '-frames:v', '1',
      '-vf', 'scale=640:-2', '-q:v', '3', '-update', '1', path.join(directory, `frame-${index + 1}.jpg`)]);
  }
  for (let start = 0; start < frames.length; start += 6) {
    const size = Math.min(6, frames.length - start);
    run('ffmpeg', ['-v', 'error', '-start_number', String(start + 1), '-i', path.join(directory, 'frame-%d.jpg'),
      '-vf', `tile=3x${Math.ceil(size / 3)}:nb_frames=${size}:padding=8`, '-frames:v', '1', '-q:v', '2',
      '-update', '1', path.join(directory, `sheet-${start / 6 + 1}.jpg`)]);
  }
}

function makePacket(root, {id, order}, cache, frames) {
  const dir = path.join(root, 'packets', id);
  fs.mkdirSync(dir);
  for (const [clip, version] of Object.entries(order)) {
    for (let i = 0; i < frames.length; i += 6) {
      const sheet = `sheet-${i / 6 + 1}.jpg`;
      fs.copyFileSync(path.join(cache, version, sheet), path.join(dir, `${clip}-${sheet}`));
    }
  }
  const axisList = Object.entries(axes).map(([axis, question]) => `- ${axis} — ${question}`).join('\n');
  const timeList = [];
  for (let i = 0; i < frames.length; i += 6) {
    timeList.push(`- 两个版本的 sheet-${i / 6 + 1}.jpg — ${frames.slice(i, i + 6).join(', ')}`);
  }
  fs.writeFileSync(path.join(dir, 'review.md'), `# ${id}

请读完本目录全部 JPEG，按图的格子顺序（自左至右，从上至下）比较两版。每项选择 clip-1、clip-2、tie 或 unknown，给出片段内秒数和具体可见依据。分别判断各版是否达到可发布的画面水准，填 yes、no 或 unknown。

${axisList}

动效只评抽帧能支撑的物件顺序和可见遮挡。流畅度、声音、理解率等观察不到的项目明确说明。表达项先复述画面能支持的因果，再指出可能误读的地方。事实边界只评价画面怎样标示，片段本身无法独立核实的事实不要补猜。对照 response.template.json 返回结构化答卷。

格子时间（秒）

${timeList.join('\n')}
`);
  writeJson(path.join(dir, 'response.template.json'), {id, scores: Object.fromEntries(Object.keys(axes).map((axis) =>
    [axis, {pick: 'unknown', time: null, note: ''}])), publishable: {'clip-1': 'unknown', 'clip-2': 'unknown'}});
}

function prepare(specFile, output) {
  if (fs.existsSync(output)) throw new Error(`评审输出目录已存在 ${output}`);
  const spec = readJson(specFile);
  if (!Number.isInteger(spec.agents) || spec.agents < 1) throw new Error('agents 需要是正整数');
  const files = Object.fromEntries(variants.map((key) => [key, path.resolve(path.dirname(specFile), spec.videos[key])]));
  const probes = Object.fromEntries(variants.map((key) => [key, videoInfo(files[key])]));
  if (probes.baseline.fileHash === probes.candidate.fileHash) throw new Error('两份输入文件完全相同');
  const limit = Math.min(...variants.map((key) => probes[key].duration));
  if (!Array.isArray(spec.frames) || !spec.frames.length || !spec.frames.every((t, i) =>
    Number.isFinite(t) && t >= 0 && t < limit && (i === 0 || t > spec.frames[i - 1]))) throw new Error('frames 需要按时间递增，且在两版视频长度范围内');

  const first = randomInt(2);
  const reviewers = Array.from({length: spec.agents}, (_, i) => {
    const left = (first + i) % 2;
    return {id: `agent-${String(i + 1).padStart(2, '0')}`,
      order: {'clip-1': variants[left], 'clip-2': variants[1 - left]}};
  });
  const cache = fs.mkdtempSync(path.join(os.tmpdir(), 'video-review-'));
  try {
    for (const key of variants) prepareMedia(files[key], path.join(cache, `${key}.mp4`), spec.frames, path.join(cache, key));
    fs.mkdirSync(output);
    for (const subdir of ['packets', 'responses', 'organizer']) fs.mkdirSync(path.join(output, subdir));
    for (const reviewer of reviewers) makePacket(output, reviewer, cache, spec.frames);
    writeJson(path.join(output, 'organizer', 'key.json'), {reviewers, probes,
      sameAudio: ['pcm', 'sampleRate', 'audioChannels'].every((key) => probes.baseline[key] === probes.candidate[key]),
      sameFormat: ['duration', 'width', 'height', 'fps', 'frames'].every((key) => probes.baseline[key] === probes.candidate[key])});
  } finally {
    fs.rmSync(cache, {recursive: true, force: true});
  }
  console.log(`评审批次已生成 ${output}，共 ${reviewers.length} 份独立材料。`);
}

function validateScores(data, order, maxTime) {
  for (const axis of Object.keys(axes)) {
    const score = data.scores?.[axis];
    if (!score || !sides.includes(score.pick) || typeof score.note !== 'string' || !score.note.trim()) {
      throw new Error(`${data.id} 的 ${axis} 需要选择和观察理由`);
    }
    if (score.pick === 'unknown' && score.time === null) continue;
    if (!Number.isFinite(score.time) || score.time < 0 || score.time >= maxTime) throw new Error(`${data.id} 的 ${axis} 缺少有效时间码`);
  }
  for (const clip of Object.keys(order)) {
    if (!['yes', 'no', 'unknown'].includes(data.publishable?.[clip])) throw new Error(`${data.id} 的 ${clip} 缺少发布判断`);
  }
}

const objectSchema = (properties) => ({type: 'object', properties, required: Object.keys(properties), additionalProperties: false});
const axisSchema = objectSchema({pick: {type: 'string', enum: sides}, time: {type: ['number', 'null']}, note: {type: 'string'}});
const triState = {type: 'string', enum: ['yes', 'no', 'unknown']};

function readJudgeKey(dir) {
  const key = readJson(path.join(dir, 'organizer', 'key.json'));
  return {...key, reviewers: key.reviewers.filter(({id}) => /^agent-\d+$/.test(id)),
    limit: Math.min(...variants.map((version) => key.probes[version].duration))};
}

async function judge(dir, id, model, engine) {
  const key = readJudgeKey(dir);
  const reviewer = key.reviewers.find((entry) => entry.id === id);
  if (!reviewer) throw new Error(`评审批次内没有 ${id}`);
  const responsePath = path.join(dir, 'responses', `${id}.json`);
  if (fs.existsSync(responsePath)) throw new Error(`${id} 已有答卷，使用新的评审编号保留原答卷`);
  const packet = path.join(dir, 'packets', id);
  const lock = `${responsePath}.lock`;
  const lockFd = fs.openSync(lock, 'wx');
  fs.closeSync(lockFd);
  const schema = objectSchema({id: {type: 'string', enum: [id]}, scores: objectSchema(Object.fromEntries(Object.keys(axes).map((axis) => [axis, axisSchema]))),
    publishable: objectSchema({'clip-1': triState, 'clip-2': triState})});
  let isolated;
  try {
    if (fs.existsSync(responsePath)) throw new Error(`${id} 已有答卷，使用新的评审编号保留原答卷`);
    isolated = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-judge-'));
    const inputs = fs.readdirSync(packet).filter((name) => /^clip-[12]-sheet-\d+\.jpg$/.test(name) ||
      name === 'review.md' || name === 'response.template.json');
    for (const file of inputs) fs.copyFileSync(path.join(packet, file), path.join(isolated, file));
    const imageFiles = inputs.filter((name) => name.endsWith('.jpg'));
    if (!imageFiles.length) throw new Error(`${id} 缺少抽帧图`);
    const instructions = fs.readFileSync(path.join(isolated, 'review.md'), 'utf8');
    const recordUsage = (meta) => {
      const usageDir = path.join(dir, 'usage');
      fs.mkdirSync(usageDir, {recursive: true});
      fs.writeFileSync(path.join(usageDir, `${id}-${meta.responseId}.json`), `${JSON.stringify({id, ...meta}, null, 2)}\n`, {flag: 'wx'});
    };
    const {response, meta} = await judgeEngines[engine]({isolated, imageFiles, instructions, schema, model, recordUsage});
    if (response.id !== id) throw new Error(`答卷识别码不匹配 ${id}`);
    validateScores(response, reviewer.order, key.limit);
    fs.writeFileSync(responsePath, `${JSON.stringify({...response, review: meta}, null, 2)}\n`, {flag: 'wx'});
    console.log(JSON.stringify({id, ...meta}));
  } finally {
    if (isolated) fs.rmSync(isolated, {recursive: true, force: true});
    fs.unlinkSync(lock);
  }
}

function estimateOpenAiCost(usage) {
  if (!usage) return null;
  const details = usage.input_tokens_details ?? {};
  const cached = details.cached_tokens ?? 0;
  const written = details.cache_write_tokens ?? 0;
  const write12h = details.cache_write_tokens_details?.ttl_12h_tokens ?? 0;
  const write30m = details.cache_write_tokens_details?.ttl_30m_tokens ?? written - write12h;
  const input = usage.input_tokens - cached - written;
  const output = usage.output_tokens;
  if (![input, cached, write30m, write12h, output].every(value => Number.isInteger(value) && value >= 0) ||
      write30m + write12h !== written) return null;
  const rates = usage.input_tokens > 272_000 ? solStandardRates.long : solStandardRates.short;
  return (input * rates.input + cached * rates.cached + write30m * rates.write30m + write12h * rates.write12h + output * rates.output) / 1_000_000;
}

async function runOpenAiJudge({isolated, imageFiles, instructions, schema, model, recordUsage}) {
  if (model !== openAiModel) throw new Error(`OpenAI API 评审使用 ${openAiModel}，成本按该模型的 Standard 费率估算`);
  const envFile = path.resolve(import.meta.dirname, '..', '.env');
  const credential = process.env.OPENAI_API_KEY || (fs.existsSync(envFile) ? parseEnv(fs.readFileSync(envFile, 'utf8')).OPENAI_API_KEY : undefined);
  if (!credential) throw new Error('缺少 OPENAI_API_KEY');
  const content = [{type: 'input_text', text: `${instructions}\n仅使用以下附带的匿名图像，按文件名识别两版。`}];
  for (const name of imageFiles) {
    const encoded = fs.readFileSync(path.join(isolated, name)).toString('base64');
    content.push({type: 'input_text', text: name}, {type: 'input_image', detail: 'high', image_url: `data:image/jpeg;base64,${encoded}`});
  }
  const start = performance.now();
  const result = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: {Authorization: `Bearer ${credential}`, 'Content-Type': 'application/json'},
    signal: AbortSignal.timeout(240_000),
    body: JSON.stringify({model, reasoning: {effort: openAiEffort}, service_tier: 'default', store: false, max_output_tokens: 10000,
      input: [{role: 'user', content}], text: {format: {type: 'json_schema', name: 'blind_video_review', strict: true, schema}}}),
  });
  const data = await result.json();
  const durationMs = Math.round(performance.now() - start);
  if (!result.ok) {
    const code = typeof data.error?.code === 'string' && /^[a-z0-9_]+$/.test(data.error.code) ? ` ${data.error.code}` : '';
    throw new Error(`OpenAI API 请求失败（HTTP ${result.status}${code}）`);
  }
  const modelMatched = data.model === model || data.model?.startsWith(`${model}-`);
  const meta = {engine: 'OpenAI Responses API', requestedModel: model, models: data.model ? [data.model] : [],
    reasoningEffort: openAiEffort, serviceTier: data.service_tier, status: data.status, responseId: data.id,
    imagesSubmitted: imageFiles.length, durationMs, usage: data.usage ?? null,
    estimatedCostUsd: modelMatched && data.service_tier === 'default' ? estimateOpenAiCost(data.usage) : null};
  if (typeof data.id === 'string' && /^resp_[a-zA-Z0-9_-]+$/.test(data.id)) recordUsage(meta);
  if (data.status !== 'completed' || !modelMatched) throw new Error(`OpenAI API 未返回预期模型的完整答卷（${data.status ?? '未知'}）`);
  const answer = data.output.filter(item => item.type === 'message').flatMap(item => item.content)
    .filter(item => item.type === 'output_text').map(item => item.text).join('');
  if (!answer) throw new Error('OpenAI API 没有返回评审正文');
  return {response: JSON.parse(answer), meta};
}

function runClaudeJudge({isolated, imageFiles, instructions, schema, model}) {
  const run = spawnSync('claude', ['-p', '--model', model, '--output-format', 'json', '--json-schema', JSON.stringify(schema),
    '--tools', 'Read', '--allowedTools', 'Read', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--setting-sources', '', '--no-session-persistence', '--no-chrome', '--permission-mode', 'dontAsk',
    `${instructions}\n\n请用 Read 工具读这 ${imageFiles.length} 张图：${imageFiles.join('、')}。只在此目录取材。`],
  {cwd: isolated, timeout: 180_000, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  if (run.error) throw run.error;
  let envelope;
  try { envelope = JSON.parse(run.stdout); }
  catch { throw new Error(`Claude Code 没有返回 JSON，退出状态 ${run.status}`); }
  if (run.status !== 0 || envelope.is_error || !envelope.structured_output) {
    throw new Error(`Claude Code 没有返回有效评审：${envelope.result ?? envelope.subtype}`);
  }
  return {response: envelope.structured_output, meta: {engine: 'Claude Code', requestedModel: model,
    models: Object.keys(envelope.modelUsage ?? {}), durationMs: envelope.duration_ms ?? null}};
}

function runCodexJudge({isolated, imageFiles, instructions, schema, model}) {
  const schemaFile = path.join(isolated, 'schema.json');
  const result = path.join(isolated, 'answer.json');
  writeJson(schemaFile, schema);
  const imageArgs = imageFiles.flatMap((file) => ['--image', path.join(isolated, file)]);
  const start = Date.now();
  const run = spawnSync('codex', ['exec', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config', '--ignore-rules',
    '--sandbox', 'read-only', '--cd', isolated, '--model', model, '--config', 'model_reasoning_effort="high"', '--output-schema', schemaFile, '--output-last-message', result,
    ...imageArgs, '--', `${instructions}\n\n附件按以下顺序提供：${imageFiles.join('、')}。直接审阅这组图片，仅使用附件。`],
  {cwd: isolated, timeout: 180_000, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  if (run.error) throw run.error;
  if (run.status !== 0 || !fs.existsSync(result)) {
    const detail = run.stderr.split('\n').filter((line) => /^ERROR\b/.test(line)).at(-1);
    throw new Error(`Codex CLI 未返回有效评审${detail ? `：${detail}` : `，退出状态 ${run.status}`}`);
  }
  const reportedModel = run.stderr.match(/^model:\s*(.+)$/m)?.[1]?.trim();
  return {response: readJson(result), meta: {engine: 'Codex CLI', requestedModel: model,
    models: reportedModel ? [reportedModel] : [], reasoningEffort: 'high', durationMs: Date.now() - start}};
}

function runDeepSeekJudge({isolated, imageFiles, instructions, model}) {
  const binary = process.env.DSH_BIN || '/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh';
  const profile = run(binary, ['headless', '--dump-config']).toString();
  const modelBlock = profile.split(/(?=^- id:)/m).find((block) => block.startsWith('- id: agent-default-model\n')) ?? '';
  const selectedModel = modelBlock.match(/^\s+model:\s*['"]?([^\s'"#]+)/m)?.[1];
  if (selectedModel !== model) throw new Error(`DeepSeek Harness headless 当前模型为 ${selectedModel ?? '未知'}，请求为 ${model}`);
  const envFile = path.resolve(import.meta.dirname, '..', '.env');
  const credential = process.env.DEEPSEEK_API_KEY || (fs.existsSync(envFile) ? parseEnv(fs.readFileSync(envFile, 'utf8')).DEEPSEEK_API_KEY : undefined);
  const env = {...process.env, DSH_PERMISSION_MODE: 'read-only'};
  if (credential) env.DEEPSEEK_API_KEY = credential;
  const start = Date.now();
  const invocation = spawnSync(binary, ['headless', '--json',
    `${instructions}\n\n逐一调用 read_image 读取这 ${imageFiles.length} 张图：${imageFiles.join('、')}。只访问当前临时目录，直接输出 JSON，不加代码块。`],
  {cwd: isolated, env, timeout: 180_000, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
  if (invocation.error) throw invocation.error;
  if (invocation.status !== 0) {
    const detail = invocation.stderr.split('\n').find((line) => /^dsh: /.test(line));
    throw new Error(detail || `DeepSeek Harness 未返回评审，退出状态 ${invocation.status}`);
  }
  const events = invocation.stdout.trim().split('\n').map((line) => JSON.parse(line));
  const completed = new Set(events.filter((event) => event.type === 'tool_result' && event.status === 'completed').map((event) => event.callId));
  const observed = new Set(events.filter((event) => event.type === 'tool_call' && event.tool === 'read_image' && completed.has(event.callId))
    .map((event) => path.basename(event.input?.file_path ?? '')));
  if (!imageFiles.every((file) => observed.has(file))) throw new Error('DeepSeek Harness 未确认读完匿名抽帧');
  const final = events.findLast((event) => event.type === 'final')?.text?.trim();
  if (!final) throw new Error('DeepSeek Harness 未返回评审正文');
  const response = JSON.parse(final.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  return {response, meta: {engine: 'DeepSeek Harness', requestedModel: model, models: [selectedModel],
    imagesRead: imageFiles.length, durationMs: Date.now() - start}};
}

const judgeEngines = {'openai-api': runOpenAiJudge, codex: runCodexJudge, 'deepseek-harness': runDeepSeekJudge, claude: runClaudeJudge};

function report(dir) {
  const key = readJudgeKey(dir);
  const agent = {expected: key.reviewers.length, pending: 0, decisions: []};
  for (const {id, order} of key.reviewers) {
    const file = path.join(dir, 'responses', `${id}.json`);
    if (!fs.existsSync(file)) { agent.pending++; continue; }
    const response = readJson(file);
    if (response.id !== id) throw new Error(`答卷识别码不匹配 ${id}`);
    validateScores(response, order, key.limit);
    agent.decisions.push({id, review: response.review ?? null, scores: Object.fromEntries(Object.keys(axes).map((axis) => {
      const score = response.scores[axis];
      return [axis, {...score, pick: order[score.pick] ?? score.pick}];
    })), publishable: Object.fromEntries(Object.entries(order).map(([clip, version]) => [version, response.publishable[clip]]))});
  }
  agent.totals = Object.fromEntries(Object.keys(axes).map((axis) =>
    [axis, Object.fromEntries([...variants, 'tie', 'unknown'].map((pick) =>
      [pick, agent.decisions.filter((decision) => decision.scores[axis].pick === pick).length]))]));
  return {technical: {sameAudio: key.sameAudio, sameFormat: key.sameFormat, probes: key.probes}, agent};
}

try {
  const [command, input, output, model, engine = 'openai-api'] = process.argv.slice(2);
  if (command === 'prepare' && input && output) prepare(input, output);
  else if (command === 'judge' && input && output && Object.hasOwn(judgeEngines, engine) && (model || engine === 'openai-api')) {
    await judge(input, output, model ?? openAiModel, engine);
  }
  else if (command === 'report' && input && !output) console.log(JSON.stringify(report(input), null, 2));
  else throw new Error('用法 node scripts/review-pair.mjs prepare <spec.json> <新目录>、judge <评审目录> <agent-id> [模型] [openai-api|codex|deepseek-harness|claude] 或 report <评审目录>');
} catch (error) {
  console.error(error.stderr?.toString().trim() || error.message);
  process.exitCode = 1;
}
