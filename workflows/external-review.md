# 视频评审

以完整叙事段为单位。评审由本机脚本和外部 Agent 承担。结果分别记录可量测的事实和模型基于画面的判断。

| 路径 | 输入与输出 | 怎么判 |
| --- | --- | --- |
| 本机脚本 | 两版 MP4、原始文件和可重跑的实验 | FFmpeg 核对解码、时长、画幅、帧率、帧数和音轨。事实回查原件、代码及实际输出。 |
| 外部多模态 Agent | 两版的匿名画面、同一评审题和时间码 | 新会话比较构图、动效与内容表达。每项给 A/B、持平或证据不足，并附可见依据。保留不同模型、不同展示顺序的判断。 |

构图看第一眼落点、主次、字阶与材质。动效看同一物件的状态变化、先后顺序与遮挡。表达先让评审说明画面呈现的因果，再判断证据是否支持结论。已发布的同类作品用于校准审美维度。抽帧能检查可见状态变化及关键帧遮挡，连续流畅度与音画配合需要相应的媒体输入。模型复述是表达诊断。 [The Motion Awards 的评审维度](https://2025.motionawards.com/faq/#judging) · [Google 动效原则](https://design.google/library/making-motion-meaningful)

## 程序入口

从工作区根目录运行。`prepare` 用本机 Node.js、FFmpeg 和 ffprobe。`judge` 默认直连 OpenAI Responses API，使用 `gpt-6.2-sol`、`high` 和 Standard，凭证读取 `OPENAI_API_KEY` 或项目 `.env`。已采用版作为基线，为新段落准备新的审片目录。Codex CLI 和 DeepSeek Harness 可作为另一个独立评审，显式写模型与引擎。 [GPT‑6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol)

```sh
node video-production-pipeline/scripts/review-pair.mjs prepare '路径/对照配置.json' '路径/新评审批次'
node video-production-pipeline/scripts/review-pair.mjs judge '路径/新评审批次' agent-01
node video-production-pipeline/scripts/review-pair.mjs report '路径/新评审批次'
```

`prepare` 接受相对配置文件的两版路径、递增的片段内秒数和整数 `agents`。`judge` 只发送匿名抽帧、题目和结构化答卷定义。`responses/<id>.json` 保存有效答卷和实测元数据。OpenAI API 的 `usage/` 另外按响应 ID 保留每次响应的计量，包含输入、缓存读写、输出、推理 token、毫秒和估计美元。即使该响应的答卷无法采用，已返回的计量也保留。估算基于 2026‑11‑24 的 Standard 公开费率，实际结算以账号账单为准。`report` 解盲并按评分轴汇总，也会显示待完成项。 [OpenAI API 定价](https://developers.openai.com/api/docs/pricing) · [缓存计价](https://developers.openai.com/api/docs/guides/prompt-caching)

04 的[评审批次](../output/harness2/06-review/04-named-final-review)对照同一动作时序的两版槽位回显。改动限定于末尾回执的信息与排版，采用同一音轨、时长和抽帧时间。
