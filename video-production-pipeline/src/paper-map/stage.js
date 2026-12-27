// Shared drawing surface for Liu Dadan’s paper-map films. Load before the shot script.
function createPaperMapStage(canvas) {
  const W = 1280,
    H = 720;
  const ink = '#1e1b21',
    paper = '#f1eeea',
    white = '#fffdf8',
    lime = '#d5ff26',
    pink = '#e67de6',
    cyan = '#46b4ed',
    orange = '#f66b17';
  const g = canvas.getContext('2d');
  const pi = Math.PI,
    limit = v => Math.max(0, Math.min(1, v)),
    smo = v => (v = limit(v), v * v * (3 - 2 * v)),
    ramp = (t, a, b) => smo((t - a) / (b - a)),
    lerp = (a, b, t) => a + (b - a) * t;
  function path(d, fill, stroke = ink, lw = 2) {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (stroke) {
      g.lineWidth = lw;
      g.strokeStyle = stroke;
      g.stroke(p);
    }
  }
  function poly(P, fill, stroke = ink, lw = 2) {
    g.beginPath();
    P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    if (fill) {
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.lineWidth = lw;
      g.strokeStyle = stroke;
      g.stroke();
    }
  }
  function ellipse(x, y, rx, ry, fill, stroke = null, lw = 2) {
    if (rx <= 0 || ry <= 0) return;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, 2 * pi);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.lineWidth = lw;
      g.strokeStyle = stroke;
      g.stroke();
    }
  }
  function text(str, x, y, size, color = ink, weight = 600, align = 'left') {
    g.fillStyle = color;
    g.font = weight + ' ' + size + 'px "PingFang SC",sans-serif';
    g.textAlign = align;
    g.textBaseline = 'alphabetic';
    g.fillText(str, x, y);
  }
  function rect(x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function local(x, y, scale, fn) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    fn();
    g.restore();
  }
  function rng(n) {
    let s = n >>> 0;
    return () => (s = 1664525 * s + 1013904223 >>> 0) / 4294967296;
  }
  // Fixed print grain is shared by the land, cutout props, and all camera angles.
  const grain = document.createElement('canvas');
  grain.width = 256;
  grain.height = 256;
  {
    const c = grain.getContext('2d'),
      im = c.createImageData(256, 256),
      random = rng(988);
    for (let k = 0; k < im.data.length; k += 4) {
      const v = random();
      im.data[k] = im.data[k + 1] = im.data[k + 2] = v > .5 ? 255 : 0;
      im.data[k + 3] = Math.floor(random() * 15);
    }
    c.putImageData(im, 0, 0);
  }
  const grainPattern = g.createPattern(grain, 'repeat');
  function paperGrain() {
    g.fillStyle = grainPattern;
    g.fillRect(0, 0, W, H);
  }
  function cloud(x, y, scale, flip = false) {
    local(x, y, scale, () => {
      if (flip) g.scale(-1, 1);
      path('M-110 12 Q-125 -2 -102 -11 Q-86 -21 -67 -16 Q-72 -41 -51 -52 Q-27 -67 -5 -42 Q14 -62 36 -45 Q52 -36 50 -22 Q70 -32 84 -16 Q104 -14 115 -2 Q132 14 108 23 Q68 37 31 30 Q6 40 -33 30 Q-72 37 -97 23 Z', white, ink, 1.6);
      path('M-70 -15 Q-59 -22 -51 -17 M34 19 Q53 24 68 18', null, '#a6a19b', 1.1);
    });
  }
  function hills(x, y, s, col = white) {
    local(x, y, s, () => {
      path('M-115 5 Q-90 -9 -77 -21 L-38 -85 Q-31 -96 -22 -81 L-5 -54 L21 -100 Q29 -111 38 -92 L64 -37 L80 -52 Q86 -57 91 -45 L125 5', col, ink, 1.7);
      path('M-75 -21 L-39 -76 L-32 -60 L-23 -67 M2 -58 L25 -95 L17 -60 L34 -71 M71 -37 L85 -48', null, ink, 1.3);
      for (let k = 0; k < 6; k++) path('M' + (-36 + k * 2) + ' ' + (-57 + k * 1.2) + 'l-8 15', null, ink, .8);
    });
  }
  function pine(x, y, s, col = lime) {
    local(x, y, s, () => {
      ellipse(4, 1, 11, 2.8, '#363137');
      path('M-1 1L0 -45', null, ink, 1.7);
      path('M0 -55 Q-26 -25 -15 -16 Q-9 -10 0 -13 Q18 -9 18 -22 Q16 -35 0 -55 Z', col, ink, 1.7);
      path('M0 -16L0 -40 M0 -24l-7 -7 M0 -28l5 -7', null, ink, 1.2);
    });
  }
  function factory(x, y, s) {
    local(x, y, s, () => {
      poly([[-61, 4], [36, 15], [86, -7], [-3, -18]], '#a49b97', null);
      path('M-54 -2 L-54 -37 L-32 -50 L-32 -36 L-8 -51 L-8 -36 L20 -50 L20 -4 Z', white);
      path('M20 -4L20 -50L66 -39L66 6L48 14Z', pink);
      path('M37 -44L37 -88L48 -86L48 -43Z', orange);
      path('M37 -88L41 -92L52 -90L48 -86Z', white);
      for (let i = 0; i < 5; i++) rect(-47 + i * 12, -28, 7, 11, ink);
      path('M30 -3v-20l12 3v22', cyan);
      path('M-61 8 L24 19 L75 11', null, ink, 1.4);
    });
  }
  function lake(x, y, s) {
    local(x, y, s, () => {
      path('M-115 0q5 -22 42 -25q25 2 43 -11q17 -18 46 -9q22 10 44 5q41 -8 54 13q18 29 -32 34q-26 0 -53 15q-26 13 -52 0q-23 -9 -51 -6q-35 4 -41 -16z', cyan, ink, 1.5);
      for (let i = 0; i < 4; i++) path('M' + (-74 + i * 31) + ' ' + (-4 + Math.sin(i) * 10) + 'q10 2 19 -1', null, white, 2);
    });
  }
  function star(x, y, s, c) {
    poly([[x, y - s], [x + s * .17, y - s * .19], [x + s * .72, y], [x + s * .17, y + s * .17], [x, y + s], [x - s * .17, y + s * .17], [x - s * .72, y], [x - s * .17, y - s * .19]], c, null);
  }
  // The character is posed on a 52 × 50 pixel exposure sheet. Coordinates below are logical pixels.
  // Each stride has two different shoe contacts, a load, a passing foot and an airborne silhouette.
  const dadanFrames = new Map();
  const dadanPaint = {
    k: '#28222b',
    h: '#382a2c',
    d: '#4f3632',
    m: '#795044',
    l: '#ac755a',
    t: '#c5806c',
    s: '#efb28d',
    f: '#ffcfaa',
    c: '#f39a92',
    e: '#fff0cc',
    p: '#e78cae',
    b: '#b85e87',
    v: '#8c476c',
    q: '#ffc7cd',
    a: '#f6a9bd',
    g: '#484454',
    n: '#34323f',
    u: '#635b69',
    j: '#272835',
    w: '#b6a4a4',
    o: '#64545f',
    i: '#efc2b6'
  };
  // Off-centre part, square spectacles, bright upper lens and peach ear are the recurring facial marks.
  const dadanHeads = {
    side: ['........hhhhhh......', '....hhhhddddddhh....', '...hdmmlmmmddddhh...', '..hddmmlldddmmddhh..', '.hhdmmddhhhddmmddhh.', '.hddddhfffffhdddddh.', 'hhdddhssfffffffhhhhh', 'hdddhssffffffffffsh.', 'hhddhfsfffkkkkkkkkk.', '.hddhsskkkkeeekkksk.', '.hhhfsffsskeekfkksk.', '..htssfffskeeffkssk.', '..hcttssffkkkkkksff.', '...ttssffffffccffff.', '....ttssffffffffss..', '.....ttssfffffffss..', '.......ttssffffss...', '.........tttttt.....'],
    front: ['........hhhhhh......', '....hhhhddddddhh....', '...hdmmlmmmddddhh...', '..hddmmlldddmmddhh..', '.hhdmmddhhhddmmddhh.', '.hdddhfffffhddddddh.', '.hddhsffffffhhddddh.', '.hdhsfffffffffffhdh.', '.hhkkkkkkfkkkkkkkhh.', '.htkeefekkkkeefekk t.'.replace(/ /g, ''), '.tskeekfkffkeekfkst.', '.tckefffkffkefffkct.', '..sckkkkfffskkkkcs..', '...tssffffffffffst..', '....tsffffffffffst..', '.....tssfffffffst...', '......ttssssssst....', '........tttttt......'],
    back: ['........hhhhhh......', '....hhhhddddddhh....', '...hdmmlmmmddddhh...', '..hddmmlldddmmddhh..', '.hhddmddddddddmddhh.', '.hddmmddddddddmmddh.', '.hddddddhhhhddddddh.', 'hhdddddhdhhhhdddddhh', 'hhddddhhhhhhhhhdddhh', '.hdddhhhhhhhhhhhddh.', '.hddhhhhhhhhhhhhhdt.', '.tddhhhhhhhhhhhhhdt.', '.tcdhhhhhhhhhhhhctt.', '..tdhhddhhhhhhhdct..', '...hhddhhhhhdhdhh...', '....hhddhhhhhddh....', '.....hhddhhhddh.....', '.......tttttt.......']
  };
  // x/y of knee and ankle for the same leg throughout one stride; the other leg is half a stride ahead.
  // During contact, the ankle travels left by the same amount as the paper moves under the hips.
  const dadanLeg = [[5, 4, 7, 12], [5, 5, 4, 11], [3, 6, 1, 11], [1, 7, -2, 12], [-3, 6, -5, 13], [-5, 4, -8, 10], [-5, 3, -10, 5], [-3, 2, -9, 2], [0, 1, -6, 1], [4, 0, -2, 3], [6, 1, 2, 6], [6, 2, 6, 9]];
  const dadanArm = [[-7, 3, -10, 0], [-7, 4, -8, 2], [-6, 5, -5, 3], [-3, 7, -1, 5], [0, 7, 4, 4], [3, 6, 8, 2], [5, 5, 12, 1], [5, 5, 11, 2], [4, 6, 9, 3], [0, 7, 4, 5], [-3, 7, -1, 5], [-6, 5, -7, 3]];
  const dadanBodyY = [0, 1, 1, 0, -1, -2, 0, 1, 1, 0, -1, -2];
  function dadanFrame(index, view, jumpRank, standing, reachRank = 0) {
    const id = [index, view, jumpRank, standing, reachRank].join('/');
    if (dadanFrames.has(id)) return dadanFrames.get(id);
    const W = 52,
      H = 50,
      dots = Array(W * H).fill('');
    const put = (x, y, c) => {
      x = Math.round(x);
      y = Math.round(y);
      if (x >= 0 && x < W && y >= 0 && y < H) dots[y * W + x] = c;
    };
    const row = (x, y, len, c) => {
      for (let i = 0; i < len; i++) put(x + i, y, c);
    };
    const box = (x, y, w, h, c) => {
      for (let i = 0; i < h; i++) row(x, y + i, w, c);
    };
    function stamp(x, y, art) {
      art.forEach((line, r) => Array.from(line).forEach((c, i) => {
        if (c !== '.') put(x + i, y + r, c);
      }));
    }
    function pencil(x0, y0, x1, y1, r, c) {
      const count = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= count; i++) {
        let x = Math.round(x0 + (x1 - x0) * i / count),
          y = Math.round(y0 + (y1 - y0) * i / count);
        box(x - Math.floor(r / 2), y - Math.floor(r / 2), r, r, c);
      }
    }
    const rear = view === 'back' || view === 'overhead',
      front = view === 'front',
      idle = !!standing;
    const load = idle ? 0 : dadanBodyY[index],
      hip = 32 + load;
    const shift = idle || rear || front ? 0 : 2,
      tuck = jumpRank / 3;
    const tuple = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * tuck));
    function leg(far) {
      let j = (index + (far ? 6 : 0)) % 12;
      let [kx, ky, ax, ay] = tuple(dadanLeg[j], far ? [-6, 4, -13, 1] : [8, 0, 10, 6]);
      const bx = 24 + (rear || front ? far ? -3 : 3 : far ? 1 : -1);
      let kneeX = bx + kx,
        kneeY = hip + ky,
        ankX = bx + ax,
        ankY = hip + ay;
      if (rear || front) {
        const h = Math.max(0, 13 - ay);
        kneeX = bx + (far ? -1 : 1) * Math.round(1 + h * .10);
        kneeY = hip + Math.round(7 - h * .36);
        ankX = bx + (far ? -1 : 1) * Math.round(.3 + h * .19);
        ankY = hip + Math.round(12 - h * .70);
      }
      if (idle) {
        kneeX = bx + (far ? -1 : 1);
        kneeY = hip + 6;
        ankX = bx + (far ? -2 : 2);
        ankY = 44;
      }
      // Keep the sole nailed to the paper from heel strike through toe roll.
      if (!idle && !tuck && j < 5) ankY = 44;
      const thick = far ? 'n' : 'g',
        edge = far ? 'j' : 'n';
      pencil(bx, hip - 1, kneeX, kneeY, 5, edge);
      pencil(bx, hip - 1, kneeX, kneeY, 3, thick);
      pencil(kneeX, kneeY, ankX, ankY, 4, edge);
      pencil(kneeX, kneeY, ankX, ankY, 2, thick);
      if (!far) {
        pencil(kneeX, kneeY, ankX, ankY - 2, 1, 'u');
      }
      const toe = rear || front ? 0 : 2;
      box(ankX - 2, ankY - 1, 4, 3, 'j');
      box(ankX - 2 + toe, ankY, 5, 2, 'j');
      row(ankX - 2 + toe, ankY + 1, far ? 3 : 5, far ? 'o' : 'w');
      put(ankX + toe + 1, ankY, 'u');
    }
    function arm(far) {
      const j = (index + (far ? 6 : 0)) % 12;
      const shoulderX = 24 + shift + (rear || front ? far ? -5 : 5 : far ? 3 : -3),
        sy = hip - 9;
      let [ex, ey, hx, hy] = tuple(dadanArm[j], far ? [6, 3, 12, -2] : [-7, 5, -10, 2]);
      if (rear || front) {
        const sign = far ? -1 : 1,
          swing = hx;
        ex = sign * (2 + Math.round((7 - swing) / 10));
        hx = sign * Math.round((7 - swing) / 3);
        ey = 4 + Math.round(swing / 6);
        hy = 6 + Math.round(swing / 2);
      }
      if (idle) {
        ex = (far ? -1 : 1) * 2;
        ey = 4;
        hx = ex;
        hy = 8;
      }
      if (!far && reachRank && !rear && !front) {
        const reach = reachRank / 4;
        ex = Math.round(ex + 6 * reach); ey = Math.round(ey - 4 * reach);
        hx = Math.round(hx + 12 * reach); hy = Math.round(hy - 9 * reach);
      }
      let elX = shoulderX + ex,
        elY = sy + ey,
        handX = shoulderX + hx,
        handY = sy + hy;
      pencil(shoulderX, sy, elX, elY, 4, far ? 'v' : 'b');
      pencil(shoulderX, sy - 1, elX, elY - 1, 3, far ? 'b' : 'p');
      pencil(elX, elY, handX, handY, 3, far ? 'v' : 'b');
      pencil(elX, elY - 1, handX, handY - 1, 2, far ? 'b' : 'p');
      box(handX - 1, handY - 1, 3, 3, far ? 't' : 's');
      row(handX - 1, handY - 1, 2, far ? 's' : 'f');
    }
    leg(true);
    leg(false);
    arm(true);
    // The running sweater lifts at the rear. The ribbed waistband and asymmetric collar stay legible.
    const torsoX = 24 + shift,
      ty = hip - 11;
    const torso = rear ? ['...bbbbbbbb...', '..bqqqqqqqqb..', '.bpapaaaaappb.', '.bppppppppppb.', 'bppppppppppppb', 'bppppppppppppb', 'bpppppppppappb', '.bppppppppapb.', '.bppppppppppb.', '..bbppppppbb..', '..vvbbbbbbvv..', '...vvvbbvvv...'] : ['...bsssstb....', '..bqqffqapb...', '.bqaqssqaapb..', '.bpaqbqapppb..', 'bppppvbppapppb', 'bppppbpppapppb', 'bbpppppppppppb', '.bppppppppppb.', '.bbpppppppabb.', '..bpppppppbb..', '..vvbbbbbbvv..', '...vvvbbvvv...'];
    stamp(torsoX - 7, ty, torso);
    if (!rear && !front && !idle) row(torsoX - 7, ty + 9, 3, 'b');
    arm(false);
    let hx = 24 + shift + (rear || front || idle ? 0 : 2),
      hy = hip - 27;
    if (view === 'overhead') {
      hy += 3;
    }
    stamp(hx - 10, hy, dadanHeads[rear ? 'back' : front ? 'front' : 'side']);
    if (!rear && !front) {
      // Little nose and an upturned mouth in profile.
      put(hx + 9, hy + 12, 's');
      put(hx + 9, hy + 11, 'f');
      row(hx + 3, hy + 14, 3, 'm');
      put(hx + 6, hy + 13, 'm');
    }
    if (front) {
      row(hx - 1, hy + 14, 3, 'm');
      put(hx + 2, hy + 13, 'm');
    }
    // A one-pixel dark contour follows hand-authored clusters without filtering or subpixel joints.
    const art = document.createElement('canvas');
    art.width = W;
    art.height = H;
    const ctx = art.getContext('2d');
    let image = ctx.createImageData(W, H);
    const rgb = Object.fromEntries(Object.entries(dadanPaint).map(([k, h]) => [k, [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]]));
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      let n = y * W + x,
        c = dots[n];
      if (!c && (dots[n - 1] || dots[n + 1] || dots[n - W] || dots[n + W])) c = 'k';
      if (c) {
        let col = rgb[c];
        image.data.set([col[0], col[1], col[2], 255], 4 * n);
      }
    }
    ctx.putImageData(image, 0, 0);
    dadanFrames.set(id, art);
    return art;
  }
  function runner(x, y, scale, phase, view = 'side', jump = 0, dir = 1, standing = false, reach = 0) {
    const index = standing ? 0 : Math.floor((phase - Math.floor(phase)) * 12) % 12;
    const image = dadanFrame(index, view, Math.max(0, Math.min(3, Math.round(3 * jump))), standing, Math.round(4 * reach));
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.scale(dir, 1);
    g.imageSmoothingEnabled = false;
    g.drawImage(image, -25 * scale, -47 * scale, 52 * scale, 50 * scale);
    g.restore();
  }
  function footShadow(x, y, size, h) {
    ellipse(x + 3, y + 1, size * (1 - .32 * h), Math.max(1.5, size * .17 * (1 - .35 * h)), h > .4 ? '#6b6964' : '#322c31');
  }
  return {
    g,
    W,
    H,
    ink,
    paper,
    white,
    lime,
    pink,
    cyan,
    orange,
    pi,
    limit,
    smo,
    ramp,
    lerp,
    path,
    poly,
    ellipse,
    text,
    rect,
    local,
    rng,
    paperGrain,
    cloud,
    hills,
    pine,
    factory,
    lake,
    star,
    runner,
    footShadow
  };
}
