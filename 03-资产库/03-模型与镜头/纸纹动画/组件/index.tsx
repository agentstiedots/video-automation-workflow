import React from 'react';
import {AbsoluteFill, Composition, Easing, interpolate, registerRoot, useCurrentFrame} from 'remotion';
import pencilGrain from './pencil-grain.png';

const fps = 30;
const cutFrame = 144;
const ink = '#4d3b31';
const rust = '#a84e36';
const teal = '#376b63';
const cream = '#f9ebcd';
const titleFont = '"Songti SC", "PingFang SC", serif';
const labelFont = '"PingFang SC", "Hiragino Sans GB", sans-serif';
const soft = Easing.bezier(0.33, 0.04, 0.28, 1);
const range = (frame: number, start: number, end: number, easing = soft) =>
  interpolate(frame, [start, end], [0, 1], {easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

type Point = [number, number];
const point = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;
const pathThrough = (points: Point[]) => points.map((p, i) => `${i ? 'L' : 'M'}${point(p)}`).join(' ');

function Materials() {
  return (
    <defs>
      <linearGradient id="wall" x2="0" y2="1">
        <stop stopColor="#f8edd9" />
        <stop offset="1" stopColor="#eddbb9" />
      </linearGradient>
      <linearGradient id="desk" x2="0" y2="1">
        <stop stopColor="#ecd1a9" />
        <stop offset="1" stopColor="#d7ac81" />
      </linearGradient>
      <linearGradient id="cover" x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#568279" />
        <stop offset="1" stopColor="#2c5753" />
      </linearGradient>
      <linearGradient id="leaf" x2="1" y2=".32">
        <stop stopColor="#e5ce9f" />
        <stop offset=".23" stopColor="#fff0d2" />
        <stop offset=".68" stopColor="#fff3d9" />
        <stop offset="1" stopColor="#efdab6" />
      </linearGradient>
      <linearGradient id="paperEdge" x2="0" y2="1">
        <stop stopColor="#f4e2bd" />
        <stop offset="1" stopColor="#cfae81" />
      </linearGradient>
      <linearGradient id="skin" x1="0" y1="0" x2=".85" y2="1">
        <stop stopColor="#f3cd9c" />
        <stop offset="1" stopColor="#d79871" />
      </linearGradient>
      <pattern id="paperGrain" width="72" height="84" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="#52786c" strokeLinecap="round">
          <path d="M8 3l1 50 M36 11l-1 68 M61 1l1 45" strokeWidth="2.6" opacity=".60" />
          <path d="M20 29v18 M48 51v29 M69 46v32" strokeWidth="1.7" opacity=".46" />
        </g>
      </pattern>
      <pattern id="hatch" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
        <path d="M1 0v11 M6 2v7" stroke="#5e4131" strokeWidth="1.45" opacity=".23" />
      </pattern>
      <radialGradient id="shade">
        <stop stopColor="#503629" stopOpacity=".36" />
        <stop offset="1" stopColor="#503629" stopOpacity="0" />
      </radialGradient>
      <filter id="softEdge" x="-.3" y="-.3" width="1.6" height="1.6">
        <feGaussianBlur stdDeviation="5" />
      </filter>
    </defs>
  );
}

function Note({x, y, children, color = ink, size = 48, opacity = 1}: {
  x: number; y: number; children: React.ReactNode; color?: string; size?: number; opacity?: number;
}) {
  return (
    <text x={x} y={y} textAnchor="middle" fill={color} opacity={opacity}
      fontFamily={labelFont} fontWeight="650" fontSize={size} letterSpacing="2">
      {children}
    </text>
  );
}

function Hand({x, y, mirror = false, rotation = 0, scale = 1}: {
  x: number; y: number; mirror?: boolean; rotation?: number; scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${mirror ? -scale : scale} ${scale})`}
      stroke={ink} strokeLinejoin="round" strokeLinecap="round">
      <path d="M187 -250 L251 -211 Q214 -149 152 -103 L102 -136Z" fill="#c77f61" strokeWidth="3.5" />
      <path d="M101 -146 Q137 -138 160 -103 L132 -77 Q108 -108 76 -119Z"
        fill="#edc48e" strokeWidth="3.4" />
      <path d="M76 -119 Q107 -116 132 -77 C121 -59 113 -50 95 -46
        L70 -40 Q61 -28 53 -15 Q45 -2 38 -5 Q31 -8 35 -21 L44 -41
        Q33 -37 26 -23 L16 -7 Q10 1 5 -3 Q0 -6 5 -18 L16 -43
        Q3 -28 -3 -9 Q-6 1 -12 0 Q-20 -3 -16 -14 Q-10 -37 3 -56
        Q-12 -45 -19 -30 Q-25 -23 -31 -29 Q-36 -37 -26 -53
        Q-13 -74 10 -88 Q3 -91 -9 -86 Q-24 -80 -31 -89 Q-36 -99 -20 -106
        Q9 -118 37 -113 Q55 -109 76 -119Z" fill="url(#skin)" strokeWidth="3.5" />
      <path d="M132 -77 Q112 -101 89 -103 M56 -62Q62 -71 71 -75
        M4 -56Q16 -68 24 -72 M23 -42Q30 -54 41 -60 M44 -41Q53 -51 62 -55"
        fill="none" strokeWidth="2" opacity=".62" />
      <path d="M97 -131Q127 -119 148 -94 M148 -151l22 18 M155 -162l22 18
        M165 -170l22 18 M173 -182l24 18 M185 -190l23 18"
        fill="none" strokeWidth="1.5" opacity=".42" />
      <path d="M-15 -8q3 -5 6 -4 M7 -11q3 -5 6 -4 M36 -15q3 -4 6 -3"
        fill="none" stroke="#ffe4bd" strokeWidth="2.3" opacity=".85" />
    </g>
  );
}

const samples = Array.from({length: 19}, (_, i) => i / 18);

function sheetPoint(side: number, u: number, depth: number, raise: number, layer: number): Point {
  const width = 286 * u - 68 * (raise / 163) * u * u;
  const height = 28 * Math.sin(Math.PI * u) + raise * (0.18 * u + 0.82 * u * u);
  return [
    side * width * (1 - depth * 0.19) - depth * 10 + side * layer * u,
    -depth * 221 - height * (1 - 0.12 * depth) - layer * 3.15,
  ];
}

function profile(side: number, depth: number, raise: number, layer: number) {
  return samples.map(u => sheetPoint(side, u, depth, raise, layer));
}

function leafShape(side: number, raise: number, layer: number) {
  return pathThrough([...profile(side, 0, raise, layer), ...profile(side, 1, raise, layer).reverse()]) + ' Z';
}

function Book({x, lift, note, noteOpacity}: {x: number; lift: number; note: string; noteOpacity: number}) {
  const sides = [-1, 1];
  const topRaise = (side: number) => side === 1 ? lift : 0;
  const layerCount = 5;
  const layer = layerCount - 1;
  return (
    <>
      <g transform={`translate(${x} 690)`} strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="0" cy="13" rx="325" ry="56" fill="url(#shade)" />
        <path d="M-312 2 Q-129 13 -10 5 Q175 8 312 3 L296 30 Q13 44 -306 27Z"
          fill="url(#hatch)" opacity=".61" />
        <path d="M-304 0L-256 -235 Q-101 -249 -10 -230 Q111 -249 247 -234 L305 0
          Q190 16 22 13 Q1 31 -24 14 Q-202 18 -304 0Z"
          fill="url(#cover)" stroke={ink} strokeWidth="5" />
        <path d="M-287 5 Q-119 18 -27 8 Q-3 27 23 8 Q165 17 286 5 M-285 -2L-244 -224
          M278 -7L239 -224" fill="none" stroke="#8ca394" strokeWidth="2" opacity=".65" />
        {sides.map(side => {
          const bed = leafShape(side, 0, 0);
          return (
            <g key={side}>
              <path d={bed} transform="translate(0 -4)" fill="url(#paperEdge)" stroke={ink} strokeWidth="3" />
              {Array.from({length: layerCount}, (_, i) => {
                // The top few leaves rise together. Each sheet stays attached at its gutter edge.
                const raise = topRaise(side) * (0.77 + 0.23 * i / layer);
                return <path key={i} d={leafShape(side, raise, i + 1)}
                  fill={i === layer ? 'url(#leaf)' : '#e7ca9b'} stroke={ink} strokeWidth={i === layer ? 3.3 : 2.15} />;
              })}
              <path d={pathThrough(profile(side, 0.048, topRaise(side), layer + 1))}
                fill="none" stroke="#9e7752" strokeWidth="1.5" opacity=".42" />
              {[0.24, 0.36, 0.46, 0.57, 0.67, 0.77].map((depth, i) => (
                <path key={depth} d={pathThrough(samples.slice(3, i === 2 ? 13 : 16).map(u =>
                  sheetPoint(side, u, depth, topRaise(side), layer + 1)))}
                  fill="none" stroke="#887758" strokeWidth={i % 2 ? 1.6 : 2} opacity={0.25} />
              ))}
            </g>
          );
        })}
        <path d="M-10 -235 Q-4 -165 -3 -105 L0 -16" fill="none" stroke={ink} strokeWidth="3.5" />
        <path d="M-18 -210 L-12 -131 M-20 -203 L-14 -159 M-13 -113 L-7 -47" fill="none"
          stroke="#79553a" strokeWidth="1.6" opacity=".63" />
        <path d="M-15 -88q11 2 14 -4 M-19 -150q8 5 12 -1" fill="none" stroke="#a66e4c" strokeWidth="2.7" />
      </g>
      <Note x={x} y={823} color={lift > 20 ? rust : teal} size={54} opacity={noteOpacity}>{note}</Note>
    </>
  );
}

function Opening({frame}: {frame: number}) {
  const release = range(frame, 31, 50, Easing.out(Easing.cubic));
  const retreat = range(frame, 33, 74, Easing.out(Easing.cubic));
  const handX = 346 * retreat;
  const handY = -166 * release - 158 * retreat;
  const responseFrame = frame - 40;
  const bounce = responseFrame > 0
    ? 147 * (1 - Math.exp(-responseFrame / 9.5) * Math.cos(responseFrame / 7.1))
    : 0;
  const label = range(frame, 67, 81);
  const preContact = Math.sin(range(frame, 4, 24) * Math.PI) * 3;
  return (
    <>
      <rect width="1600" height="900" fill="url(#wall)" />
      <rect y="410" width="1600" height="490" fill="url(#desk)" />
      <path d="M0 412 Q345 408 737 412 T1600 411 M0 420Q410 417 660 419"
        stroke="#9e7152" strokeWidth="2.2" opacity=".27" fill="none" />
      <path d="M-10 838Q140 821 255 835 M1238 839q175 -15 380 -5 M-12 794q88 -9 188 -6
        M1416 752q93 -13 203 -10 M17 459q112 -10 233 -2"
        stroke="#906143" strokeWidth="1.7" opacity=".3" fill="none" />
      <Book x={425} lift={0} note="左边摊开" noteOpacity={label} />
      <Book x={1175} lift={bounce} note="右边翘起" noteOpacity={label} />
      <g opacity={1 - release * .86}>
        <ellipse cx="217" cy={587 - release * 12} rx="45" ry="7" fill="#78563d" filter="url(#softEdge)" opacity=".55" />
        <ellipse cx="1389" cy={587 - release * 12} rx="45" ry="7" fill="#78563d" filter="url(#softEdge)" opacity=".55" />
      </g>
      <Hand x={210 - handX} y={592 + handY - preContact} mirror scale={1.22} rotation={11 + retreat * 19} />
      <Hand x={1390 + handX} y={592 + handY - preContact} scale={1.22} rotation={-11 - retreat * 19} />
      <g opacity={label}>
        <text x="800" y="169" textAnchor="middle" fill={ink} fontFamily={titleFont}
          fontSize="72" fontWeight="750" letterSpacing="5">同一刻松手</text>
        <path d="M723 198q62 -8 152 -3 M758 204q35 -4 83 -2" fill="none"
          stroke={rust} strokeWidth="3" strokeLinecap="round" opacity=".65" />
      </g>
      <text x="98" y="91" fill={ink} opacity=".64" fontFamily={labelFont}
        fontSize="25" letterSpacing="4">手绘示意</text>
    </>
  );
}

const templateWidth = 392;
const templateHeight = 254;
const panelX = [442, 1158];
const sheetY = 427;

function TemplateMark({active, opacity = 1}: {active: boolean; opacity?: number}) {
  const w = templateWidth / 2;
  const h = templateHeight / 2;
  return (
    <g stroke={rust} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={opacity}>
      <path d={`M${-w + 2} ${-h} L${w - 1} ${-h + 2} L${w} ${h - 1} L${-w} ${h}Z`}
        strokeWidth={active ? 7 : 4.4} />
      <path d={`M${-w + 7} ${-h - 5} L${w - 22} ${-h - 4} M${-w - 5} ${-h + 9}L${-w - 5} ${h - 5}`}
        strokeWidth="1.7" opacity=".45" />
      <path d={`M0 ${-h + 5}Q-3 -4 0 ${h - 5}`} strokeWidth="5" strokeDasharray="13 10" />
      <path d={`M${w - 32} ${-h + 3}h28v27`} strokeWidth="9" />
      {active && <circle r="5" fill={rust} stroke="none" />}
    </g>
  );
}

function Cutout({index, x, y, angle, pinnedAngle}: {
  index: number; x: number; y: number; angle: number; pinnedAngle: number;
}) {
  const id = `cutout-${index}`;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <clipPath id={id}>
        <rect x={-templateWidth / 2} y={-templateHeight / 2} width={templateWidth} height={templateHeight} rx="3" />
      </clipPath>
      <rect x={-templateWidth / 2 + 6} y={-templateHeight / 2 + 10}
        width={templateWidth} height={templateHeight} rx="4" fill="#634630" opacity=".22" />
      <g clipPath={`url(#${id})`}>
        <rect x="-204" y="-135" width="408" height="270" fill={cream} />
        <rect x="-380" y="-380" width="760" height="760" fill="url(#paperGrain)"
          transform={`rotate(${pinnedAngle})`} />
      </g>
      <rect x={-templateWidth / 2} y={-templateHeight / 2} width={templateWidth} height={templateHeight}
        rx="3" fill="none" stroke={ink} strokeWidth="3" />
      <path d="M0 -124Q-3 0 0 124" stroke={rust} strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Cutting({frame}: {frame: number}) {
  const turn = range(frame, 55, 105);
  const angle = 90 * turn;
  const reach = range(frame, 25, 53);
  const leave = range(frame, 107, 137);
  const move = range(frame, 146, 182);
  const align = range(frame, 190, 234);
  const labels = range(frame, 232, 246);
  const arrow = range(frame, 57, 74) * (1 - range(frame, 124, 139));
  const pencilLabel = 1 - range(frame, 141, 163);
  const paperFade = 1 - range(frame, 208, 239) * .88;
  const theta = angle * Math.PI / 180;
  const hx = panelX[1] + 194 * Math.cos(theta) + 122 * Math.sin(theta) + (1 - reach + leave) * 420;
  const hy = sheetY + 194 * Math.sin(theta) - 122 * Math.cos(theta) - (1 - reach + leave) * 25;
  return (
    <>
      <rect width="1600" height="900" fill="#e3bf96" />
      <path d="M0 76q465 -14 729 1t874 -5 M0 821q209 13 414 2t674 2t515 -11"
        fill="none" stroke="#997057" strokeWidth="2" opacity=".25" />
      <path d="M30 93q163 0 222 -5 M1006 97q436 5 599 -2 M53 850q148 4 326 -1 M1400 850l192 -10"
        fill="none" stroke="#8b6246" strokeWidth="1.7" opacity=".33" />
      <g opacity={paperFade}>
        <path d="M108 188Q570 184 897 189L1510 185L1508 686Q799 690 104 681Z"
          fill="#8a6243" opacity=".25" transform="translate(7 14)" />
        <path d="M108 188Q570 184 897 189L1510 185L1508 686Q799 690 104 681Z"
          fill="#faedd2" stroke={ink} strokeWidth="3.3" />
        <path d="M109 191Q571 187 895 192L1507 188L1505 683Q798 687 107 678Z"
          fill="url(#paperGrain)" opacity=".75" />
        {move > 0 && panelX.map((x, i) => (
          <g key={x} transform={`translate(${x} ${sheetY}) rotate(${i === 1 ? 90 : 0})`}>
            <rect x={-templateWidth / 2} y={-templateHeight / 2} width={templateWidth} height={templateHeight}
              rx="3" fill="#c99f77" stroke="#6f5745" strokeWidth="3.2" />
            <path d={`M${-templateWidth / 2 + 4} ${templateHeight / 2 - 4}h${templateWidth - 8}`}
              fill="none" stroke="#9a7454" strokeWidth="4" />
          </g>
        ))}
      </g>
      {move === 0 ? panelX.map((x, i) => (
        <g key={x} transform={`translate(${x} ${sheetY}) rotate(${i === 1 ? angle : 0})`}>
          <TemplateMark active={i === 1} />
        </g>
      )) : panelX.map((x, i) => (
        <Cutout key={x} index={i} x={x} y={sheetY + 116 * move}
          angle={i === 1 ? 90 * (1 - align) : 0} pinnedAngle={i === 1 ? -90 : 0} />
      ))}
      <g opacity={arrow} fill="none" stroke={rust} strokeWidth="6" strokeLinecap="round">
        <path d="M1177 211Q1281 216 1343 281Q1388 325 1399 407" strokeDasharray="10 11" />
        <path d="M1381 389l18 24 13 -27" />
      </g>
      <Note x={1327} y={226} size={56} color={rust} opacity={arrow}>90°</Note>
      {reach > 0.01 && leave < .995 &&
        <Hand x={hx} y={hy} rotation={-5 + 20 * turn} scale={.83} />}
      <text x="800" y="117" textAnchor="middle" fill={ink} fontFamily={titleFont} fontWeight="750"
        fontSize="71" letterSpacing="4">一张大纸，两种裁法</text>
      <g opacity={pencilLabel}>
        <path d="M166 224v41 M160 231l6 -8 7 8 M161 258l5 8 7 -8" stroke={teal}
          strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <text x="188" y="257" fill={teal} fontFamily={labelFont} fontWeight="640"
          fontSize="41">纸纹</text>
      </g>
      <Note x={panelX[0]} y={756} color={teal} opacity={labels} size={53}>纸纹沿着书脊</Note>
      <Note x={panelX[1]} y={756} color={rust} opacity={labels} size={53}>纸纹横过书脊</Note>
      <g opacity={labels}>
        <path d="M705 810h34" stroke={rust} strokeWidth="5" strokeLinecap="round" />
        <text x="757" y="822" fontFamily={labelFont} fontWeight="620" fontSize="39" fill={ink}>书脊折线</text>
      </g>
    </>
  );
}

function Proof() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#f5e8cc'}}>
      <svg viewBox="0 0 1600 900" width="100%" height="100%">
        <Materials />
        {frame < cutFrame ? <Opening frame={frame} /> : <Cutting frame={frame - cutFrame} />}
      </svg>
      <AbsoluteFill style={{
        backgroundImage: `url(${pencilGrain})`, backgroundSize: '260px 260px',
        mixBlendMode: 'multiply', opacity: .73, pointerEvents: 'none',
      }} />
    </AbsoluteFill>
  );
}

function Root() {
  return <Composition id="PaperGrainProof" component={Proof} width={1920} height={1080}
    durationInFrames={450} fps={fps} />;
}

registerRoot(Root);
