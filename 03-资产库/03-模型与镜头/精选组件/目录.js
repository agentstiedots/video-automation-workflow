// 样片用原镜头校验动作意图。更换数据、机位或前景后需重做试剪。
const shots = [
  {
    id:'Assembly', tool:'Blender', group:'动画', label:'零件分层归位',
    use:['装配','爆炸图','拆解','组合','架构','分层','三维','组装'],
    desc:'先看清零件的间距，再让底板、模块和小件依次落座。最后一件落下，观众才看清整体。',
    stop:'只想强调一个模块时，直接给局部。逐件飞入会分散注意力。',
    edit:'换枢轴、展开位置和装配顺序。尺寸决定谁先落位。',
    file:'assembly.py', ref:'../Foundry-数据集成三维母版/Blender/build_cad_assembly.py',
    video:'../Foundry-数据集成三维母版/1080p底片/opening-cad-assembly.mp4',
    from:0, to:2.29, poster:.52, note:'Foundry 02 · 观察第 14 帧的间距和第 55 帧的对位'
  },
  {
    id:'Follow', tool:'Three.js', group:'运镜', label:'镜头跟着工件走',
    use:['工件','接力','跟拍','跟随','横移','推进','追踪','交接','跟焦','流水线','3D','ThreeJS'],
    desc:'工件进站，镜头靠近操作点。完成装配后，视线跟着同一个工件移向出口。',
    stop:'工件太小、前后两镜运动方向相反，或静止更容易读清操作时，撤掉跟拍。',
    edit:'换每一段的时间、相机位置、注视点和视角。切点对齐交接动作。',
    file:'camera-track.mjs', ref:'../五种动画/源文件/quality-upgrade/factory/factory.js',
    video:'../五种动画/片段/05-工厂-飞剑装配出厂.mp4',
    from:0, to:8.5, poster:3.4, note:'工厂 · 2.73 秒靠近机械臂，5.18 秒转向出站'
  },
  {
    id:'Occlusion', tool:'OpenCV', group:'转场', label:'借前景换机位',
    use:['换场','遮挡','遮罩','转场','擦镜','场景','前景','穿门','切镜','Python'],
    desc:'岩壁从镜头前掠过。视线被完全挡住时切换机位，岩壁移开后，人物从另一侧飞出。',
    stop:'现场没有合适的近物，或运动方向接不上时就硬切。用虚构遮挡隐藏一次关键操作会误导观众。',
    edit:'换同一环境里的近景纹理、前后机位和移动方向。遮满时才换底片。',
    file:'occlusion.py', ref:'../五种动画/源文件/quality-upgrade/atlas/rock_wipe.py',
    video:'../五种动画/片段/01-Blender-御剑-穿门拉升.mp4',
    from:.65, to:3.85, poster:1.68, note:'穿门拉升 · 约 2.17 秒遮满，逐帧看遮挡边缘'
  },
  {
    id:'Routing', tool:'Remotion', group:'动效', label:'让数据沿原路移动',
    use:['路径','数据流','筛选','分流','汇合','数据','沿线','走线','流转','管道','传递','工单','SVG'],
    desc:'同一条读数经过设备和时间两次筛选。未命中的退出，留下的值沿线路进入结果区。',
    stop:'字段不能前后对应时不要连线。手机上读不出数值时，先减少同时移动的对象。',
    edit:'换 SVG 路径、字段和节拍。线头与读数共用一个进度，重画版面和字号。',
    file:'Routing.tsx', ref:'../管道积木/工程/PipelinePlan.tsx',
    video:'../管道积木/预览/05-管道画布-正视筛选.mp4',
    from:3.1, to:12.12, poster:6.55, note:'Foundry 03 · 看读数去向。这里只复用动作，原版小字要重新排'
  }
];
if (typeof module !== 'undefined') module.exports = shots;
