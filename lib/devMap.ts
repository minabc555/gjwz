import * as D from './devTools';
import type { DevConfig } from './devTools';

export interface DevField {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select';
  default?: string;
  options?: { label: string; value: string }[];
}

/** 执行器：把动作 key 映射到具体函数 */
export const devRunners: Record<string, (input: string, extra: Record<string, string>) => string | Promise<string>> = {
  json2csharp: (i) => D.jsonToCSharp(JSON.parse(i)),
  json2java: (i) => D.jsonToJava(JSON.parse(i)),
  json2ts: (i) => D.jsonToTypescript(JSON.parse(i)),
  json2go: (i) => D.jsonToGo(JSON.parse(i)),
  json2xml: (i) => D.jsonToXml(JSON.parse(i)),
  xml2json: (i) => D.xmlToJson(i),
  json2csv: (i) => D.jsonToCsv(JSON.parse(i)),
  csv2json: (i) => D.csvToJson(i),
  json2table: (i) => D.jsonToHtmlTable(JSON.parse(i)),
  jsonFormat: (i) => D.formatJson(i),
  jsonMinify: (i) => D.minifyJson(i),
  htmlFormat: (i) => D.formatHtml(i),
  htmlMinify: (i) => D.minifyHtml(i),
  cssFormat: (i) => D.formatCss(i),
  jsFormat: (i) => D.formatJs(i),
  xmlFormat: (i) => D.formatXml(i),
  sqlFormat: (i) => D.formatSql(i),
  sqlMinify: (i) => D.minifySql(i),
  sqlQuotes: (i) => D.sqlToggleQuotes(i),
  htmlEscape: (i) => D.escapeHtml(i),
  htmlUnescape: (i) => D.unescapeHtml(i),
  html2js: (i) => D.htmlToJsString(i),
  html2str: (i) => D.htmlToBackslash(i),
  html2md: (i) => D.htmlToMarkdown(i),
  text2html: (i) => D.textToHtml(i),
  unicodeEncode: (i) => D.escapeUnicode(i),
  unicodeDecode: (i) => D.unescapeUnicode(i),
  chineseUnicode: (i) => D.chineseToUnicode(i),
  json2yaml: (i) => D.jsonToYaml(JSON.parse(i)),
  yaml2json: (i) => D.yamlToJson(i),
  toml2json: (i) => D.tomlToJson(i),
  json2toml: (i) => D.jsonToToml(JSON.parse(i)),
  jsConfuse: (i) => D.obfuscateJs(i),
  robots: (i) => D.robotsTxt(i.trim() || undefined),
  gitignore: (i, e) => D.gitignore(e.lang || i.trim() || 'node'),
  htpasswd: (i, e) => D.htpasswd(e.user || 'user', e.pass || i.trim()),
  htaccess2nginx: (i) => D.nginxFromHtaccess(i),
  metaTags: (i) => D.metaTags(i),
  urlCreate: (i, e) => D.urlBatch(e.prefix ?? i.trim(), Number(e.count || 10), e.suffix || ''),
  openParams: (i, e) => D.openParams(i.trim(), Number(e.width || 800), Number(e.height || 600)),
  redirect301: (i, e) => D.redirect301(e.from || '/old', e.to || '/new'),
  punycode: (i) => D.punycodeEncode(i.trim()),
  cronExplain: (i) => D.cronExplain(i),
  cronBuild: () => D.cronBuild(),
  regexTest: (i, e) => D.regexTest(e.pattern || '', i, e.flags || 'g'),
  xpathQuery: (i, e) => D.xpathQuery(i, e.expr || '//a'),
  magicBytes: (i) => {
    const bytes = i.trim().split(/[\s,]+/).filter(Boolean).map((x) => parseInt(x, 16)).filter((n) => !isNaN(n));
    if (!bytes.length) throw new Error('请输入十六进制字节，例如 FF D8 FF E0');
    return D.magicBytes(bytes);
  },
  viewSource: (i) => D.viewSource(i.trim()),
  textDiff: (i, e) => D.textDiff(e.a || '', e.b || ''),
  deserialize: (i) => {
    const t = i.trim();
    try {
      return JSON.stringify(JSON.parse(t), null, 2);
    } catch {
      const m = t.match(/(\w+)=(".*?"|\d+)/g);
      if (m) {
        const obj: any = {};
        for (const pair of m) {
          const kv = pair.match(/(\w+)=(.*)/)!;
          let v: any = kv[2];
          if (v.startsWith('"')) v = v.slice(1, -1);
          else if (/^\d+$/.test(v)) v = Number(v);
          obj[kv[1]] = v;
        }
        return JSON.stringify(obj, null, 2);
      }
      throw new Error('无法解析该序列化字符串');
    }
  },
  mermaid: (i) => i.trim(),
  jsxFromHtml: (i) => {
    const doc = new DOMParser().parseFromString(i, 'text/html');
    const toJsx = (node: Node, indent = ''): string => {
      if (node.nodeType === 3) {
        const t = (node.textContent || '').trim();
        return t ? `${indent}{${t}}\n` : '';
      }
      if (node.nodeType !== 1) return '';
      const el = node as Element;
      const attrs = Array.from(el.attributes)
        .map((a) => ` ${a.name}={${a.name.startsWith('on') ? `() => {}` : `"${a.value}"`}}`)
        .join('');
      const inner = Array.from(el.childNodes).map((c) => toJsx(c, indent + '  ')).join('');
      return `${indent}<${el.tagName.toLowerCase()}${attrs}>${inner ? `\n${inner}${indent}` : ''}</${el.tagName.toLowerCase()}>\n`;
    };
    return Array.from(doc.body.childNodes).map((n) => toJsx(n)).join('');
  },
  sql2pojo: (i) => {
    const m = i.match(/CREATE\s+TABLE\s+`?(\w+)`?\s*\(([\s\S]*)\)/i);
    if (!m) throw new Error('未找到 CREATE TABLE 语句');
    const className = m[1].charAt(0).toUpperCase() + m[1].slice(1);
    const cols = m[2].split(/\r?\n|,/).map((c) => c.trim()).filter((c) => c && !/^(PRIMARY|KEY|UNIQUE|INDEX|CONSTRAINT|FOREIGN)/i.test(c));
    const fields = cols.map((c) => {
      const parts = c.split(/\s+/).filter(Boolean);
      const name = parts[0].replace(/[`"]/g, '');
      let type = (parts[1] || 'varchar').toLowerCase();
      let jsType = 'String';
      if (/int/.test(type)) jsType = 'Integer';
      else if (/bigint/.test(type)) jsType = 'Long';
      else if (/decimal|numeric|float|double/.test(type)) jsType = 'BigDecimal';
      else if (/bool/.test(type)) jsType = 'Boolean';
      else if (/date|time/.test(type)) jsType = 'Date';
      return `    private ${jsType} ${name.charAt(0).toLowerCase() + name.slice(1)};`;
    });
    return `public class ${className} {\n${fields.join('\n')}\n}`;
  },
  urlParse: (i) => {
    try {
      const u = new URL(i.trim());
      return JSON.stringify({
        href: u.href, protocol: u.protocol, host: u.host, hostname: u.hostname,
        port: u.port, pathname: u.pathname, search: u.search, hash: u.hash,
        origin: u.origin, params: Object.fromEntries(u.searchParams.entries()),
      }, null, 2);
    } catch {
      throw new Error('网址格式无效');
    }
  },
  htmlFilter: (i) => {
    const doc = new DOMParser().parseFromString(i, 'text/html');
    doc.querySelectorAll('script, style, noscript, iframe').forEach((n) => n.remove());
    return doc.body.innerHTML.trim();
  },
  htmltscode: () => {
    const rows: string[][] = [];
    const push = (c: string, n: string, d: string) => rows.push([c, n, d]);
    push('&nbsp;', '不换行空格', '&');
    push('&amp;', '与号', '&');
    push('&lt;', '小于号', '<');
    push('&gt;', '大于号', '>');
    push('&quot;', '双引号', '"');
    push('&apos;', '单引号', "'");
    push('&copy;', '版权符号', '©');
    push('&reg;', '注册商标', '®');
    push('&trade;', '商标', '™');
    push('&hellip;', '省略号', '…');
    push('&mdash;', '破折号', '—');
    push('&ndash;', '短破折号', '–');
    push('&ldquo;', '左双引号', '“');
    push('&rdquo;', '右双引号', '”');
    push('&lsquo;', '左单引号', '‘');
    push('&rsquo;', '右单引号', '’');
    push('&laquo;', '左书名号', '«');
    push('&raquo;', '右书名号', '»');
    push('&middot;', '间隔号', '·');
    push('&bull;', '实心圆点', '•');
    push('&dagger;', '匕首', '†');
    push('&deg;', '度', '°');
    push('&plusmn;', '正负号', '±');
    push('&times;', '乘号', '×');
    push('&divide;', '除号', '÷');
    push('&deg;', '度', '°');
    push('&euro;', '欧元', '€');
    push('&pound;', '英镑', '£');
    push('&yen;', '人民币(HTML)', '¥');
    push('&cent;', '分', '¢');
    push('&sect;', '小节号', '§');
    push('&para;', '段落号', '¶');
    push('&larr;', '左箭头', '←');
    push('&uarr;', '上箭头', '↑');
    push('&rarr;', '右箭头', '→');
    push('&darr;', '下箭头', '↓');
    push('&harr;', '左右箭头', '↔');
    push('&infin;', '无穷大', '∞');
    push('&ne;', '不等于', '≠');
    push('&le;', '小于等于', '≤');
    push('&ge;', '大于等于', '≥');
    push('&alpha;', 'Alpha', 'α');
    push('&beta;', 'Beta', 'β');
    push('&pi;', 'Pi', 'π');
    push('&sigma;', 'Sigma', 'σ');
    push('&omega;', 'Omega', 'ω');
    push('&#x4e2d;', '中文(十六进制)', '中');
    return rows.map((r) => `${r[0]}\t${r[1]}\t${r[2]}`).join('\n');
  },
};

export const devMap: Record<string, DevConfig & { fields?: DevField[] }> = {
  json2csharp: { title: 'JSON 转 C#', intro: '把 JSON 结构生成 C# 实体类代码。', placeholder: '粘贴 JSON', actions: [{ label: '生成 C# 类', key: 'json2csharp' }] },
  json2java: { title: 'JSON 生成 Java 实体类', intro: '把 JSON 结构生成 Java 实体类代码。', placeholder: '粘贴 JSON', actions: [{ label: '生成 Java 类', key: 'json2java' }] },
  json2ts: { title: 'JSON 生成 TypeScript 类型', intro: '把 JSON 结构生成 TS interface。', placeholder: '粘贴 JSON', actions: [{ label: '生成 TS 类型', key: 'json2ts' }] },
  json2go: { title: 'JSON 生成 Go 结构体', intro: '把 JSON 结构生成 Go struct。', placeholder: '粘贴 JSON', actions: [{ label: '生成 Go 结构体', key: 'json2go' }] },
  json2xml: { title: 'JSON 转 XML', intro: 'JSON 与 XML 结构互转。', placeholder: '粘贴 JSON', actions: [{ label: 'JSON → XML', key: 'json2xml' }] },
  xml2json: { title: 'XML 转 JSON', intro: '把 XML 文档解析为 JSON。', placeholder: '粘贴 XML', actions: [{ label: 'XML → JSON', key: 'xml2json' }] },
  jsonexcel: { title: 'JSON 转 Excel/CSV', intro: '把 JSON 数组转成 CSV 表格与 HTML 表格。', placeholder: '粘贴 JSON 数组', actions: [{ label: '转 CSV', key: 'json2csv' }, { label: '转 HTML 表格', key: 'json2table' }] },
  csv2json: { title: 'CSV 转 JSON', intro: '把 CSV 表格转成 JSON。', placeholder: '粘贴 CSV', actions: [{ label: 'CSV → JSON', key: 'csv2json' }] },
  jsonzyyasuo: { title: 'JSON 压缩转义', intro: 'JSON 美化与压缩。', placeholder: '粘贴 JSON', actions: [{ label: '格式化', key: 'jsonFormat' }, { label: '压缩', key: 'jsonMinify' }] },
  tomlyaml: { title: 'TOML / YAML / JSON 转换', intro: 'TOML、YAML、JSON 三种配置格式互转。', placeholder: '粘贴 TOML / YAML / JSON', actions: [{ label: 'TOML → JSON', key: 'toml2json' }, { label: 'YAML → JSON', key: 'yaml2json' }, { label: 'JSON → YAML', key: 'json2yaml' }, { label: 'JSON → TOML', key: 'json2toml' }] },
  htmlescape: { title: 'HTML 转义工具', intro: 'HTML 实体与普通文本互转。', placeholder: '输入文本', actions: [{ label: '转义', key: 'htmlEscape' }, { label: '反转义', key: 'htmlUnescape' }] },
  html2js: { title: 'HTML 转 JS 字符串', intro: '把 HTML 转义成可直接放进 JS 字符串的内容。', placeholder: '粘贴 HTML', actions: [{ label: '转 JS 字符串', key: 'html2js' }, { label: '转反斜杠拼接', key: 'html2str' }] },
  html2jsx: { title: 'HTML 转 JSX', intro: '把 HTML 片段转换成 JSX 组件代码。', placeholder: '粘贴 HTML', actions: [{ label: '生成 JSX', key: 'jsxFromHtml' }] },
  html2markdown: { title: 'HTML / Markdown 互转', intro: 'HTML 转 Markdown，Markdown 转 HTML。', placeholder: '粘贴 HTML', actions: [{ label: 'HTML → Markdown', key: 'html2md' }, { label: '文本 → HTML', key: 'text2html' }] },
  htmlfilter: { title: 'Html 过滤', intro: '去掉 script / style 等标签，只留正文内容。', placeholder: '粘贴 HTML', actions: [{ label: '过滤', key: 'htmlFilter' }] },
  htmltscode: { title: 'HTML 特殊符号表', intro: '常用 HTML 实体与字符对照表。', noInput: true, actions: [{ label: '查看符号表', key: 'htmltscode' }] },
  htmlyasuo: { title: 'HTML 压缩', intro: '压缩 HTML 体积，去掉多余空白与注释。', placeholder: '粘贴 HTML', actions: [{ label: '压缩', key: 'htmlMinify' }, { label: '格式化', key: 'htmlFormat' }] },
  cssgeshihua: { title: 'CSS 格式化', intro: '整理 CSS 代码缩进与括号。', placeholder: '粘贴 CSS', actions: [{ label: '格式化', key: 'cssFormat' }] },
  htmljsgeshihua: { title: 'JS / HTML 格式化', intro: '整理 JS 与 HTML 代码结构。', placeholder: '粘贴代码', actions: [{ label: '格式化 JS', key: 'jsFormat' }, { label: '格式化 HTML', key: 'htmlFormat' }] },
  xmlgesihua: { title: 'XML 格式化 / 压缩', intro: 'XML 缩进格式化。', placeholder: '粘贴 XML', actions: [{ label: '格式化', key: 'xmlFormat' }] },
  sqlcompress: { title: 'SQL 压缩 / 格式化', intro: 'SQL 关键字换行与压缩。', placeholder: '粘贴 SQL', actions: [{ label: '格式化', key: 'sqlFormat' }, { label: '压缩', key: 'sqlMinify' }] },
  sqlappend: { title: 'SQL 追加或去除双引号', intro: '在单引号与双引号之间批量切换。', placeholder: '粘贴 SQL', actions: [{ label: '切换引号', key: 'sqlQuotes' }] },
  sql2pojo: { title: 'SQL 转 POJO 实体类', intro: '根据 CREATE TABLE 语句生成 Java 实体类。', placeholder: '粘贴 CREATE TABLE 语句', actions: [{ label: '生成实体类', key: 'sql2pojo' }] },
  deserialize: { title: '反序列化工具', intro: '把序列化字符串解析成 JSON 结构。', placeholder: '粘贴序列化字符串或 JSON', actions: [{ label: '反序列化', key: 'deserialize' }] },
  unicode_chinese: { title: 'UNICODE 与中文互转', intro: '中文与 Unicode 转义互转。', placeholder: '输入中文或 \\u 编码', actions: [{ label: '中文 → Unicode', key: 'unicodeEncode' }, { label: 'Unicode → 中文', key: 'unicodeDecode' }, { label: '中文 → 码点', key: 'chineseUnicode' }] },
  aescape: { title: 'Escape 加密 / UnEscape 解密', intro: 'JS 转义字符串互转。', placeholder: '输入内容', actions: [{ label: 'Escape 转义', key: 'htmlEscape' }, { label: 'UnEscape 还原', key: 'htmlUnescape' }] },
  jsconfusion: { title: 'JS 代码混淆', intro: '变量重命名 + 字符串转义的简易混淆。', placeholder: '粘贴 JS', actions: [{ label: '混淆代码', key: 'jsConfuse' }] },
  regex: { title: '正则测试工具', intro: '实时测试正则表达式匹配结果。', placeholder: '输入待匹配文本', fields: [{ key: 'pattern', label: '正则表达式', default: '\\w+' }, { key: 'flags', label: '修饰符', default: 'g' }], actions: [{ label: '测试匹配', key: 'regexTest' }] },
  xpath: { title: 'XPath 测试', intro: '在 HTML 中查找图片、链接等元素。', placeholder: '粘贴 HTML', fields: [{ key: 'expr', label: 'XPath 表达式', default: '//a' }], actions: [{ label: '执行 XPath', key: 'xpathQuery' }] },
  xpath2: { title: 'XPath 在线测试', intro: '在 HTML 中查找图片、链接等元素。', placeholder: '粘贴 HTML', fields: [{ key: 'expr', label: 'XPath 表达式', default: '//img' }], actions: [{ label: '执行 XPath', key: 'xpathQuery' }] },
  magicbytes: { title: 'MagicBytes 文件字节头', intro: '输入文件头十六进制判断文件类型。', placeholder: 'FF D8 FF E0 ...', actions: [{ label: '识别格式', key: 'magicBytes' }] },
  useragent: { title: 'User Agent 信息查看', intro: '查看当前浏览器的 UA 与常见平台 UA 列表。', noInput: true, actions: [{ label: '查看 UA', key: 'userAgentInfo' }] },
  robots: { title: 'robots.txt 生成器', intro: '生成规范的 robots.txt，可填入 sitemap 地址。', placeholder: 'https://example.com/sitemap.xml（可留空）', actions: [{ label: '生成 robots.txt', key: 'robots' }] },
  gitignore: { title: '.gitignore 生成器', intro: '按语言生成常用 .gitignore 规则。', fields: [{ key: 'lang', label: '项目类型', type: 'select', default: 'node', options: ['node', 'python', 'java', 'go', 'php', 'rust'].map((v) => ({ label: v, value: v })) }], actions: [{ label: '生成 .gitignore', key: 'gitignore' }] },
  htpasswds: { title: 'Htpasswd 生成器', intro: '生成 Apache htpasswd 配置行（请用 htpasswd 命令加密）。', fields: [{ key: 'user', label: '用户名', default: 'user' }, { key: 'pass', label: '密码', default: 'password' }], actions: [{ label: '生成', key: 'htpasswd' }] },
  htaccess2nginx: { title: '.htaccess 转 Nginx', intro: '把常用 .htaccess 规则转成 Nginx 配置。', placeholder: '粘贴 .htaccess 内容', actions: [{ label: '转换', key: 'htaccess2nginx' }] },
  mate: { title: 'Meta 标签生工具', intro: '一行一条「名称: 值」，生成完整 meta 标签。', placeholder: '标题: 我的网站\n描述: 网站描述', actions: [{ label: '生成 meta 标签', key: 'metaTags' }] },
  urlcreat: { title: '网址链接批量生成器', intro: '按前缀批量生成网址列表。', fields: [{ key: 'prefix', label: '前缀', default: 'https://example.com/page-' }, { key: 'suffix', label: '后缀', default: '' }, { key: 'count', label: '数量', type: 'number', default: '20' }], actions: [{ label: '批量生成', key: 'urlCreate' }] },
  openweb: { title: 'OPEN 参数生成器', intro: '生成 window.open 弹窗代码。', fields: [{ key: 'width', label: '宽度', type: 'number', default: '800' }, { key: 'height', label: '高度', type: 'number', default: '600' }], placeholder: 'https://example.com', actions: [{ label: '生成代码', key: 'openParams' }] },
  '301': { title: '网站 301 跳转代码生成', intro: '生成 Apache 与 Nginx 的 301 跳转配置。', fields: [{ key: 'from', label: '旧路径', default: '/old' }, { key: 'to', label: '新地址', default: '/new' }], actions: [{ label: '生成 301 代码', key: 'redirect301' }] },
  punycode1: { title: '多语种域名转码（Punycode）', intro: '把中文域名转成 Punycode 编码。', placeholder: '例子.中国', actions: [{ label: '转码', key: 'punycode' }] },
  cron: { title: 'Cron 表达式生成器', intro: '生成当前时间的 Cron 表达式并解释含义。', actions: [{ label: '生成当前 Cron', key: 'cronBuild' }, { label: '解释 Cron 表达式', key: 'cronExplain' }] },
  mermaidedit: { title: 'Mermaid 图表编辑器', intro: '编写 Mermaid 图表代码（支持 flowchart / sequence / gantt / mindmap）。', placeholder: 'graph TD\n  A[开始] --> B{判断}\n  B -->|是| C[完成]', actions: [{ label: '整理代码', key: 'mermaid' }] },
  viewsource: { title: '网页源代码查看', intro: '抓取网页源码（目标站点需允许跨域，否则无法读取）。', placeholder: 'https://example.com', actions: [{ label: '查看源码', key: 'viewSource' }] },
  urlparse: { title: 'URL 解析', intro: '拆解网址的协议、域名、路径与查询参数。', placeholder: 'https://example.com/path?a=1&b=2', actions: [{ label: '解析 URL', key: 'urlParse' }] },
  codecolor: { title: '代码着色', intro: '为代码片段生成带高亮标签的 HTML（浏览器端高亮库不可用时输出结构化转义）。', placeholder: '粘贴代码', actions: [{ label: '生成着色 HTML', key: 'codecolor' }] },
  htmldemo: { title: 'HTML 代码调试', intro: '格式化并预览 HTML 代码结构。', placeholder: '粘贴 HTML', actions: [{ label: '格式化', key: 'htmlFormat' }] },
  code2img: { title: '代码转图片', intro: '把代码渲染成图片（需在图片工具页使用）。', placeholder: '粘贴代码', actions: [{ label: '生成代码 HTML', key: 'codecolor' }] },
  'keybords-get': { title: '键盘按键值（keycode / ascii）', intro: '常见按键的 keyCode 与 ASCII 对照。', noInput: true, actions: [{ label: '查看按键表', key: 'keycodeTable' }] },
};

devRunners.userAgentInfo = () => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '（仅浏览器环境可用）';
  return [
    `当前浏览器 UA：\n${ua}`,
    '',
    '常见 UA 示例：',
    'Chrome (Windows): Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Safari (iPhone): Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    'Edge (Windows): Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',
  ].join('\n');
};

devRunners.codecolor = (i) => {
  const escaped = i.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<pre style="background:#0f172a;color:#e2e8f0;padding:16px;border-radius:8px;overflow:auto;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.6">\n${escaped}\n</pre>`;
};

devRunners.keycodeTable = () => {
  const rows: string[] = ['键名\tkeyCode\tASCII'];
  const table: [string, number, string][] = [
    ['Backspace', 8, ''], ['Tab', 9, '\\t'], ['Enter', 13, '\\n'], ['Shift', 16, ''], ['Ctrl', 17, ''], ['Alt', 18, ''],
    ['CapsLock', 20, ''], ['Esc', 27, ''], ['Space', 32, ' '], ['PageUp', 33, ''], ['PageDown', 34, ''], ['End', 35, ''], ['Home', 36, ''],
    ['ArrowLeft', 37, ''], ['ArrowUp', 38, ''], ['ArrowRight', 39, ''], ['ArrowDown', 40, ''], ['Insert', 45, ''], ['Delete', 46, ''],
    ['0-9', 48, '0-9'], ['A-Z', 65, 'A-Z'], ['F1-F12', 112, ''], ['NumLock', 144, ''],
  ];
  for (const [n, k, a] of table) rows.push(`${n}\t${k}\t${a}`);
  return rows.join('\n');
};

export function getDevConfig(slug: string) {
  return devMap[slug];
}

/* ============ 补充：已有 slug 的真实实现 ============ */

devRunners.baseConvert = (i, e) => D.baseConvert(i, Number(e.from || 10), Number(e.to || 16));
devRunners.hashText = (i, e) => D.hashText((e.algo as any) || 'SHA-256', i);
devRunners.morseEncode = (i) => D.morseEncode(i);
devRunners.morseDecode = (i) => D.morseDecode(i);
devRunners.ipToNumber = (i) => D.ipToNumber(i);
devRunners.numberToIp = (i) => D.numberToIp(i);
devRunners.randomPassword = (i, e) => D.randomPassword(Number(e.length || 16), e.upper !== '0', e.digit !== '0', e.symbol !== '0');
devRunners.csvToHtmlTable = (i) => D.csvToHtmlTable(i);

const BASE_OPTIONS = [2, 8, 10, 16].map((b) => ({ label: `${b} 进制`, value: String(b) }));

devMap.er = {
  title: '进制转换', intro: '二进制 / 八进制 / 十进制 / 十六进制互转。', placeholder: '输入数字，例如 255',
  fields: [
    { key: 'from', label: '源进制', type: 'select', default: '10', options: BASE_OPTIONS },
    { key: 'to', label: '目标进制', type: 'select', default: '16', options: BASE_OPTIONS },
  ],
  actions: [{ label: '转换', key: 'baseConvert' }],
};
devMap.hash = {
  title: '散列 / 哈希生成', intro: '生成 SHA-1 / SHA-256 / SHA-512 摘要（浏览器 Web Crypto）。', placeholder: '输入要计算哈希的文本',
  fields: [{ key: 'algo', label: '算法', type: 'select', default: 'SHA-256', options: ['MD5', 'SHA-1', 'SHA-256', 'SHA-512'].map((v) => ({ label: v, value: v })) }],
  actions: [{ label: '计算哈希', key: 'hashText' }],
};
devMap.mosi = {
  title: '摩斯密码转换', intro: '英文字母与数字的摩斯电码互转。', placeholder: '输入字母或摩斯电码',
  actions: [{ label: '文字 → 摩斯', key: 'morseEncode' }, { label: '摩斯 → 文字', key: 'morseDecode' }],
};
devMap.ip2number = {
  title: 'IP 转数字 / 数字转 IP', intro: 'IPv4 与十进制数字互转。', placeholder: '192.168.1.1',
  actions: [{ label: 'IP → 数字', key: 'ipToNumber' }, { label: '数字 → IP', key: 'numberToIp' }],
};
devMap.text2html = {
  title: '文本转 HTML', intro: '把纯文本按行转成 HTML 段落（自动转义特殊字符）。', placeholder: '输入文本',
  actions: [{ label: '生成 HTML', key: 'text2html' }],
};
devMap.csv2table = {
  title: 'CSV 转 HTML 表格', intro: '把 CSV 转成可直接粘贴进网页的 HTML 表格。', placeholder: '粘贴 CSV',
  actions: [{ label: '生成表格', key: 'csvToHtmlTable' }, { label: 'CSV → JSON', key: 'csv2json' }],
};
devMap.html2str = {
  title: 'HTML 转字符串（反斜杠拼接）', intro: '把 HTML 转义并用反斜杠拼接成字符串。', placeholder: '粘贴 HTML',
  actions: [{ label: '生成字符串', key: 'html2str' }],
};
devMap.textdiff = {
  title: '文本 / 代码差异对比', intro: '逐行比较两段文本，标出新增与删除。', rows: 12,
  fields: [{ key: 'a', label: '原文', type: 'text' }, { key: 'b', label: '对比文本', type: 'text' }],
  actions: [{ label: '对比差异', key: 'textDiff' }],
};
devMap.passwordgen = {
  title: '随机密码生成器', intro: '使用浏览器加密随机数生成高强度密码。', noInput: true,
  fields: [
    { key: 'length', label: '长度', type: 'number', default: '16' },
    { key: 'upper', label: '含大写字母', default: '1' },
    { key: 'digit', label: '含数字', default: '1' },
    { key: 'symbol', label: '含特殊符号', default: '1' },
  ],
  actions: [{ label: '生成密码', key: 'randomPassword' }],
};
