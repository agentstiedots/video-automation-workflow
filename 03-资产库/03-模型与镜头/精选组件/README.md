# 精选镜头

[播放原片选段](镜头库.html) · [分镜工作页](../../../video-production-pipeline/templates/企业软件拆解/选题与分镜.md) · [工作流](../../../01-工作流/README.md)

取用单个源文件，复制到当期工程。两个文件是快捷入口，复制时请取目标文件内容。这里保留动作规律，画幅、物件、字体、色彩和速度要根据新片重新设计。页内样片来自当时的真实成片或工作底片，不能当成这次提取代码的重渲结果。

## Assembly　零件分层归位

在 Blender 的新场景给每组零件创建没有父级的空物体作为枢轴，用保持世界变换的方式挂好子件。把 [assembly.py](assembly.py) 放进当期脚本目录。先选一个枢轴试拍。示例以世界坐标原点为归位点。

```python
from assembly import assemble
assemble(pivot, (0,0,0), (-2,1,3), (0,0,1), (0,0,.25), start=1, span=54, index=0, size=5)
```

把底座、板块、小件的相对尺寸分别设为 5、2、1，先大后小。改变 index 可错开落位时间。换模型要重新排展开位置、检查遮挡和相交。参考[原始装配与运镜](../Foundry-数据集成三维母版/README.md)，原始生成脚本会写工程，用副本。

## Follow　工件跟拍

把 [camera-track.mjs](camera-track.mjs) 导入使用 Three.js 透视相机的场景。每组构图的前 3 项是相机位置，中间 3 项是注视点，最后一项是垂直视角。镜头按起点秒数升序排列，时间不依赖浏览器速度。

```js
import {setCameraAt} from './camera-track.mjs';
const shots = [{start:0, end:2, from:[0,1,6,0,0,0,32], to:[2,1,4,1,0,0,38]}];
setCameraAt(camera, frame / fps, shots);
```

等工件交接完成再切下一个角度。检查主体在切点两侧的位置和运动方向。跟拍依赖自己给定的注视点，无法自动追踪任意目标。

## Occlusion　前景遮挡切

用 [occlusion.py](occlusion.py) 的 `occlude(before, after, foreground, progress, reverse=False)`。依赖 NumPy、OpenCV。三张图传入同尺寸 uint8 RGB 帧，前景取现场真实纹理。原片用岩壁，换题换近物。取 11 帧，逐帧传入两机位当下的画面和进度 i / 10。第 6 帧完全遮挡，水平反向时设 reverse=True。没有动机就保留硬切。旧脚本还包含峡谷专用裁切，已从这个函数剥离。

## Routing　数据沿路流转

复制 [Routing.tsx](Routing.tsx) 到 Remotion 工程，在父级 SVG 内传入路线和当前进度。以下是对位示例，换字段时根据实际字宽调整卡片。点位是卡片左上角，示例减半宽和半高使中心对上线头。

```tsx
import {Flow, Tile, pathPoint} from './Routing';
const points: [number, number][] = [[120,120],[520,120],[520,310]];
const p = Math.min(1, Math.max(0, frame / 36));
const [x,y] = pathPoint(points,p);
return <svg viewBox="0 0 800 450">
  <Flow points={points} color="#2457a4" amount={p}/>
  <Tile point={[x-99.5,y-30]} label="采购单" value="078"/>
</svg>;
```

同一时间优先跟一条记录。所有被删掉的值都要能追到真实筛选条件。原例见 [PipelinePlan](../管道积木/工程/PipelinePlan.tsx)。

## 留下和淘汰

- 把镜头与静止或硬切版并排，关掉解释性字幕。说不清主体、变化、结果，或撤掉运动仍同样清楚，就不推荐该动作。需要停读的字段必须在手机画幅仍看得清。
- 看原速和接点前后帧。检查接触、惯性、遮挡和视线连续。换一套原件，确认脱离原项目还能运行。样片和成片证据分开标明。
- F092 的默认样片在两张不同图之间切换，缺少真正经过镜头的物件。MotionEvidenceDock 原回执太小。MotionMetricTurn 和 MotionContactTrace 可作基础函数，单独翻数或描线不足以支撑一个镜头。以上均退出默认推荐。
- 新增时保留单个可运行文件、来源、样片及时码、可替换参数和失效条件。把记录加入[目录.js](目录.js)，在根目录运行 `node video-production-pipeline/scripts/find.mjs --all` 核验文件，再打开镜头库看原速。页面按 24 fps 逐帧查看，其他帧率需适配后再录入。只留下比现有拍法更有效或解决新问题的动作。
