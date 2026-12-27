const $ = id => document.getElementById(id);
const stage = createPaperMapMotion($('stage'));
let current, props, cues, seconds, clock, frame;
let playing = false;

function draw(time) {
  stage.draw(current.id, props, time, {cues});
  $('seek').value = time.toFixed(2);
  $('time').textContent = `${time.toFixed(2)} / ${seconds.toFixed(2)} s`;
}

function applySample() {
  props = current.sample;
  cues = current.cues ?? {};
  seconds = current.seconds;
  $('seek').max = seconds;
  $('data').value = JSON.stringify({props, cues, seconds}, null, 2);
  $('status').textContent = '';
}

function select(entry) {
  pause();
  current = entry;
  $('name').textContent = entry.label;
  $('code').textContent = entry.id;
  $('source').textContent = `${entry.episode} · ${entry.source}`;
  $('description').textContent = entry.desc;
  $('fields').textContent = `可编辑参数  ${entry.fields}`;
  document.querySelectorAll('#items button').forEach(button =>
    button.setAttribute('aria-current', String(button.dataset.id === entry.id)));
  applySample();
  draw(0);
}

function updateList() {
  const terms = $('search').value.trim().toLowerCase().split(/\s+/);
  const items = $('items');
  const shown = paperMapCatalog.filter(entry => {
    const haystack = [entry.id, entry.label, entry.desc, ...entry.use].join(' ').toLowerCase();
    return terms.every(term => haystack.includes(term));
  });
  items.replaceChildren();
  for (const title of new Set(shown.map(entry => entry.episode))) {
    const heading = document.createElement('h3');
    heading.textContent = title;
    items.append(heading);
    for (const entry of shown.filter(item => item.episode === title)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = entry.id;
      button.textContent = entry.label;
      button.setAttribute('aria-current', String(current?.id === entry.id));
      button.addEventListener('click', () => select(entry));
      items.append(button);
    }
  }
  $('empty').hidden = shown.length > 0;
}

function pause() {
  playing = false;
  $('play').textContent = '播放';
  cancelAnimationFrame(frame);
}

function tick(now) {
  if (!playing) return;
  const time = Math.min(seconds, (now - clock) / 1000);
  draw(time);
  if (time >= seconds) pause();
  else frame = requestAnimationFrame(tick);
}

$('play').addEventListener('click', () => {
  if (playing) return pause();
  playing = true;
  const time = Number($('seek').value);
  clock = performance.now() - 1000 * (time >= seconds - .01 ? 0 : time);
  $('play').textContent = '暂停';
  frame = requestAnimationFrame(tick);
});
$('seek').addEventListener('input', event => {
  pause();
  draw(Number(event.currentTarget.value));
});
$('search').addEventListener('input', updateList);
$('reset').addEventListener('click', () => {
  pause();
  applySample();
  draw(0);
});
$('apply').addEventListener('click', () => {
  pause();
  try {
    const candidate = JSON.parse($('data').value);
    if (!candidate.props || !Number.isFinite(candidate.seconds) || candidate.seconds <= 0) {
      throw new TypeError('请提供 props 和有效的预览时长 seconds。');
    }
    for (const time of [0, candidate.seconds / 2, candidate.seconds]) {
      stage.draw(current.id, candidate.props, time, {cues: candidate.cues});
    }
    ({props, seconds} = candidate);
    cues = candidate.cues ?? {};
    $('seek').max = seconds;
    draw(0);
    $('status').textContent = '已载入修改。';
  } catch (error) {
    draw(Number($('seek').value));
    $('status').textContent = error.message;
  }
});

updateList();
select(paperMapCatalog[0]);
