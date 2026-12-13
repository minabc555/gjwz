/** 打印纸 / 表格生成器映射：slug -> SheetConfig */
import type { SheetConfig } from '@/components/tools/PrintSheet';

export const printMap: Record<string, SheetConfig> = {
  // ---- 方格纸类 ----
  'txb_print': { kind: 'line', label: '每日听写本打印纸', rows: 20, cols: 1, note: '标准听写格式：每行一个词，左侧留出中文提示区。' },
  'ctj_print': { kind: 'line', label: '错题集打印纸', rows: 16, cols: 2, note: '两栏错题记录，左栏题目、右栏订正。' },
  'yhhy_print': { kind: 'practice', label: '英汉互译单词练习打印纸', rows: 20, cols: 1, note: '左栏英文、右栏中文，适合每日默写。' },
  'hyhy_print': { kind: 'practice', label: '汉英互译打印纸', rows: 20, cols: 1, note: '左栏中文、右栏英文。' },
  'yyb_print': { kind: 'line', label: '音乐本打印纸', rows: 22, cols: 5, note: '五线谱风格的空白记录纸。' },
  'dian_print': { kind: 'grid', label: '点阵格纸', rows: 20, cols: 20, cellStyle: 'dot', note: '点阵辅助书写，适合儿童练字与描红。' },
  'cao_print': { kind: 'line', label: '草稿纸打印纸', rows: 22, cols: 1, note: '普通横线草稿纸，可调行数。' },
  'cuotiji_print': { kind: 'grid', label: '错题集打印纸（方格）', rows: 12, cols: 10, cellStyle: 'square', note: '方格错题本，便于计算与誊写。' },
  'tianzige': { kind: 'grid', label: '田字格字贴生成器', rows: 14, cols: 14, cellStyle: 'tian', note: '标准田字格字帖，可调行列数后打印或导出。' },
  'tianpy_print': { kind: 'grid', label: '田字格拼音纸', rows: 14, cols: 14, cellStyle: 'tian', note: '标准田字格，用于拼音书写练习。' },
  'kbmzg_print': { kind: 'grid', label: '空白米字格', rows: 14, cols: 14, cellStyle: 'mi', note: '米字格辅助定位，适合硬笔书法临摹。' },
  'lzz_print': { kind: 'grid', label: '练字纸', rows: 14, cols: 14, cellStyle: 'tian', note: '田字格练字专用，可调行列。' },
  'kblx_print': { kind: 'grid', label: '控笔练习纸', rows: 12, cols: 12, cellStyle: 'square', note: '方格控笔训练，含辅助对角线参考。' },
  'yydcb_print': { kind: 'practice', label: '英语单词表', rows: 24, cols: 1, note: '英文+释义两栏，可打印整页。' },
  'rywsy_print': {
    kind: 'practice', label: '日语五十音练习纸', rows: 24, cols: 1,
    note: '左栏平假名、右栏片假名抄写练习，完整五十音表见下方对照表。',
    preset: [
      'あ / ア', 'い / イ', 'う / ウ', 'え / エ', 'お / オ',
      'か / カ', 'き / キ', 'く / ク', 'け / ケ', 'こ / コ',
      'さ / サ', 'し / シ', 'す / ス', 'せ / セ', 'そ / ソ',
      'た / タ', 'ち / チ', 'つ / ツ', 'て / テ', 'と / ト',
      'な / ナ', 'に / ニ', 'ぬ / ヌ', 'ね / ネ', 'の / ノ',
      'は / ハ', 'ひ / ヒ', 'ふ / フ', 'へ / ヘ', 'ほ / ホ',
      'ま / マ', 'み / ミ', 'む / ム', 'め / メ', 'も / モ',
      'や / ヤ', 'ゆ / ユ', 'よ / ヨ', 'ら / ラ', 'り / リ',
      'る / ル', 'れ / レ', 'ろ / ロ', 'わ / ワ',
    ],
  },
  'zwz_print': { kind: 'line', label: '作文纸', rows: 20, cols: 1, note: '标准作文格纸，每行 20 字左右。' },
  'msdjb_print': { kind: 'table', label: '面试等级表', tableRows: 10, headers: ['等级', '分数区间', '评价内容', '签字'] },
  'fxzq_print': { kind: 'table', label: '复习周期打印表', tableRows: 8, headers: ['科目', '复习日期', '完成情况', '备注'] },
  'kbkb_print': { kind: 'table', label: '空白课表', tableRows: 8, headers: ['时间', '星期一', '星期二', '星期三', '星期四', '星期五'] },
  'rili2023_print': { kind: 'calendar', label: `${new Date().getFullYear()}年日历`, note: '12 个月整年日历，A4 一页打印。' },
  'jfjl_print': { kind: 'table', label: '个人减肥体重数据记录表', tableRows: 14, headers: ['日期', '体重(kg)', '体脂率', '运动时长', '备注'] },
  'tzgzdk_print': { kind: 'table', label: '体重跟踪打卡表', tableRows: 14, headers: ['日期', '体重(kg)', '与目标差值', '是否达标'] },
  // ---- 标签类 ----
  'wifizhmm_print': { kind: 'label', label: 'WIFI 账号密码', labelCount: 12, labelSize: [220, 100], note: '贴在路由器上的小标签，含账号密码栏。' },
  'bjxmk_print': { kind: 'label', label: '班级姓名卡', labelCount: 12, labelSize: [200, 90], note: '班级姓名贴，尺寸可调。' },
  'szthmp_print': { kind: 'label', label: '数字贴号码牌', labelCount: 12, labelSize: [160, 80], note: '数字标签，用于分类编号。' },
  'splybq_print': { kind: 'label', label: '食品留样标签', labelCount: 8, labelSize: [260, 140], note: '餐饮留样记录标签，含日期与留样人。' },
  'twjbq_print': { kind: 'label', label: '调味剂标签', labelCount: 8, labelSize: [220, 120], note: '厨房调味品分装标签。' },
  // ---- 单据 / 证明类 ----
  'xygrz_print': { kind: 'card', label: '新员工入职申请表', fields: ['姓名', '性别', '身份证号', '部门 / 岗位', '入职日期', '联系电话', '紧急联系人'] },
  'rzsqb2_print': { kind: 'card', label: '入职申请表', fields: ['姓名', '性别', '出生日期', '身份证号码', '家庭住址', '联系电话', '学历', '期望岗位'] },
  'ygjb_print': { kind: 'card', label: '员工加班申请表', fields: ['姓名', '部门', '加班日期', '加班起止时间', '加班事由', '工作时长', '审批人'] },
  'syzm_print': { kind: 'card', label: '失业证明', fields: ['姓名', '身份证号码', '原工作单位', '失业时间', '失业原因', '经办人', '日期'] },
  'qjt_print': { kind: 'card', label: '请假条', fields: ['姓名', '部门', '请假类型', '请假起止时间', '请假事由', '批准人', '日期'] },
  'fybxd_print': { kind: 'card', label: '费用报销单', fields: ['报销人', '部门', '费用项目', '金额(元)', '事由', '审批人', '日期'] },
  'dxsshsj_print': { kind: 'card', label: '大学生社会实践报告表', fields: ['姓名', '学院 / 专业', '实践单位', '实践时间', '实践内容', '实践收获', '指导教师'] },
  'pkzm_print': { kind: 'card', label: '贫困证明', fields: ['姓名', '身份证号码', '家庭住址', '家庭经济情况', '建档立卡情况', '证明单位', '日期'] },
  'zdzm_print': { kind: 'card', label: '在读证明', fields: ['姓名', '身份证号码', '就读学校', '学院 / 专业', '年级 / 学号', '修业年限', '证明单位', '日期'] },
  'qysxzm_print': { kind: 'card', label: '企业实习证明', fields: ['学生姓名', '身份证号码', '所在学校', '实习岗位', '实习起止时间', '实习单位', '联系人', '日期'] },
};

export function getPrintConfig(slug: string): SheetConfig | undefined {
  return printMap[slug];
}
