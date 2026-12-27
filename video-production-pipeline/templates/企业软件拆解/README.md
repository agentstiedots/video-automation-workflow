# 刘大胆 · 企业软件拆解

[复制空白工作页](选题与分镜.md)　·　[上一期对照试验](../../episodes/liu-dadan-order-study/README.md)

## 这次最值得带走的三件事

**把结尾那句最有价值的判断，放到开头试一次。** 原稿先报客户数，观众还不知道该怎么看这个数字。成片先问“AI 来了，SAP 的日子怎么反倒越过越好了？”接着把下单、发货、采购、结账排到一起。到 00:22 才说“当企业把工作交给 AI 的时候，SAP 把 AI 也变成了自己的用户”。这时再进入六个案例，观众有了一件可以逐项判断的事。第六点以未来的用户收住，全片少了一轮复述。

**一句话先说透，一个动作给它作证。** “找到系统之间的缝隙，并消灭它。”这句话能成立，因为接下来真的能看见一张 PDF 在两家公司之间走了一趟，同样的内容被敲了两遍。换个产品，把能证明这句话的动作删掉。如果这句话放在哪家公司都成立，就再往下找一层。

**统一画面时，保留不同的动作。** 白灰桌面、蓝色部件、深色文字、同一方向的光足够让人看出是一部片。要表达重复就做两遍，要表达权限就换账号，讲复用时让同一个零件先后出现在两个场景。缩放一张完成页，观众仍然看不到事情是怎样发生的。

## 六段可回看的示范

以下按发布版计时。每一行都可以单独借用，点数取决于素材。

| 时段 | 想讲清楚 | 拍法 | 容易说过头的地方 |
|---|---|---|---|
| 00:35–01:08 | 重复劳动 | A 开单，PDF 到 B，再敲一次。第二遍键盘退下，换识别头，人留下一次确认。 | 实机和示意分清。课程用了不同订单，不能说从头跟拍同一笔。可对看同一单号的短片。 |
| 01:08–01:38 | 历史数据的价值 | 从法兰盘的孔数和外径切到旧目录，再看询价书里的条件如何命中一条物料。 | 实物是解释机制的模型，ABB 的产品目录和物料清单有单独资料。 |
| 01:38–01:55 | 如何从纠错中学习 | 把错位的“公司地址”贴回“收货地址”。紧接着给出实际学习选项，再看下一张单。 | 留作样本能给后续处理提供参考，不能保证永远零错。 |
| 01:55–02:20 | 权限 | 02:03 和 02:10 盯住工号 103266。只换账号，第二次查到人，续签记录消失。 | 展示的是特定演示结果。权限过滤的内部顺序用示意说明。 |
| 02:20–02:50 | 能力复用 | 把第一段的识别头拿回来。先读采购单号，再读付款金额和币种，最后展开 32 路。 | 复用识别能力不意味着不同客户或部门共享纠错数据。 |
| 02:50–03:19 | 给 AI 设计产品 | 一项任务先由员工发起，再换成获授权的助手。看清询问服务、递交任务和拿回编号三个动作。 | 授权和人审仍有位置。“未来最重要的用户之一”属于作者判断。 |

**本期的边界**　原题保留。案例解释 SAP 如何适应企业使用 AI 的变化。客户采用量、演示画面都不足以单独算出 AI 给利润贡献了多少。文案从产品切入，未作利润归因。

## 可以直接拿去用

### 同一套主视觉排三张封面

[封面排版脚本](cover.cjs) 接受一张原生 16∶9 居中主视觉、文件名前缀、三行短标题。主物件宜集中在画面中央约 55% 宽，两侧留出空白。可再传栏目名和透明人物 PNG。默认沿用 Foundry 首期人物母版。需要本机 Chrome、另装 Puppeteer 和思源黑体 Heavy。在视频剪辑根目录运行，下面的文件名替换成当期素材。

```sh
T=video-production-pipeline/templates/企业软件拆解
node "$T/cover.cjs" 居中主视觉.png 封面 '第一行' '第二行' '关键问题？'
```

本期使用的比例为 16∶9、4∶3、3∶4。4∶3 的问号原先快要碰到转盘，单独缩小并右移转盘解决。画面主体在一侧或有复杂背景时，先改脚本里的摆位。

### 声音跟着动作走

| 可直接拖入的 48 kHz 立体声音效 | 长度 | 用法 |
|---|---|---|
| [轻按](../../../03-资产库/04-配乐与音效/企业软件拟音/轻按.wav) | 167 毫秒 | 连续录入或轻触，第二次重复保留相同节奏 |
| [滑动](../../../03-资产库/04-配乐与音效/企业软件拟音/滑动.wav) | 410 毫秒 | 一张纸或一个部件移动，有位移才放 |
| [确认卡扣](../../../03-资产库/04-配乐与音效/企业软件拟音/确认卡扣.wav) | 178 毫秒 | 按钮到底、卡扣锁定时落声 |
| [长滑入](../../../03-资产库/04-配乐与音效/企业软件拟音/长滑入.wav) | 710 毫秒 | 整组装置入场，避开数字和人名 |

均来自本期本地合成的无音乐、无人声拟音。[原时码音效库](../../../03-资产库/04-配乐与音效/企业软件拟音/原时码音效库.flac) 为已有项目保留原采样位置，滑动在 41.69 秒，确认卡扣在 112.94 秒。单独使用时取上表短文件。

### 锁画后只改配乐

[混音脚本](mix.py) 需要等长、已对齐的两条立体声 WAV，分别是人声加拟音、已做好避让的纯音乐。不要再把带音乐的成片声轨当人声输入。以下命令沿用本期试听的 −1 dB 总线增益，单独降低配乐 3 dB。下一期按当期总线和试听结果决定数值。需要 FFmpeg、ffprobe、Python 和 SoundFile。

```sh
python3 video-production-pipeline/templates/企业软件拆解/mix.py 人声和拟音.wav 已避让配乐.wav \
  --music-db -3 --master-db -1 \
  --pair 带字幕原片.mp4 发布版.mp4 --pair 净画原片.mp4 无字幕.mp4
```

两版共用一次编码的 AAC。脚本比较视频包、时间戳和章节，拒绝覆盖已有成片。另需检查响度、完整解码并听片头、数字密集段、最后一句。本期使用已有曲目 Find the Rule A，重新安排了尾和弦。发布版实测 −16.0 LUFS、−2.3 dBTP。九段抽测中，音乐比试听低 2.995 至 3.008 dB，人声与拟音变化小于 0.01 dB。两版均 4,795 帧、七个章节。未做实体手机和耳机测试。

## 本期画面出处

从本期镜头表整理，保留原件入口便于核对。产品方公开资料与转载许可应分开确认。下列链接沿用制作时记录，本次未重新核验外链或取得额外授权。

- 开场与客户量　[SAP Learning 单据关系](https://learning.sap.com/courses/detailing-profitability-accounting-for-discrete-industries/analyzing-the-delivery-related-billing-in-margin-analysis_e828b5ef-de61-4f79-a252-07ec1ec61243)　[2024](https://news.sap.com/2024/06/ai-innovations-partnerships-sap-sapphire/)　[2025](https://news.sap.com/2025/06/sap-business-ai-business-value-innovation-partnerships/)
- 订单　[Serax 案例](https://news.sap.com/2025/05/serax-reduces-manual-work-sap-business-ai/)　[SAP Learning 自动提取](https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition-sales-automation-and-analytics/creating-sales-order-automatic-extraction-4x9-_b44326f7-365b-420d-93d2-56254443f4b9)
- 目录　[ABB 材料第 28 页](https://assets.dm.ux.sap.com/sap-user-groups/pdfs/260224_designing_ai_at_scale_data_and_ai_foundation_for_custom_ai_on_sap_btp.pdf#page=28)　[客户案例](https://www.sap.com/asset/dynamic/2025/08/d651b80d-1a7f-0010-bca6-c68f7e60039b.html)
- 纠错与复用　[即时学习](https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/part-4-how-s-4hana-cloud-public-edition-and-sap-document-ai-interact-at/ba-p/14528742)　[应用功能表](https://community.sap.com/t5/enterprise-resource-planning-blog-posts-by-sap/overview-s-4hana-cloud-public-edition-integration-with-sap-document-ai/ba-p/14528615/page/2)　[32 个流程](https://news.sap.com/2026/02/hasso-plattner-founders-award-finalists-scaling-innovation/)
- 权限与协作　[Joule 和 SuccessFactors](https://community.sap.com/t5/technology-blog-posts-by-sap/identity-propagation-from-joule-to-sap-successfactors/ba-p/14511457/page/2)　[代理网关](https://architecture.learning.sap.com/news/2026/10/27/a2a-agent-gateway-interoperability)　[SAP 历史](https://www.sap.com/about/company/history.html)
