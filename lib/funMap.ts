import type { FunConfig } from '@/components/tools/FunTool';

const FOOD = ['火锅', '烧烤', '麻辣烫', '沙县小吃', '兰州拉面', '黄焖鸡米饭', '炸鸡汉堡', '日料寿司', '烤肉拌饭', '螺蛳粉', '肠粉', '煎饼果子', '冒菜', '铁板烧', '酸菜鱼', '炒饭', '盖浇饭', '螺蛳粉', '水饺', '米粉'];
const ANSWERS = ['是', '不是', '当然', '也许', '先试试看', '现在就去', '再等等', '交给运气吧', '值得一试'];
const TRUTH = ['说一件你最近最开心的事', '你最想去的一个地方是哪里', '你手机里最常用的三个 App 是什么', '你做过最后悔的事是什么', '你最欣赏在场的哪个人，为什么', '如果只能保留一个爱好你会选什么', '你童年最大的梦想是什么'];
const DARING = ['模仿在场的一个人说话 30 秒', '做 10 个俯卧撑', '给大家表演一个才艺', '大声说出你的座右铭', '用最夸张的语气念一段广告词', '和右边的人交换一个秘密', '即兴唱一首歌', '对着镜头做一个表情'];
const MARTIAL = [
  '郭靖｜憨厚正直、重情重义，属于「刚正憨厚」型人格',
  '杨过｜机敏通透、痴情偏执，属于「智慧锋锐」型人格',
  '令狐冲｜洒脱不羁、不受拘束，属于「自由洒脱」型人格',
  '张无忌｜宽厚仁义、优柔果断，属于「侠义担当」型人格',
  '黄蓉｜聪慧无双、多才多艺，属于「才智双全」型人格',
  '小龙女｜清冷寡言、至情至性，属于「清冷深情」型人格',
  '乔峰｜义薄云天、豪气干云，属于「豪迈刚烈」型人格',
  '段誉｜痴情专一、书生气质，属于「文质彬彬」型人格',
  '林平之｜隐忍偏执、命运多舛，属于「隐忍执着」型人格',
  '东方不败｜刚柔并济、野心勃勃，属于「果决狠厉」型人格',
];
const HISTORY = [
  '1969｜阿波罗 11 号首次载人登月，人类首次踏上月球',
  '1991｜万维网（WWW）向公众开放，改变了整个互联网',
  '1978｜中国改革开放正式开启',
  '1983｜TCP/IP 成为 ARPANET 的标准协议',
  '2007｜第一代 iPhone 发布，智能手机时代开启',
  '1998｜Google 公司成立',
  '1991｜Linux 内核首个版本发布',
  '2020｜嫦娥五号完成月球采样返回',
  '1989｜万维网创始人提出「信息高速公路」构想',
  '1957｜第一颗人造卫星斯普特尼克 1 号发射成功',
];

export const funMap: Record<string, FunConfig> = {
  '2048': { kind: 'game2048', title: '2048', intro: '经典 2048 数字合成游戏，方向键操作。' },
  eatwhat: { kind: 'random', title: '今天吃什么？', intro: '不知道吃什么时，让它替你决定。', items: FOOD },
  daanbook: { kind: 'random', title: '答案之书', intro: '心中默念问题，翻开答案。', items: ANSWERS },
  zxh: { kind: 'random', title: '真心话大冒险', intro: '随机抽取真心话或大冒险题目。', items: [...TRUTH.map((t) => `真心话｜${t}`), ...DARING.map((d) => `大冒险｜${d}`)] },
  djs: { kind: 'countdown', title: '倒计时', intro: '设置目标时间，实时显示剩余天数与时分秒。' },
  chizi: { kind: 'ruler', title: '屏幕尺子', intro: '在屏幕上拖动测量像素距离。' },
  baiban: { kind: 'whiteboard', title: '白板', intro: '可书写的手绘白板，支持导出 PNG。' },
  led: { kind: 'marquee', title: '跑马灯 LED 滚动', intro: 'LED 跑马灯效果生成与实时预览。' },
  habitcard: { kind: 'habit', title: '习惯打卡卡', intro: '记录每日坚持的习惯，完成情况保存在本机。' },
  note: { kind: 'note', title: '在线笔记', intro: '简易记事本，内容保存在本机浏览器。' },
  award: { kind: 'award', title: '在线生成奖状', intro: '填写信息即可生成并下载奖状图片。' },
  jiajianfa: { kind: 'math', title: '加法减法练习题', intro: '按难度自动生成算术练习题并批改。' },
  today: { kind: 'random', title: '历史上的今天', intro: '随机抽一条历史上的今天。', items: HISTORY },
  bqb: { kind: 'emoji', title: '表情包', intro: '常用 Emoji 表情，点击即复制。' },
  hxw: { kind: 'fireword', title: '火星文翻译转换器', intro: '把中文转成形近字火星文。' },
  hxwfy: { kind: 'fireword', title: '火星文转换', intro: '把中文转成形近字火星文。' },
  adci: { kind: 'adcheck', title: '广告词检测', intro: '检测文案中的极限词与违规表述。' },
  myvip: {
    kind: 'template', title: '我的会员整理',
    intro: '把会员卡信息整理成一张可打印的表格。',
    fields: [
      { key: 'title', label: '标题' },
      { key: 'name', label: '姓名' },
      { key: 'card', label: '卡号' },
      { key: 'level', label: '会员等级', type: 'select', options: ['普通会员', '银卡', '金卡', '钻石卡'] },
      { key: 'date', label: '有效期' },
      { key: 'remark', label: '备注' },
    ],
    template: '会员信息表\n\n姓名：{{name}}\n卡号：{{card}}\n等级：{{level}}\n有效期：{{date}}\n备注：{{remark}}\n\n（制表人签字：　　　　　　　）',
  },
  wordjl: {
    kind: 'template', title: '个人简历模板',
    intro: '填写信息生成可打印的个人简历。',
    fields: [
      { key: 'title', label: '姓名' },
      { key: 'role', label: '求职意向' },
      { key: 'phone', label: '联系电话' },
      { key: 'email', label: '邮箱' },
      { key: 'edu', label: '教育背景' },
      { key: 'exp', label: '工作经历' },
      { key: 'skill', label: '专业技能' },
      { key: 'self', label: '自我评价' },
    ],
    template: '个人简历\n\n{{title}}\n求职意向：{{role}}\n联系电话：{{phone}}\n邮箱：{{email}}\n\n教育背景\n{{edu}}\n\n工作经历\n{{exp}}\n\n专业技能\n{{skill}}\n\n自我评价\n{{self}}',
  },
  wordht: {
    kind: 'template', title: '合同协议模板',
    intro: '生成一份简易合同协议文本（仅供模板参考）。',
    fields: [
      { key: 'title', label: '协议名称' },
      { key: 'a', label: '甲方' },
      { key: 'b', label: '乙方' },
      { key: 'subject', label: '合作内容' },
      { key: 'amount', label: '金额' },
      { key: 'date', label: '签订日期' },
    ],
    template: '{{title}}\n\n甲方（甲方）：{{a}}\n乙方（乙方）：{{b}}\n\n经双方友好协商，就 {{subject}} 达成如下协议：\n一、协议内容：{{subject}}\n二、协议金额：{{amount}}\n三、双方应遵守本协议约定，违约责任按相关法律法规执行。\n\n签订日期：{{date}}\n甲方（签字）：\n乙方（签字）：',
  },
  wordgzzj: {
    kind: 'template', title: '工作总结 Word 模板',
    intro: '按季度/年度生成工作总结文本。',
    fields: [
      { key: 'title', label: '标题' },
      { key: 'period', label: '周期' },
      { key: 'dept', label: '部门' },
      { key: 'done', label: '完成情况' },
      { key: 'plan', label: '下阶段计划' },
      { key: 'date', label: '日期' },
    ],
    template: '{{title}}\n\n部门：{{dept}}\n周期：{{period}}\n\n一、本期完成情况\n{{done}}\n\n二、存在的问题\n（请补充）\n\n三、下阶段计划\n{{plan}}\n\n撰写人：\n日期：{{date}}',
  },
  ppt: {
    kind: 'template', title: 'PPT 模板',
    intro: '生成一份可直接转换为 PPT 大纲的演示文稿脚本。',
    fields: [
      { key: 'title', label: '演示主题' },
      { key: 'author', label: '汇报人' },
      { key: 'point1', label: '要点一' },
      { key: 'point2', label: '要点二' },
      { key: 'point3', label: '要点三' },
      { key: 'end', label: '结尾语' },
    ],
    template: '封面\n标题：{{title}}\n汇报人：{{author}}\n\n第 1 页 背景\n第 2 页 {{point1}}\n第 3 页 {{point2}}\n第 4 页 {{point3}}\n\n结尾\n{{end}}',
  },
  excel: {
    kind: 'template', title: 'Excel 模板',
    intro: '生成一份可直接复制到 Excel 的表格模板（制表符分隔）。',
    fields: [
      { key: 'title', label: '表格名称' },
      { key: 'col1', label: '第一列名' },
      { key: 'col2', label: '第二列名' },
      { key: 'col3', label: '第三列名' },
    ],
    template: '{{col1}}\t{{col2}}\t{{col3}}\n\t\t\n\t\t\n\t\t\n\t\t\n（把以上内容复制到 Excel 单元格即可自动分列）',
  },
};

export function getFunConfig(slug: string): FunConfig | undefined {
  return funMap[slug];
}
