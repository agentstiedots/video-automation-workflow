// 输入时间为秒。每个机位从 [x,y,z,目标x,目标y,目标z,垂直视角] 走到下一构图。
// 相邻镜头在下一段 start 硬切。end 到下一机位之间保持末帧。
export const factoryShots = [
  {start:0, end:2.73, from:[-7.55,2.54,-4.29,-4.95,1.02,.29,40], to:[-5.55,3.32,-5.37,-2.92,1.31,.29,37]},
  {start:2.73, end:5.18, from:[-2.88,2.77,-3.65,-.95,1.53,.15,35], to:[-2.02,3.14,-3.27,-.95,1.41,.15,31]},
  {start:5.18, end:8.49, from:[4.89,3.82,-4.76,.76,1.23,.19,39], to:[7.24,2.99,-3.70,5.91,1.23,.19,34]},
];

export function setCameraAt(camera, seconds, shots = factoryShots) {
  const shot = shots.findLast(s => s.start <= seconds) ?? shots[0];
  const {start, end, from, to} = shot;
  if (!(end > start) || from.length !== 7 || to.length !== 7) throw Error('请检查机位时长与构图参数');
  const u = Math.min(1, Math.max(0, (seconds - start) / (end - start)));
  const k = u*u*(3 - 2*u);
  const [x,y,z,tx,ty,tz,fov] = from.map((a,i) => (1-k)*a + k*to[i]);
  camera.position.set(x,y,z);
  camera.fov = fov;
  camera.lookAt(tx,ty,tz);
  camera.updateProjectionMatrix();
}
