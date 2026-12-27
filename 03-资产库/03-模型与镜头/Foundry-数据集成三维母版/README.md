# Foundry 数据集成三维母版

[生成场景](Blender/build_data_integration.py) · [生成机位](Blender/build_opening_camera.py) · [生成装配](Blender/build_cad_assembly.py)

仓库收录生成脚本和装配底片。以下其他底片、预览及 .blend 文件属于原工程，按需在本机重建。

源自 Foundry 全解第二期。Blender 工程保留板层、模块、材质、贴板走线、相机和独立装配部件。底片含可直接剪入下一期的 1080p 画面。建议复制整个目录到新一期后再改。

| 要什么 | 打开哪个文件 | 关键位置 |
| --- | --- | --- |
| 改层板、设备、路由和镜头 | 数据集成场景 | f28 轴测近景、f109 正投影剖面、f170 紫线接口 |
| 接装配镜头，转向数据源一侧 | 片头相机 | f55 是装配交接。总轨 f1–324，成片时间重映射记录在 [opening-fast-frames.json](opening-fast-frames.json) |
| 复用零件散开和归位 | CAD 装配 | f14 展开，f55 完成对位。编辑集合 `CAD assembly | independent parts` |
| 在 Remotion 上叠文字和源端标记 | [标题组件](ChapterTitle.tsx) · [定位采样](opening-source-points.json) | 采样属于本机位与 1920×1080 画幅，新机位重新投影 |

## 现成底片

[零件装配](1080p底片/opening-cad-assembly.mp4) · 开场运镜 · 模型及剖面

同一画幅为 1920×1080、24 fps。装配底片覆盖前 54 帧，开场运镜自第 55 帧接入。正文底片适合在 Remotion 中用固定帧分别取机位，Blender 源帧 f172、f243、f268 对应项目引用、排查和外部接法。源帧编号从 1 开始，MP4 索引从 0 开始。

爆炸峰值 · 三维全景 · 正投影剖面 · 下游接头 · 成片手机宽度检查

## 从源脚本重建

1. 如需改基础几何，在空 Blender 会话以文件方式运行 `Blender/build_data_integration.py`。脚本重建场景并保存到脚本所在目录，重跑需要 macOS 的 STHeiti Medium。现有 .blend 的模型文字已转为网格，打开时可直接使用。
2. 在生成的模型副本上用 `Blender/build_opening_camera.py` 生成专用相机工程，再在片头相机工程的副本上运行 `Blender/build_cad_assembly.py`。三个脚本按此顺序各跑一次，已有成品可以直接编辑。
3. 修改机位后先核对 f55 前后的投影，再导出 1080p、24 fps。短标题留在合成层。模型面板标签只写学习所需的字段和关系。教学示意、官方图和真实界面保留各自标识。

系列总矩阵原始工程 · 第二期制作说明 · 背景稳镜版成片
