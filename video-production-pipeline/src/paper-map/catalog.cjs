// Index and sample inputs. Browser preview and CLI use this same catalog.
const paperMapCatalog = [
  {
    id: 'PaperTitleReveal', label: '开书与图谱同屏', episode: '本体与 README', source: '01 · 00:00.00',
    use: ['片头', '开书', '图谱', '标题', '进入正片'], seconds: 4.1,
    desc: '书页展开，点线图显影，角色沿纸面把注意力带到主题。',
    fields: 'title, subtitle, bookTitle, nodes, edges',
    sample: {
      title: '本体真的不如 README 吗？', bookTitle: 'README',
      nodes: [
        {id:'a',x:813,y:303,type:'dashboard',label:'销售看板'},
        {id:'b',x:1006,y:238,type:'order',label:'订单'},
        {id:'c',x:1121,y:353,type:'supplier',label:'供应商'},
      ],
      edges: [{from:'a',to:'b'},{from:'b',to:'c'}],
    },
  },
  {
    id: 'PaperLedgerFold', label: '同一单号展成多行再归并', episode: '本体与 README', source: '02 · 00:10.43',
    use: ['订单', '商品明细', '展开', '归并', '去重', '计数'], seconds: 6.2,
    desc: '让同一个编号贯穿多行，展平后看粒度，收拢后再给计数回执。',
    fields: 'title, subtitle, recordId, rows, rowCount, resultLabel, result',
    sample: {
      title:'一笔订单，几行商品', subtitle:'看板按商品记行，成交按订单计数',
      recordId:'订单 6 号', rows:['商品明细 1','商品明细 2','商品明细 3'],
      rowCount:'3 行', resultLabel:'按订单编号', result:'只算 1 笔',
    },
  },
  {
    id: 'PaperGraphTrace', label: '对象关系逐跳点亮', episode: '本体与 README', source: '03 / 05 · 01:00.80',
    use: ['对象', '图谱', '关系', '查询', '逐跳', '函数'], seconds: 5,
    desc: '保留背景关系，沿实际经过的具名边逐跳高亮，函数用独立标签。',
    fields: 'title, subtitle, nodes[{id,x,y,type,label}], edges[{from,to,label,active?,labelAt?}], action?',
    sample: {
      title:'本体图谱', subtitle:'Iris 销售业务', action:'数看板订单',
      nodes: [
        {id:'dashboard',x:195,y:344,type:'dashboard',label:'销售看板'},
        {id:'order',x:503,y:270,type:'order',label:'订单'},
        {id:'item',x:791,y:263,type:'item',label:'商品明细'},
        {id:'account',x:1040,y:332,type:'account',label:'客户账户'},
      ],
      edges: [
        {from:'dashboard',to:'order',label:'来源订单'},
        {from:'order',to:'item',label:'包含商品行',active:false},
        {from:'order',to:'account',label:'归属账户',active:false,labelAt:[786,311]},
      ],
    },
  },
  {
    id: 'PaperActionReceipt', label: '函数触发后吐出回执', episode: '本体与 README', source: '05 / 06 · 01:19.90',
    use: ['函数', '执行', '调用', '压印机', '回执', '触点'], seconds: 4.5,
    desc: '角色到位，动作签压下，实测结果从另一处纸面出现并停稳。',
    fields: 'title, subtitle, action, resultLabel, result, detail?',
    sample: {title:'调用后，看实际返回', subtitle:'销售看板订单去重', action:'数看板订单', resultLabel:'查询回执', result:'22 笔不同订单', detail:'计数单位为订单'},
  },
  {
    id: 'PaperParallelRuns', label: '同题双路并行回执', episode: '本体与 README', source: '07 · 01:41.50',
    use: ['Agent', '双路', '并行', '跑题', '对照', '回执'], seconds: 4.6,
    desc: '同一任务跑两组，纸卡各自执行，回执在各路完成后并排出现。',
    fields: 'title, commonInput, sharedAction?, resultLabel, lanes[{label,state,result}]',
    sample: {
      title:'同一套题，再跑一次', commonInput:'两组共用同一套函数', sharedAction:'同一套函数', resultLabel:'通过数',
      lanes:[{label:'按部门查 README',state:'同题运行',result:'40 / 40'},{label:'按关系查本体',state:'同题运行',result:'40 / 40'}],
    },
  },
  {
    id: 'PaperSharedRulers', label: '同零点纸尺对照', episode: '本体与 README', source: '07 · 01:56.98 后',
    use: ['Token', '用量', '量尺', '对照', '同一零点', '数据'], seconds: 4.8,
    desc: '两把纸尺按真实值共享零点和比例，明确标出单位与缩减幅度。',
    fields: 'title, subtitle, unit, precision?, values[{label,value}]',
    sample: {
      title:'每次调用的平均输入', subtitle:'同一套函数、两种检索方式', unit:'Token',
      values:[{label:'按部门查 README',value:2954.65},{label:'按关系查本体',value:1180}],
    },
  },
  {
    id: 'PaperRouteConvergence', label: '俯视转跟拍再拉回双路汇合', episode: '本体与 README', source: '10 · 02:40.23',
    use: ['路线', '供应商', '实体空间', '跟拍', '转场', '汇合', '故障'], seconds: 19,
    desc: '用原版摄影机跟跑进现场，拉回后同时展示共同地点、关系图和回执。',
    fields: 'title, start, graphStart?, vendors[2], site, receipt, execution?, finding, impact?, stopLabel?, startHint?, waypointHint?, siteHint?, receiptLabel?',
    file: 'paper-map/route-convergence.js',
    sample: {title:'追查供货路径',start:'ORION 产线',graphStart:'产线',vendors:['H 供应商','K 供应商'],site:'九号厂',startHint:'从产线编号出发',waypointHint:'第一跳 · 供应商',siteHint:'第二跳 · 获批加工厂',receipt:'4 条记录',execution:'模型调用  1 次',finding:'共同故障点',impact:'两路同时断供',stopLabel:'停产'},
  },
  {
    id: 'PaperEvidenceFocus', label: '放大实录中的原始字段', episode: '本体与 README', source: '04 · 00:47.67',
    use: ['实录', '原答', '证据', '裁切', '字段', '放大', '停读'], seconds: 4.2,
    desc: '把录屏或原始截图放到稳定读区，传入原素材像素坐标，加载后保持比例。',
    fields: 'title, subtitle, media?, crop?, sourceLabel?, exampleLabel?, lines?',
    sample: {title:'回到模型原答', subtitle:'用原件核对结果', exampleLabel:'样例排版 · 制作时接入实际实录', lines:['Iris 销售看板有多少笔不同成交？','22 笔不同订单']},
  },
  {
    id: 'PaperArchiveExpand', label: '目录膨胀，关键证据固定', episode: '本体与 README', source: '09 · 02:18.83',
    use: ['目录', '文档', '规模', '膨胀', '资料', '固定证据'], seconds: 4.6,
    desc: '让纸质目录向外长开，首尾数量来自输入，固定的证据在远端回执上出现。',
    fields: 'title, subtitle, beforeCount, afterCount, fixedLabel, fixed',
    sample: {title:'把资料目录扩大',subtitle:'同一条产线，核心供货关系固定',beforeCount:'35 张',afterCount:'755 张',fixedLabel:'保留核心关系',fixed:'同一组供货记录'},
  },
  {
    id: 'PaperEnvelopeSignoff', label: '信封展开到邮票落章', episode: '本体与 README', source: '14–15 · 04:00.83',
    use: ['片尾', '翻纸', '邮票', '签章', '信封', '资料'], seconds: 7,
    desc: '从所交付的几张纸转到签章，刘大胆落地完成最后一个动作。',
    fields: 'title, items[1–3], seal, name, signoff',
    sample:{title:'把这次实验交给你',items:['代码','测试题','模型原答'],seal:'验',name:'刘大胆',signoff:'下期见。'},
  },
  {
    id: 'PaperEvidenceCorrection', label: '原文高亮与错答核对', episode: 'Harness²', source: '00:00 起 · 合同错例',
    use: ['合同', '错答', '条款', '原文', '划掉', '核对'], seconds: 4.6,
    desc: '先看原文，再露出模型填值，最后标出错误并保留原件与判断的对应。',
    fields: 'title, subtitle, sourceLabel, quote, answerLabel, answer, finding',
    sample: {title:'AI 读合同，你敢照抄吗？',subtitle:'合同与实际模型答案',sourceLabel:'续约条款',quote:'自动顺延一年',answerLabel:'AI 回填的续约日',answer:'2027-01-01',finding:'续约日未明写'},
  },
  {
    id: 'PaperVerifiedHandoff', label: '按回执状态选中并交接规则', episode: 'Harness²', source: '01:00.95–01:04.93 · 工单规则',
    use: ['工单', '收件', '生效', '回执', '选中', '经验', '交接'], seconds: 4.8,
    desc: '同屏保留「收件」和「生效」两种状态，用选中的回执解释规则从哪里来。',
    fields: 'title, subtitle, records[{id,label,state}], selectedId, handoffLabel, rule, resultLabel, finding',
    sample: {
      title:'认一条真正生效的回执',subtitle:'同一工单，截止前',
      records:[{id:'R7',label:'回执 R7',state:'已生效'},{id:'R8',label:'回执 R8',state:'只收件'}],
      selectedId:'R7',handoffLabel:'可复用规则',rule:'只认生效回执',resultLabel:'核验结果',finding:'R7 实际生效',
    },
  },
];

if (typeof module === 'object' && module.exports) module.exports = paperMapCatalog;
