const customerId = 'HJ-726';
const dealId = 'OP-57';
const noteKey = 'hengchuan.' + customerId + '.' + dealId + '.followups';
const followup = '周五发新版报价';
const person = '顾宁 · 质量总监';
const J = JSON.stringify;
const fields = pairs => pairs.map(([label,value])=>({label,value}));
const archive = fields([['客户编号',customerId],['商机编号',dealId],['行业','工业仪器'],['区域','华南'],['客户经理','宋青']]);
const status = fields([['决策人',person],['客户经理','宋青']]);
const activities = [
  {when:'11 月 28 日',title:'复测范围已确认',detail:'顾宁 · 请补充重复性测试'},
  {when:'11 月 19 日',title:'校准样件已寄出',detail:'宋青 · 已发两套校准件'}
];
const noteEvents = () => JSON.parse(localStorage.getItem(noteKey) || '[]');
const link = {id:dealId,label:'计量室改造',viewId:'deal',column:'关联商机',detail:'方案评审 · ¥460,000'};
const customer = {
  id:customerId,name:'海岬仪器',status:'方案评审',tone:'good',context:[...archive,...status.slice(0,1)],
  action:'和顾宁确认复测方案',next:{when:'12 月 4 日 14:00',owner:'宋青'},evidence:fields([['行业','工业仪器'],['区域','华南']]),trace:[],links:[link]
};
const deal = {id:dealId,name:link.label,status:'方案评审',tone:'good',context:fields([['客户',customer.name],['预计金额','¥460,000']]),action:'确认技术复测范围',evidence:[],trace:[]};
const directoryRows = [
  {id:customerId,name:customer.name,status:'方案评审',tone:'good',cells:['工业仪器','顾宁','宋青']},
  {id:'LX-802',name:'凌溪传感',status:'需求确认',tone:'neutral',cells:['传感器','陈竹','章茹']},
  {id:'DY-395',name:'东屿测控',status:'商务谈判',tone:'warning',cells:['测控设备','罗其','章茹']}
];
const columns = ['行业','主要联系人','客户经理'].map(label=>({label}));
const settings = {layout:'application',appearance:'light'};
function buildProgram(mode, directory) {
  const before = mode === 'before';
  const record = before ? {...customer,links:[{...link,viewId:'missing'}],activity:activities} :
    {...customer,activity:[...noteEvents(),...activities]};
  const views = directory ? "dir, main, deals" : "main, dir, deals";
  const tableRows = directoryRows.map(row=>({context:[],evidence:[],trace:[],action:'',...row}));
  const mainPanels = before ? '[oldFields, relations, next]' : '[next, history]';
  const asidePanels = before ? '[]' : '[tabs, summary]';
  return [
    'root = Page("衡川 CRM",'+J(before?'客户信息维护 / 基础字段':directory?'销售 / 客户目录':'销售 / 客户 / 客户详情')+',"workspace","marine",[shell])',
    'shell = WorkspaceShell(['+views+'],[],'+J(settings)+')',
    'main = {id:"customer",label:"客户详情",group:"销售工作区",content:[customerPage]}',
    'dir = {id:"directory",label:"客户目录",group:"销售工作区",content:[directoryTable]}',
    'deals = {id:"deal",label:"商机管理",group:"销售工作区",content:[dealPage]}',
    'customerPage = RecordDetailPage("客户档案",'+J(record)+','+J(status)+',{header:[identity,highlights],main:'+mainPanels+',aside:'+asidePanels+'})',
    'identity = RecordIdentity("account")',
    'highlights = RecordHighlights(["决策人","客户经理"])',
    'history = RecordActivityTimeline("最近沟通",3)',
    'oldFields = RecordFieldGroup("客户字段","context")',
    'archiveFields = RecordFieldGroup("档案详情","context")',
    'summary = RecordFieldGroup("客户概况","evidence")',
    'tabs = RecordPanelTabs([{label:"关联商机",content:[relations]},{label:"档案详情",content:[archiveFields]}])',
    'relations = RecordRelatedList("关联商机")',
    'next = RecordNextStep("下一步")',
    'directoryTable = BusinessTable("客户目录",'+J(columns)+','+J(tableRows)+',{id:"directory",entityLabel:"客户",pageList:true})',
    'dealPage = RecordDetailPage("销售商机",'+J(deal)+','+J(deal.context)+',{header:[dealIdentity,dealFields],main:[dealNext],aside:[]})',
    'dealIdentity = RecordIdentity("file")',
    'dealFields = RecordHighlights()',
    'dealNext = RecordNextStep("下一步")'
  ].join('\n');
}
