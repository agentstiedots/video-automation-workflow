// Canvas components share the v17 drawing stage. Times are local seconds.
function createPaperMapMotion(canvas) {
  const w = createEpisodeWorld(canvas);
  const {
    g, W, H, ink, white, lime, cyan, pink, orange, gray, shade, green, poly, rect,
    graph, book, heading, terrain, actor, sheet, strip, cut, group, alpha,
    lerp, ramp, limit, pi, ellipse,
  } = w;

  function phase(seconds, cues, name, fallback) {
    const [start, end] = cues[name] ?? fallback;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
      throw new RangeError(`Invalid time range for ${name}`);
    }
    return end === start ? Number(seconds >= start) : ramp(seconds, start, end);
  }

  function label(value, x, y, size, align = 'left', color = ink, weight = 650, maxWidth = 1050) {
    g.save();
    g.font = `${weight} ${size}px "PingFang SC", sans-serif`;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'alphabetic';
    g.fillText(String(value ?? ''), x, y, maxWidth);
    g.restore();
  }

  function card(x, y, width, height, caption, value, color) {
    sheet(x, y, width, height);
    rect(x + 12, y + 15, 7, height - 30, color);
    const compact = height < 115;
    label(caption, x + 37, y + (compact ? 33 : 51), compact ? 23 : 25, 'left', gray, 550, width - 68);
    label(value, x + 37, y + height - (compact ? 21 : 35), compact ? 32 : 40, 'left', ink, 680, width - 68);
  }

  function captionedLines(lines, x, y, spacing, size, width) {
    lines.forEach((line, index) => label(line, x, y + index * spacing, size, 'left', ink, 650, width));
  }

  function drawGraph(nodes, edges, timeForEdge) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    const active = new Map();
    edges.forEach((edge, index) => {
      const from = byId.get(edge.from);
      const to = byId.get(edge.to);
      if (!from || !to || from.id === to.id || Math.hypot(to.x - from.x, to.y - from.y) <= 44) {
        throw new RangeError(`Invalid graph edge: ${edge.from} → ${edge.to}`);
      }
      const progress = limit(timeForEdge(edge, index));
      graph.edge(from.x, from.y, to.x, to.y, progress, 20);
      if (edge.label) {
        const x = edge.labelAt?.[0] ?? (from.x + to.x) / 2;
        const y = edge.labelAt?.[1] ?? (from.y + to.y) / 2 - 15;
        graph.label(edge.label, x, y, 23, progress === 1);
      }
      for (const id of [from.id, to.id]) active.set(id, Math.max(active.get(id) ?? 0, progress));
    });
    nodes.forEach(node => {
      const type = Object.hasOwn(graph.colors, node.type) ? node.type : 'identity';
      graph.node(node.x, node.y, type, node.label, active.get(node.id) ?? 0, 16, 25);
    });
  }

  function PaperTitleReveal(props, q) {
    const unfold = q('unfold', [.2, 1.7]);
    const move = q('move', [.45, 2.5]);
    const path = [[-40, 536], [395, 512], [640, 558], [902, 475], [1300, 479]];
    const pathX = 435 + 400 * move;
    const [[leftX, leftY], [rightX, rightY]] = pathX < 640 ? path.slice(1, 3) : path.slice(2, 4);
    const pathY = lerp(leftY, rightY, (pathX - leftX) / (rightX - leftX));
    label(props.title, 640, 112, 63, 'center');
    label(props.subtitle, 640, 159, 29, 'center', gray);
    strip(path, lime, 29);
    book(237, 373, 1.14, unfold, props.bookTitle);
    drawGraph(props.nodes, props.edges, edge => edge.active === false ? 0 : unfold);
    actor(pathX, pathY, 2.2, 400 * move, {stop: move === 0 || move === 1});
  }

  function PaperLedgerFold(props, q) {
    if (props.rows.length < 2 || props.rows.length > 5) throw new RangeError('Use 2–5 visible ledger rows');
    const open = q('unfold', [.3, 2]);
    const gather = q('gather', [3, 4.35]);
    const reveal = q('result', [4.38, 5.05]);
    const spread = open * (1 - gather);
    heading(props.title, props.subtitle);
    const rowStep = Math.min(92, 265 / (props.rows.length - 1));
    for (let index = props.rows.length - 1; index >= 0; index--) {
      const x = 220 + index * (9 + 13 * spread);
      const y = lerp(306, 194, spread) + index * (5 + rowStep * spread);
      group(x, y, 1, (index - 1) * .023 * spread, () => {
        sheet(0, 0, 622, 80);
        rect(0, 0, 10, 80, [cyan, pink, lime][index % 3]);
        label(props.recordId, 30, 54, 31, 'left', ink, 680, 234);
        poly([[278, 16], [278, 64]], null, shade, 2);
        label(props.rows[index], 310, 54, 29, 'left', ink, 650, 271);
      });
    }
    const x = 118 + 68 * open + 562 * gather;
    actor(x, 586, 2, x - 118, {stop: spread === 0 || spread === 1, reach: open * (1 - gather)});
    alpha(q('rowCount', [1.6, 2]) * (1 - gather), () =>
      label(props.rowCount, 1034, 334, 49, 'center'));
    alpha(reveal, () => card(900, 264, 286, 137, props.resultLabel, props.result, lime));
  }

  function PaperGraphTrace(props, q) {
    heading(props.title, props.subtitle);
    drawGraph(props.nodes, props.edges, (edge, index) =>
      edge.active === false ? 0 : q(`edge${index + 1}`, [.55 + index * .65, 1.33 + index * .65]));
    const move = q('move', [.2, 2.9]);
    actor(136 + 584 * move, 571, 2.1, 584 * move, {stop: move === 0 || move === 1});
    const action = q('action', [3.1, 3.7]);
    if (props.action) alpha(action, () => graph.action(747, 445, 406, 71, props.action, 27));
  }

  function PaperActionReceipt(props, q) {
    heading(props.title, props.subtitle);
    const arrive = q('arrive', [.25, 1.55]);
    const pressed = q('contact', [1.52, 1.85]);
    const reveal = q('result', [2.15, 3.05]);
    const rowY = 303;
    group(240, rowY + 13 * pressed * (1 - reveal), 1, 0, () => {
      graph.action(0, 0, 348, 83, props.action, 28);
    });
    const x = 107 + 199 * arrive;
    actor(x, 432, 2.2, 199 * arrive, {stop: arrive === 1, reach: pressed * (1 - reveal)});
    alpha(reveal, () => {
      const y = 261 + 74 * (1 - reveal);
      card(695, y, 469, 153, props.resultLabel, props.result, lime);
      if (props.detail) label(props.detail, 723, y + 217, 28, 'left', gray, 570, 420);
    });
  }

  function PaperParallelRuns(props, q) {
    if (props.lanes.length !== 2) throw new RangeError('Parallel runs require two lanes');
    heading(props.title, props.commonInput);
    const done = q('result', [2.9, 3.65]);
    props.lanes.forEach((lane, i) => {
      const y = 224 + i * 183;
      const color = i ? lime : pink;
      const travel = q(`run${i + 1}`, [.55 + i * .25, 2.6 + i * .25]);
      strip([[245, y + 110], [584, y + 110], [925, y + 110]], color, 12);
      card(95 + 544 * travel, y, 302, 99, lane.label, lane.state, color);
      alpha(done * Number(travel >= 1), () => card(966, y, 218, 105, props.resultLabel, lane.result, color));
    });
    if (props.sharedAction) {
      const run = q('shared', [1.3, 2.1]);
      alpha(run, () => {
        poly([[884, 334], [884, 517]], null, shade, 2);
        graph.action(672, 355, 214, 50, props.sharedAction, 22);
      });
    }
    actor(178, 605, 2, 0, {stop: true});
  }

  function PaperSharedRulers(props, q) {
    if (props.values.length !== 2 || props.values.some(item => !Number.isFinite(item.value) || item.value < 0)) {
      throw new RangeError('Two finite, non-negative measured values are required');
    }
    const progress = q('extend', [.45, 2.4]);
    const displayValues = q('values', [2.35, 2.9]);
    const maximum = Math.max(...props.values.map(item => item.value), 0);
    const x = 385;
    const lengths = props.values.map(item => maximum ? 653 * item.value / maximum : 0);
    const format = new Intl.NumberFormat('en-US', {maximumFractionDigits: props.precision ?? 2});
    heading(props.title, props.subtitle);
    for (const [i, item] of props.values.entries()) {
      const y = 281 + i * 145;
      const length = lengths[i] * progress;
      const accent = i ? lime : pink;
      rect(x, y + 16, 653, 3, shade);
      if (length > 0) {
        poly([[x, y - 22], [x + length, y - 22], [x + length, y + 17], [x, y + 17]], accent, ink, 2);
        for (let tick = 0; tick < length - 2; tick += 24) rect(x + tick, y - 20, 2, tick % 120 === 0 ? 12 : 6, gray);
      }
      label(item.label, 64, y + 8, 29, 'left', ink, 650, 280);
      alpha(displayValues, () => label(`${format.format(item.value)} ${props.unit}`, x + Math.max(length, 102), y - 45, 30, 'right'));
    }
    poly([[x, 218], [x, 461]], null, ink, 2);
    const mark = q('difference', [3.05, 3.8]);
    if (maximum && props.values[0].value > props.values[1].value) {
      const gap = 100 * (props.values[0].value - props.values[1].value) / props.values[0].value;
      alpha(mark, () => label(`少约 ${Math.round(gap)}%`, 860, 531, 40, 'center', green));
    }
  }

  function PaperEvidenceFocus(props, q) {
    heading(props.title, props.subtitle);
    const reveal = q('reveal', [.4, 1.7]);
    const x = 195, y = 191, width = 900, height = 366;
    sheet(x, y, width, height);
    alpha(reveal, () => {
      const view = {x:x + 29, y:y + 65, width:width - 58, height:height - 103};
      if (!props.media) {
        if (props.exampleLabel) label(props.exampleLabel, x + 30, y + 44, 27, 'left', gray);
        captionedLines(props.lines ?? [], x + 40, y + 146, 58, 35, width - 82);
        return;
      }
      const sourceWidth = props.media.videoWidth || props.media.naturalWidth || props.media.width;
      const sourceHeight = props.media.videoHeight || props.media.naturalHeight || props.media.height;
      if (!(sourceWidth > 0 && sourceHeight > 0) || props.media.complete === false || (props.media.readyState ?? 2) < 2) return;
      const slice = props.crop ?? [0, 0, sourceWidth, sourceHeight];
      const [sx, sy, sw, sh] = slice;
      if (slice.length !== 4 || !slice.every(Number.isFinite) || sx < 0 || sy < 0 || sw <= 0 || sh <= 0 ||
          sx + sw > sourceWidth || sy + sh > sourceHeight) throw new RangeError('Crop must be inside the source media');
      const factor = Math.min(view.width / sw, view.height / sh);
      g.drawImage(props.media, ...slice, view.x, view.y, sw * factor, sh * factor);
      label(props.sourceLabel, x + 30, y + 44, 28);
    });
    actor(161, 599, 2, 0, {stop:true});
  }

  function PaperArchiveExpand(props, q) {
    heading(props.title, props.subtitle);
    const expansion = q('expand', [.34, 2.7]);
    const focus = q('focus', [2.6, 3.35]);
    const sheets = 24;
    for (let index = sheets - 1; index >= 0; index--) {
      const column = index % 8, row = Math.floor(index / 8);
      const show = index === 0 ? 1 : limit(expansion * 1.46 - index / sheets * .46);
      alpha(show, () => {
        const x = 136 + column * 85 + row * 38;
        const y = 464 - row * 81 - column * 10 + 87 * (1 - show);
        poly([[x, y], [x + 89, y - 16], [x + 127, y + 1], [x + 28, y + 22]], white, ink, 1.5);
        poly([[x + 28, y + 22], [x + 127, y + 1], [x + 127, y + 18], [x + 28, y + 39]], '#ddd2d5', ink, 1.5);
      });
    }
    alpha(1 - expansion, () => label(props.beforeCount, 1024, 303, 59, 'center'));
    alpha(expansion, () => label(props.afterCount, 1024, 303, 59, 'center'));
    alpha(focus, () => card(864, 360, 320, 133, props.fixedLabel, props.fixed, lime));
    actor(118 + 401 * expansion, 601, 2.2, 401 * expansion, {stop: expansion === 0 || expansion === 1});
  }

  function PaperEvidenceCorrection(props, q) {
    heading(props.title, props.subtitle);
    const underline = q('mark', [.45, 1.65]);
    const inspect = q('inspect', [1.65, 2.35]);
    const change = q('correction', [2.85, 3.35]);
    card(117, 221, 530, 230, props.sourceLabel, props.quote, lime);
    if (underline > 0) poly([[155, 421], [155 + 411 * underline, 421]], null, green, 3);
    alpha(inspect, () => {
      card(725, 223, 451, 165, props.answerLabel, props.answer, pink);
      if (change) poly([[764, 341], [764 + 321 * change, 341]], null, orange, 5);
    });
    alpha(change, () => label(props.finding, 731, 479, 33, 'left', green, 700, 437));
    const x = 125 + 544 * inspect;
    actor(x, 542, 2.15, 544 * inspect, {stop: inspect === 0 || inspect === 1});
  }

  function PaperVerifiedHandoff(props, q) {
    heading(props.title, props.subtitle);
    if (props.records.length < 1 || props.records.length > 3) throw new RangeError("Use 1–3 visible receipts");
    props.records.forEach((record, i) => {
      const at = 183 + i * 114;
      const reveal = q(`record${i + 1}`, [.2 + .48 * i, .7 + .48 * i]);
      alpha(reveal, () => card(129, at, 448, 97, record.label, record.state, record.id === props.selectedId ? lime : pink));
    });
    const move = q('handoff', [1.8, 3]);
    const end = q('finding', [3, 3.7]);
    const handoffX = lerp(361, 831, move);
    alpha(Number(move > 0), () => card(handoffX, 488, 302, 105, props.handoffLabel, props.rule, cyan));
    alpha(end, () => card(689, 278, 471, 162, props.resultLabel, props.finding, lime));
    actor(handoffX - 49, 600, 2, move * 470, {stop:move === 0 || move === 1});
  }

  function PaperEnvelopeSignoff(props, q) {
    if (props.items.length < 1 || props.items.length > 3) throw new RangeError("Use 1–3 insert cards");
    const fold = q('fold', [.5, 1.65]);
    const reveal = q('release', [1.45, 2.64]);
    const transfer = q('transfer', [3.3, 3.95]);
    const hop = q('land', [3.85, 4.85]);
    const seal = q('seal', [4.84, 5.15]);
    function envelope() {
      heading(props.title);
      const x = 290, y = 296;
      poly([[x,y],[1018,y],[1018,519],[x,519]], '#e8dfd2', ink, 2);
      props.items.forEach((item,i) => {
        const cardY = 301 - reveal * (145 + i * 20);
        sheet(x + 28 + i * 210, cardY, 200, 199);
        label(item, x + 49 + i * 210, cardY + 56, 26, 'left', ink, 650, 155);
      });
      poly([[x,y],[652, y + 103 * fold],[1018,y],[1018,519],[x,519]], '#fffdf8', ink, 2);
      poly([[x,y],[1018,y],[650,y - 165 * reveal + 96 * (1 - reveal)]], '#e7d7bf', ink, 2);
      actor(149 + 78 * fold, 581, 2.15, 78 * fold, {stop:fold === 1});
    }
    function signed() {
      rect(0, 0, W, H, '#f4f1e9');
      poly([[0,0],[271,0],[0,182]], '#e7dbc9', null);
      const x = 137, y = 132, width = 362, height = 408;
      const border = [];
      for (let i = 0; i < 73; i += 1) border.push([x+i*5, y+(i%2)*5]);
      for (let i = 0; i < 82; i += 1) border.push([x+width-(i%2)*5, y+i*5]);
      for (let i = 0; i < 73; i += 1) border.push([x+width-i*5, y+height-(i%2)*5]);
      for (let i = 0; i < 82; i += 1) border.push([x+(i%2)*5, y+height-i*5]);
      w.paperShape(border, white);
      rect(x + 18, y + 19, width - 36, height - 38, lime);
      actor(222 + 116 * hop, 452, 3.15, 116 * hop, {
        face:hop > .96 ? 'front' : 'side', hop: Math.sin(pi * hop), stop:hop === 1,
      });
      alpha(seal, () => {
        ellipse(435, 211, 30, 30, null, ink, 2);
        label(props.seal, 435, 220, 20, 'center');
      });
      label(props.name, 618, 295, 85, 'left', ink, 700, 525);
      alpha(seal, () => label(props.signoff, 621, 390, 55, 'left', ink, 650, 525));
    }
    cut(transfer, 0, 1, envelope, signed);
  }

  const components = {
    PaperTitleReveal, PaperLedgerFold, PaperGraphTrace, PaperActionReceipt, PaperParallelRuns,
    PaperSharedRulers, PaperEvidenceFocus, PaperArchiveExpand, PaperEvidenceCorrection,
    PaperVerifiedHandoff, PaperEnvelopeSignoff,
  };
  let routeData, routeDraw;

  return {
    draw(id, props, seconds, {cues = {}, background = true} = {}) {
      if (!Number.isFinite(seconds)) throw new TypeError('Local seconds are required');
      const route = id === 'PaperRouteConvergence';
      if (route && props.vendors?.length !== 2) throw new RangeError('Use two waypoints for route convergence');
      if (!route && !Object.hasOwn(components, id)) throw new RangeError(`Unknown motion component: ${id}`);
      const t = Math.max(0, seconds);
      const q = (name, fallback) => phase(t, cues, name, fallback);
      g.save();
      try {
        g.lineJoin = 'round';
        g.lineCap = 'round';
        if (background && !route) terrain(35 * q('camera', [0, 3.5]), 2);
        if (route) {
          if (props !== routeData) {
            routeDraw = makePaperRouteConvergence(w, props);
            routeData = props;
          }
          const anchors = cues.route;
          const position = anchors ? routeTime(t, anchors) : t;
          routeDraw(position);
        } else {
          components[id](props, q);
        }
        if (background || route) w.paperGrain();
      } finally {
        g.restore();
      }
    },
  };

  // Keep the original spatial choreography; align only its anchor instants to a new voice track.
  function routeTime(t, anchors) {
    let previous = [0, 0];
    let matchedTime;
    for (const pair of anchors) {
      const [localTime, originalTime] = pair;
      if (!Number.isFinite(localTime) || !Number.isFinite(originalTime) ||
          localTime <= previous[0] || originalTime < previous[1]) {
        throw new RangeError('Route anchors must advance in local time and original time cannot go backward');
      }
      if (matchedTime === undefined && t <= localTime) {
        matchedTime = lerp(previous[1], originalTime, (t - previous[0]) / (localTime - previous[0]));
      }
      previous = pair;
    }
    return matchedTime ?? previous[1] + t - previous[0];
  }
}
