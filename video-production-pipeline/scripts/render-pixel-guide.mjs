import {readFileSync, writeFileSync} from 'node:fs';

const directory = new URL('../public/brand/pixel-guide-v3/', import.meta.url);
const {width, height, palette, poses} = JSON.parse(readFileSync(new URL('poses.json', directory), 'utf8'));

for (const [name, rows] of Object.entries(poses)) {
  if (rows.length !== height || rows.some(row => row.length !== width)) {
    throw new Error(`${name} 的像素格尺寸与母版尺寸不同`);
  }
  const layers = Object.fromEntries(Object.keys(palette).map(color => [color, []]));
  rows.forEach((row, y) => [...row].forEach((color, x) => {
    if (color === '.') return;
    if (!layers[color]) throw new Error(`${name} 含未声明颜色 ${color}`);
    layers[color].push(`M${x} ${y}h1v1h-1z`);
  }));
  const paths = Object.entries(layers)
    .filter(([, segments]) => segments.length)
    .map(([color, segments]) => `  <path fill="${palette[color]}" d="${segments.join(' ')}"/>`);
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">`,
    ...paths,
    '</svg>',
    '',
  ].join('\n');
  writeFileSync(new URL(`${name}.svg`, directory), svg);
}
