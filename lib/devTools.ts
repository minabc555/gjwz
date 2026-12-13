/**
 * 开发者工具函数库 —— 纯函数，被 DevTool 调用。
 * 全部在浏览器本地运行，不上传任何数据。
 */

export interface DevAction {
  label: string;
  key: string;
}

export interface DevConfig {
  title?: string;
  intro?: string;
  inputLabel?: string;
  outputLabel?: string;
  placeholder?: string;
  /** 无输入，直接生成结果 */
  noInput?: boolean;
  rows?: number;
  actions: DevAction[];
}

/* ============ 基础工具 ============ */

function safeParse(text: string): any {
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error('JSON 解析失败：' + (e as Error).message);
  }
}

function camel(s: string): string {
  return s.replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
}

function pascal(s: string): string {
  const c = camel(s);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

function snake(s: string): string {
  return s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[-\s]+/g, '_').toLowerCase();
}

function guessType(v: any): string {
  if (v === null) return 'Object';
  if (Array.isArray(v)) return 'Array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'double';
  if (typeof v === 'boolean') return 'boolean';
  return 'String';
}

/* ============ JSON → 代码 ============ */

export function jsonToJava(obj: any, className = 'Data'): string {
  const lines: string[] = [];
  const walk = (o: any, name: string, indent: string) => {
    const t = guessType(o);
    if (t === 'Object') {
      lines.push(`${indent}public static class ${pascal(name)} {`);
      for (const k of Object.keys(o)) walk(o[k], k, indent + '    ');
      lines.push(`${indent}}`);
    } else if (t === 'Array') {
      const inner = o[0];
      const it = guessType(inner);
      if (it === 'Object') {
        lines.push(`${indent}private List<${pascal(name)}Item> ${camel(name)};`);
        walk(inner, `${name}Item`, indent + '    ');
      } else {
        lines.push(`${indent}private List<${it}> ${camel(name)};`);
      }
    } else {
      lines.push(`${indent}private ${t === 'int' ? 'Integer' : t === 'double' ? 'Double' : t} ${camel(name)};`);
    }
  };
  if (Array.isArray(obj) && obj[0] && typeof obj[0] === 'object') {
    walk(obj[0], className, '');
  } else if (obj && typeof obj === 'object') {
    lines.push(`public class ${className} {`);
    for (const k of Object.keys(obj)) walk(obj[k], k, '    ');
    lines.push('}');
  } else {
    lines.push(`public class ${className} {\n    private Object value;\n}`);
  }
  return lines.join('\n');
}

export function jsonToCSharp(obj: any, className = 'Data'): string {
  const lines: string[] = [];
  const walk = (o: any, name: string, indent: string) => {
    const t = guessType(o);
    if (t === 'Object') {
      lines.push(`${indent}public class ${pascal(name)} {`);
      for (const k of Object.keys(o)) walk(o[k], k, indent + '    ');
      lines.push(`${indent}}`);
    } else if (t === 'Array') {
      const inner = o[0];
      const it = guessType(inner);
      if (it === 'Object') {
        lines.push(`${indent}public List<${pascal(name)}Item> ${camel(name)} { get; set; }`);
        walk(inner, `${name}Item`, indent + '    ');
      } else {
        lines.push(`${indent}public List<${it}> ${camel(name)} { get; set; }`);
      }
    } else {
      lines.push(`${indent}public ${t} ${pascal(name)} { get; set; }`);
    }
  };
  if (Array.isArray(obj) && obj[0] && typeof obj[0] === 'object') walk(obj[0], className, '');
  else if (obj && typeof obj === 'object') {
    lines.push(`public class ${className} {`);
    for (const k of Object.keys(obj)) walk(obj[k], k, '    ');
    lines.push('}');
  } else lines.push(`public class ${className} { public object Value { get; set; } }`);
  return lines.join('\n');
}

export function jsonToTypescript(obj: any, iface = 'Data'): string {
  const lines: string[] = [];
  const walk = (o: any, name: string, indent: string) => {
    const t = guessType(o);
    if (t === 'Object') {
      lines.push(`${indent}export interface ${pascal(name)} {`);
      for (const k of Object.keys(o)) walk(o[k], k, indent + '  ');
      lines.push(`${indent}}`);
    } else if (t === 'Array') {
      const inner = o[0];
      const it = guessType(inner);
      if (it === 'Object') {
        lines.push(`${indent}${camel(name)}: ${pascal(name)}Item[];`);
        walk(inner, `${name}Item`, indent + '  ');
      } else {
        lines.push(`${indent}${camel(name)}: ${it.toLowerCase()}[];`);
      }
    } else {
      lines.push(`${indent}${camel(name)}: ${t.toLowerCase()};`);
    }
  };
  if (Array.isArray(obj) && obj[0] && typeof obj[0] === 'object') walk(obj[0], iface, '');
  else if (obj && typeof obj === 'object') {
    lines.push(`export interface ${iface} {`);
    for (const k of Object.keys(obj)) walk(obj[k], k, '  ');
    lines.push('}');
  } else lines.push(`export type ${iface} = ${guessType(obj).toLowerCase()};`);
  return lines.join('\n');
}

export function jsonToGo(obj: any, structName = 'Data'): string {
  const lines: string[] = [];
  const walk = (o: any, name: string, indent: string) => {
    const t = guessType(o);
    if (t === 'Object') {
      lines.push(`${indent}type ${pascal(name)} struct {`);
      for (const k of Object.keys(o)) walk(o[k], k, indent + '\t');
      lines.push(`${indent}}`);
    } else if (t === 'Array') {
      const inner = o[0];
      const it = guessType(inner);
      if (it === 'Object') {
        lines.push(`${indent}${pascal(name)}Item []${pascal(name)} \`json:"${name}"\``);
        walk(inner, `${name}Item`, indent);
      } else {
        lines.push(`${indent}[]${it} \`json:"${name}"\``);
      }
    } else {
      const gt = t === 'int' ? 'int' : t === 'double' ? 'float64' : t === 'boolean' ? 'bool' : 'string';
      lines.push(`${indent}${pascal(name)} ${gt} \`json:"${name}"\``);
    }
  };
  if (Array.isArray(obj) && obj[0] && typeof obj[0] === 'object') walk(obj[0], structName, '');
  else if (obj && typeof obj === 'object') {
    lines.push(`type ${structName} struct {`);
    for (const k of Object.keys(obj)) walk(obj[k], k, '\t');
    lines.push('}');
  } else lines.push(`type ${structName} struct { Value string \`json:"value"\` }`);
  return lines.join('\n');
}

/* ============ JSON ↔ XML ============ */

export function jsonToXml(obj: any, rootName = 'root'): string {
  const build = (name: string, v: any): string => {
    if (Array.isArray(v)) {
      return v.map((item, i) => build(`${name}${i > 0 ? '' : ''}`, item)).join('');
    }
    if (v && typeof v === 'object') {
      const inner = Object.keys(v).map((k) => build(k, v[k])).join('');
      return `<${name}>${inner}</${name}>`;
    }
    return `<${name}>${escapeXml(v == null ? '' : String(v))}</${name}>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n${build(rootName, obj)}`;
}

export function xmlToJson(xml: string): string {
  const doc = new DOMParser().parseFromString(xml.trim(), 'application/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error('XML 解析失败：' + err.textContent?.slice(0, 80));
  const convert = (node: Element): any => {
    const kids = Array.from(node.children);
    if (kids.length === 0) return node.textContent || '';
    const obj: any = {};
    for (const kid of kids) {
      const val = convert(kid);
      if (obj[kid.tagName] === undefined) obj[kid.tagName] = val;
      else if (Array.isArray(obj[kid.tagName])) obj[kid.tagName].push(val);
      else obj[kid.tagName] = [obj[kid.tagName], val];
    }
    return obj;
  };
  return JSON.stringify(convert(doc.documentElement), null, 2);
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ============ JSON → CSV / 表格 ============ */

export function jsonToCsv(obj: any): string {
  const rows: any[] = Array.isArray(obj) ? obj : [obj];
  if (rows.length === 0) return '';
  const cols: string[] = [];
  for (const r of rows) if (r && typeof r === 'object') for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
  const cell = (v: any) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r?.[c])).join(','))].join('\n');
}

export function csvToJson(csv: string): string {
  const rows: string[][] = [];
  let cur = '';
  let row: string[] = [];
  let inQuote = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuote) {
      if (ch === '"') {
        if (csv[i + 1] === '"') { cur += '"'; i++; }
        else inQuote = false;
      } else cur += ch;
    } else if (ch === '"') inQuote = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  if (!rows.length) return '[]';
  const header = rows[0].map((h) => h.trim());
  const data = rows.slice(1).filter((r) => r.some((c) => c !== '')).map((r) => {
    const o: any = {};
    header.forEach((h, i) => {
      const v = r[i] ?? '';
      o[h] = /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v;
    });
    return o;
  });
  return JSON.stringify(data, null, 2);
}

export function jsonToHtmlTable(obj: any): string {
  const rows: any[] = Array.isArray(obj) ? obj : [obj];
  if (!rows.length) return '';
  const cols: string[] = [];
  for (const r of rows) if (r && typeof r === 'object') for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
  const head = `<thead><tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
  const body = rows
    .map((r) => `<tr>${cols.map((c) => `<td>${escapeHtml(r?.[c] == null ? '' : typeof r[c] === 'object' ? JSON.stringify(r[c]) : String(r[c]))}</td>`).join('')}</tr>`)
    .join('\n');
  return `<table border="1" cellspacing="0" cellpadding="4">\n${head}\n<tbody>\n${body}\n</tbody>\n</table>`;
}

/* ============ 格式化 ============ */

export function formatJson(text: string): string {
  return JSON.stringify(safeParse(text), null, 2);
}

export function minifyJson(text: string): string {
  return JSON.stringify(safeParse(text));
}

export function formatXml(text: string): string {
  const doc = new DOMParser().parseFromString(text.trim(), 'application/xml');
  const err = doc.querySelector('parsererror');
  if (err) throw new Error('XML 解析失败');
  const serialize = (node: Node, indent: string): string => {
    if (node.nodeType === 3) return node.textContent?.trim() || '';
    if (node.nodeType !== 1) return '';
    const el = node as Element;
    const kids = Array.from(el.childNodes).filter((n) => n.nodeType === 1 || (n.nodeType === 3 && (n.textContent || '').trim()));
    if (!kids.length) return `<${el.tagName} />`;
    const attrs = Array.from(el.attributes).map((a) => ` ${a.name}="${a.value}"`).join('');
    const inner = kids
      .map((k) => `${indent}  ${serialize(k, indent + '  ')}`)
      .join('\n');
    return `<${el.tagName}${attrs}>\n${inner}\n${indent}</${el.tagName}>`;
  };
  return serialize(doc.documentElement, '');
}

export function formatHtml(text: string): string {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const walk = (node: Node, depth: number): string => {
    const indent = '  '.repeat(depth);
    if (node.nodeType === 3) {
      const t = (node.textContent || '').trim();
      return t ? `${indent}${t}\n` : '';
    }
    if (node.nodeType !== 1) return '';
    const el = node as Element;
    const attrs = Array.from(el.attributes).map((a) => ` ${a.name}="${a.value}"`).join('');
    const void_ = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'];
    if (void_.includes(el.tagName)) return `${indent}<${el.tagName}${attrs} />\n`;
    const children = Array.from(el.childNodes);
    if (!children.length) return `${indent}<${el.tagName}${attrs}></${el.tagName}>\n`;
    const inner = children.map((c) => walk(c, depth + 1)).join('');
    return `${indent}<${el.tagName}${attrs}>\n${inner}${indent}</${el.tagName}>\n`;
  };
  return Array.from(doc.body.childNodes).map((n) => walk(n, 0)).join('');
}

export function minifyHtml(text: string): string {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  return doc.documentElement.outerHTML.replace(/\s{2,}/g, ' ').replace(/>\s+</g, '><').trim();
}

export function formatCss(text: string): string {
  return text
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}\n')
    .replace(/}/g, '}\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n');
}

export function formatJs(text: string): string {
  let out = '';
  let indent = 0;
  let inStr: string | null = null;
  const lines = text.replace(/\r/g, '').split('\n');
  for (const raw of lines) {
    let line = raw.trim();
    if (!line) { out += '\n'; continue; }
    if (inStr) {
      out += line + '\n';
      if (line.includes(inStr)) inStr = null;
      continue;
    }
    const m = line.match(/(['"`])/);
    if (m && (line.match(/'/g) || []).length % 2 === 1 && !/["'`]/.test(line.slice(1).replace(/\\./g, ''))) inStr = m[1];
    const opens = (line.match(/[{[(]/g) || []).length;
    const closes = (line.match(/[}\])]/g) || []).length;
    out += '  '.repeat(Math.max(0, indent)) + line + '\n';
    indent += opens - closes;
    if (indent < 0) indent = 0;
  }
  return out.trim();
}

export function formatSql(text: string): string {
  const keywords = ['SELECT', 'FROM', 'WHERE', 'INSERT INTO', 'UPDATE', 'SET', 'DELETE FROM', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'UNION ALL', 'VALUES', 'CREATE TABLE', 'ALTER TABLE', 'AND', 'OR'];
  let out = text.trim().replace(/\s+/g, ' ');
  for (const k of keywords) {
    out = out.replace(new RegExp(`\\s${k.replace(/ /g, '\\s+')}\\s`, 'gi'), `\n${k.toUpperCase()} `);
  }
  return out.replace(/,\s*/g, ',\n  ').replace(/\n\s*,/g, ',').trim();
}

export function minifySql(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/\s*([(),])\s*/g, '$1').trim();
}

export function sqlToggleQuotes(text: string): string {
  return text.replace(/"/g, '`').replace(/'/g, '"').replace(/`/g, "'");
}

/* ============ 转义 ============ */

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function unescapeHtml(text: string): string {
  return text
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

export function htmlToJsString(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, '\\n').replace(/`/g, '\\`');
}

export function htmlToBackslash(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, '\\n').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function escapeUnicode(text: string): string {
  return Array.from(text).map((c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`).join('');
}

export function unescapeUnicode(text: string): string {
  return text.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

export function chineseToUnicode(text: string): string {
  return Array.from(text).map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join(' ');
}

/* ============ HTML ↔ Markdown ============ */

export function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (node: Node): string => {
    if (node.nodeType === 3) return (node.textContent || '').replace(/\s+/g, ' ');
    if (node.nodeType !== 1) return '';
    const el = node as Element;
    const kids = () => Array.from(el.childNodes).map(walk).join('');
    switch (el.tagName) {
      case 'H1': return `\n# ${kids().trim()}\n`;
      case 'H2': return `\n## ${kids().trim()}\n`;
      case 'H3': return `\n### ${kids().trim()}\n`;
      case 'H4': return `\n#### ${kids().trim()}\n`;
      case 'H5': return `\n##### ${kids().trim()}\n`;
      case 'H6': return `\n###### ${kids().trim()}\n`;
      case 'P': return `\n${kids().trim()}\n`;
      case 'BR': return '\n';
      case 'STRONG': case 'B': return `**${kids()}**`;
      case 'EM': case 'I': return `*${kids()}*`;
      case 'CODE': return `\`${kids().trim()}\``;
      case 'PRE': return `\n\`\`\`\n${el.textContent?.trim()}\n\`\`\`\n`;
      case 'A': return `[${kids().trim()}](${el.getAttribute('href') || ''})`;
      case 'IMG': return `![${el.getAttribute('alt') || ''}](${el.getAttribute('src') || ''})`;
      case 'UL': case 'OL': return `\n${kids().trim()}\n`;
      case 'LI': return `- ${kids().trim()}\n`;
      case 'BLOCKQUOTE': return `\n> ${kids().trim()}\n`;
      case 'HR': return '\n---\n';
      case 'TABLE': return htmlTableToMarkdown(el);
      default: return kids();
    }
  };
  return Array.from(doc.body.childNodes).map(walk).join('').replace(/\n{3,}/g, '\n\n').trim();
}

function htmlTableToMarkdown(table: Element): string {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (!rows.length) return '';
  const cells = (tr: Element) => Array.from(tr.children).map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim());
  const head = cells(rows[0]);
  const sep = head.map(() => '---');
  const body = rows.slice(1).map(cells);
  return `\n| ${head.join(' | ')} |\n| ${sep.join(' | ')} |\n${body.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
}

export function textToHtml(text: string): string {
  const lines = text.split(/\r?\n/);
  return lines.map((l) => `<p>${escapeHtml(l) || '<br />'}</p>`).join('\n');
}

/* ============ YAML / TOML ============ */

export function jsonToYaml(obj: any, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (Array.isArray(obj)) {
    return obj.map((v) => {
      if (v && typeof v === 'object') {
        const inner = jsonToYaml(v, indent + 1);
        return `${pad}- ${inner.trimStart()}`;
      }
      return `${pad}- ${v}`;
    }).join('\n');
  }
  if (obj && typeof obj === 'object') {
    return Object.keys(obj)
      .map((k) => {
        const v = obj[k];
        if (v && typeof v === 'object') {
          const inner = jsonToYaml(v, indent + 1);
          return `${pad}${k}:\n${inner}`;
        }
        return `${pad}${k}: ${v === null ? 'null' : typeof v === 'string' ? `"${v}"` : v}`;
      })
      .join('\n');
  }
  return `${pad}${obj}`;
}

export function yamlToJson(yaml: string): string {
  const lines = yaml.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  let idx = 0;
  const parseBlock = (indent: number): any => {
    if (idx >= lines.length) return null;
    const line = lines[idx];
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed === '-') {
      const arr: any[] = [];
      while (idx < lines.length) {
        const l = lines[idx];
        if (l.length - l.trimStart().length !== indent) break;
        const t = l.trim();
        if (!t.startsWith('-')) break;
        const rest = t.slice(1).trim();
        idx++;
        if (!rest) {
          arr.push(parseBlock(indent + 2));
        } else if (/^[\w."'-]+\s*:/.test(rest)) {
          const obj: any = {};
          const m = rest.match(/^([^:]+):\s*(.*)$/)!;
          const key = m[1].trim();
          const val = m[2].trim();
          if (val) obj[key] = coerce(val);
          else obj[key] = parseBlock(indent + 2);
          while (idx < lines.length) {
            const nl = lines[idx];
            const ni = nl.length - nl.trimStart().length;
            if (ni <= indent) break;
            const nt = nl.trim();
            if (nt.startsWith('-')) break;
            const mm = nt.match(/^([^:]+):\s*(.*)$/)!;
            idx++;
            if (mm[2].trim()) obj[mm[1].trim()] = coerce(mm[2].trim());
            else obj[mm[1].trim()] = parseBlock(ni + 2);
          }
          arr.push(obj);
        } else {
          arr.push(coerce(rest));
        }
      }
      return arr;
    }
    const obj: any = {};
    while (idx < lines.length) {
      const l = lines[idx];
      const li = l.length - l.trimStart().length;
      if (li < indent) break;
      const t = l.trim();
      const m = t.match(/^([^:]+):\s*(.*)$/);
      if (!m) { idx++; continue; }
      idx++;
      const key = m[1].trim().replace(/^["']|["']$/g, '');
      const val = m[2].trim();
      if (val) obj[key] = coerce(val);
      else obj[key] = parseBlock(li + 2);
    }
    return obj;
  };
  function coerce(v: string): any {
    const s = v.replace(/^["']|["']$/g, '');
    if (s === 'true') return true;
    if (s === 'false') return false;
    if (s === 'null' || s === '~') return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
    return s;
  }
  return JSON.stringify(parseBlock(0), null, 2);
}

export function tomlToJson(toml: string): string {
  const obj: any = {};
  let section = obj;
  for (const raw of toml.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const sec = line.match(/^\[(.+)\]$/);
    if (sec) {
      section = obj;
      for (const part of sec[1].split('.')) {
        section[part] = section[part] || {};
        section = section[part];
      }
      continue;
    }
    const kv = line.match(/^([\w.-]+)\s*=\s*(.+)$/);
    if (!kv) continue;
    const key = kv[1].replace(/^["']|["']$/g, '');
    let val: any = kv[2].trim().replace(/,$/, '');
    if (/^".*"$/.test(val) || /^'.*'$/.test(val)) val = val.slice(1, -1);
    else if (val === 'true') val = true;
    else if (val === 'false') val = false;
    else if (/^-?\d+(\.\d+)?$/.test(val)) val = Number(val);
    else if (val.startsWith('[')) {
      try { val = JSON.parse(val.replace(/'/g, '"')); } catch { val = val.slice(1, -1).split(',').map((x: string) => x.trim().replace(/^["']|["']$/g, '')); }
    }
    section[key] = val;
  }
  return JSON.stringify(obj, null, 2);
}

export function jsonToToml(obj: any): string {
  const lines: string[] = [];
  const simple = (v: any) => (typeof v === 'string' ? `"${v.replace(/"/g, '\\"')}"` : typeof v === 'boolean' || typeof v === 'number' ? v : JSON.stringify(v));
  for (const [k, v] of Object.entries(obj || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      lines.push(`[${k}]`);
      for (const [k2, v2] of Object.entries(v)) lines.push(`${k2} = ${simple(v2)}`);
      lines.push('');
    } else {
      lines.push(`${k} = ${Array.isArray(v) ? `[${v.map(simple).join(', ')}]` : simple(v)}`);
    }
  }
  return lines.join('\n');
}

/* ============ 混淆 / 编码 ============ */

export function obfuscateJs(text: string): string {
  const names = ['_0x1a2b', '_0x4c3d', '_0x9f8e', '_0x77b1', '_0x2d5a'];
  let i = 0;
  const replaced = text.replace(/\b(const|let|var|function)\s+([A-Za-z_$][\w$]*)/g, (_, kw, name) => {
    if (name.length < 2) return `${kw} ${name}`;
    const alias = names[i++ % names.length] + (i > names.length ? i : '');
    return `${kw} ${alias}`;
  });
  const encoded = replaced.replace(/'([^'\\]*)'/g, (_, s) => '"\\x' + Array.from(s as string).map((c: string) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('\\x') + '"');
  return `/* 简易混淆：变量重命名 + 字符串转义 */\n${encoded}`;
}

/* ============ 生成器 ============ */

export function robotsTxt(sitemap?: string): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /*?sessionid=',
    '',
    'User-agent: Baiduspider',
    'Allow: /',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    sitemap ? `Sitemap: ${sitemap}` : '',
    '',
  ].join('\n');
}

export function gitignore(lang: string): string {
  const base = `# 依赖
node_modules/
dist/
build/
vendor/

# 环境变量
.env
.env.local
.env.*.local

# 日志
logs/
*.log
npm-debug.log*
yarn-error.log*

# 编辑器
.idea/
.vscode/
*.swp
.DS_Store

# 缓存
.cache/
.temp/
coverage/
*.tsbuildinfo`;
  const extra: Record<string, string> = {
    node: '\n# Node\n.npm/\n.pnpm-store/\nyarn.lock\npackage-lock.json',
    python: '\n# Python\n__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/\n*.egg-info/',
    java: '\n# Java\n*.class\ntarget/\n*.jar\n.gradle/',
    go: '\n# Go\n*.exe\n*.test\nvendor/',
    php: '\n# PHP\nvendor/\n*.log',
    rust: '\n# Rust\ntarget/\nCargo.lock',
  };
  return base + (extra[lang] || '');
}

export function htpasswd(user: string, pass: string): string {
  // Apache 支持的 MD5（apr1）格式需要加盐，这里给出 bcrypt 不支持时的明文 + sha1 说明
  return `${user}:${pass}\n# 生成后请用 htpasswd 命令加密：htpasswd -nbB 用户名 密码`;
}

export function nginxFromHtaccess(text: string): string {
  const out: string[] = ['# 由 .htaccess 转换（手动核对后再使用）', 'server {'];
  const rules = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  for (const rule of rules) {
    const rewrite = rule.match(/^RewriteRule\s+(\S+)\s+(\S+)\s*(\[(\w+)\])?/i);
    if (rewrite) {
      out.push(`    location ${rewrite[1]} {`);
      out.push(`        rewrite ${rewrite[1]} ${rewrite[2]} ${rewrite[4] ? rewrite[4].toLowerCase() : 'last'};`);
      out.push('    }');
      continue;
    }
    const redirect = rule.match(/^Redirect\s+(\d+)\s+(\S+)/i);
    if (redirect) {
      out.push(`    location ${redirect[2]} {`);
      out.push(`        return ${redirect[1]} ${redirect[2]};`);
      out.push('    }');
      continue;
    }
    const deny = rule.match(/^Deny\s+from\s+(\S+)/i);
    if (deny) {
      out.push(`    deny ${deny[1]};`);
      continue;
    }
    const auth = rule.match(/^AuthUserFile\s+(\S+)/i);
    if (auth) {
      out.push(`    auth_basic "Restricted";`);
      out.push(`    auth_basic_user_file ${auth[1]};`);
      continue;
    }
    out.push(`    # ${rule}`);
  }
  out.push('}');
  return out.join('\n');
}

export function metaTags(info: string): string {
  const lines = info.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const map: Record<string, string> = {};
  for (const l of lines) {
    const m = l.match(/^([^:：]+)\s*[:：]\s*(.*)$/);
    if (m) map[m[1].trim()] = m[2].trim();
  }
  const out: string[] = [];
  const title = map['标题'] || map['title'];
  const desc = map['描述'] || map['description'];
  const keywords = map['关键词'] || map['keywords'];
  const author = map['作者'] || map['author'];
  const image = map['图片'] || map['image'];
  const url = map['网址'] || map['url'];
  if (title) out.push(`<title>${title}</title>`);
  if (desc) out.push(`<meta name="description" content="${desc}" />`);
  if (keywords) out.push(`<meta name="keywords" content="${keywords}" />`);
  if (author) out.push(`<meta name="author" content="${author}" />`);
  out.push('<meta name="viewport" content="width=device-width, initial-scale=1" />');
  if (title) out.push(`<meta property="og:title" content="${title}" />`);
  if (desc) out.push(`<meta property="og:description" content="${desc}" />`);
  if (url) out.push(`<meta property="og:url" content="${url}" />`);
  if (image) out.push(`<meta property="og:image" content="${image}" />`);
  out.push('<meta property="og:type" content="website" />');
  out.push('<meta name="twitter:card" content="summary_large_image" />');
  return out.join('\n');
}

export function urlBatch(prefix: string, count: number, suffix = ''): string {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) out.push(`${prefix}${i}${suffix}`);
  return out.join('\n');
}

export function openParams(url: string, width: number, height: number): string {
  return `<script>\nwindow.open('${url}', '_blank', 'width=${width},height=${height},top=0,left=0,scrollbars=yes,resizable=yes');\n</script>`;
}

export function redirect301(from: string, to: string): string {
  return `# Apache .htaccess\nRewriteEngine On\nRewriteRule ^${from.replace(/^\/|\/$/g, '')}$ ${to} [R=301,L]\n\n# Nginx\nlocation = ${from} {\n    return 301 ${to};\n}`;
}

/* ============ Punycode ============ */

const PUNY_BASE = 36, PUNY_TMIN = 1, PUNY_TMAX = 26, PUNY_SKEW = 38, PUNY_DAMP = 700, PUNY_INITIAL_BIAS = 72, PUNY_INITIAL_N = 128, PUNY_DELIMITER = '-';

function adapt(delta: number, numPoints: number, firstTime: number): number {
  let k = 0;
  delta = firstTime ? Math.floor(delta / PUNY_DAMP) : delta >> 1;
  delta += Math.floor(delta / numPoints);
  for (; delta > ((PUNY_BASE - PUNY_TMIN) * PUNY_TMAX) >> 1; k += PUNY_BASE) {
    delta = Math.floor(delta / (PUNY_BASE - PUNY_TMIN));
  }
  return k + Math.floor(((PUNY_BASE - PUNY_TMIN + 1) * delta) / (delta + PUNY_SKEW));
}

function encodeDigit(d: number): string {
  return String.fromCharCode(d + 22 + (d < 26 ? 75 : 0));
}

export function punycodeEncode(domain: string): string {
  const d = domain.trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!d) throw new Error('\u8bf7\u8f93\u5165\u57df\u540d');
  try {
    // \u6d4f\u89c8\u5668\u5185\u7f6e IDNA \u8f6c\u6362\uff0c\u4f1a\u81ea\u52a8\u628a\u4e2d\u6587\u57df\u540d\u8f6c\u6210 xn-- \u7f16\u7801
    const u = new URL('http://' + d);
    return 'Punycode \u7f16\u7801\uff1a' + u.hostname + '\n\u539f\u57df\u540d\uff1a' + d + '\n\u8bf4\u660e\uff1axn-- \u5f00\u5934\u7684\u90e8\u5206\u5c31\u662f Punycode \u7f16\u7801';
  } catch {
    throw new Error('\u57df\u540d\u683c\u5f0f\u65e0\u6548\uff0c\u8bf7\u8f93\u5165\u5982\u300c\u4f8b\u5b50.\u4e2d\u56fd\u300d\u8fd9\u6837\u7684\u57df\u540d');
  }
}

/* ============ Cron ============ */

export function cronExplain(expr: string): string {
  const f = expr.trim().split(/\s+/);
  if (f.length < 5) return '格式：分 时 日 月 周（5 段），例如 0 9 * * 1-5';
  const names = ['分钟', '小时', '日期', '月份', '星期'];
  const desc: string[] = [];
  const weekMap: Record<string, string> = { '0': '周日', '1': '周一', '2': '周二', '3': '周三', '4': '周四', '5': '周五', '6': '周六', '7': '周日' };
  f.forEach((v, i) => {
    let d = v;
    if (i === 4) d = v.split(',').map((x) => (weekMap[x] ? weekMap[x] : x)).join('、');
    else if (i === 2) d = v === '*' ? '每天' : `第 ${v} 日`;
    else if (i === 3) d = v === '*' ? '每月' : `${v} 月`;
    else if (i === 1) d = v === '*' ? '每小时' : `${v} 点`;
    else d = v === '*' ? '每分钟' : `第 ${v} 分钟`;
    desc.push(`${names[i]}：${d}`);
  });
  return desc.join('\n');
}

export function cronBuild(): string {
  const now = new Date();
  const min = now.getMinutes();
  const hour = now.getHours();
  const day = now.getDate();
  const month = now.getMonth() + 1;
  const week = now.getDay();
  return `${min} ${hour} ${day} ${month} ${week}`;
}

/* ============ 正则 ============ */

export function regexTest(pattern: string, text: string, flags = 'g'): string {
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags);
  } catch (e) {
    throw new Error('正则表达式无效：' + (e as Error).message);
  }
  const out: string[] = [];
  let m: RegExpExecArray | null;
  let count = 0;
  while ((m = re.exec(text)) !== null && count < 200) {
    out.push(`#${++count} 位置(${m.index}, ${m.index + m[0].length})：${m[0]}`);
    if (m[0].length === 0) re.lastIndex++;
    if (!flags.includes('g')) break;
  }
  if (count === 0) return '未匹配到任何内容';
  return out.join('\n');
}

/* ============ XPath ============ */

export function xpathQuery(html: string, expr: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  let nodes: NodeListOf<Element>;
  try {
    nodes = doc.evaluate(expr, doc, null, XPathResult.ANY_TYPE, null) as any;
  } catch (e) {
    throw new Error('XPath 表达式无效：' + (e as Error).message);
  }
  const out: string[] = [];
  if ((nodes as any).singleNodeValue) {
    const n = (nodes as any).singleNodeValue as Element;
    out.push(`单个节点：<${n.tagName}>`, n.outerHTML.slice(0, 500));
  } else {
    const list = nodes as any as Element[];
    out.push(`匹配 ${list.length} 个节点：`);
    list.slice(0, 100).forEach((n, i) => {
      const img = n.tagName === 'IMG' ? ` src=${n.getAttribute('src')}` : '';
      const href = n.tagName === 'A' ? ` href=${n.getAttribute('href')}` : '';
      out.push(`#${i + 1} <${n.tagName.toLowerCase()}${img}${href}> ${(n.textContent || '').trim().slice(0, 60)}`);
    });
  }
  return out.join('\n');
}

/* ============ Magic Bytes ============ */

export function magicBytes(bytes: number[]): string {
  const table: [number[], string][] = [
    [[0x89, 0x50, 0x4E, 0x47], 'PNG 图片'],
    [[0xFF, 0xD8, 0xFF], 'JPEG 图片'],
    [[0x47, 0x49, 0x46, 0x38], 'GIF 图片'],
    [[0x42, 0x4D], 'BMP 位图'],
    [[0x25, 0x50, 0x44, 0x46], 'PDF 文档'],
    [[0x50, 0x4B, 0x03, 0x04], 'ZIP / Office / APK 压缩包'],
    [[0x1F, 0x8B], 'GZIP 压缩'],
    [[0x52, 0x61, 0x72, 0x21], 'RAR 压缩包'],
    [[0x37, 0x7A, 0xBC, 0xAF], '7Z 压缩包'],
    [[0x52, 0x49, 0x46, 0x46], 'WAV 音频'],
    [[0x49, 0x44, 0x33], 'MP3 音频'],
    [[0x66, 0x4C, 0x61, 0x43], 'FLAC 音频'],
    [[0x4F, 0x67, 0x67, 0x53], 'OGG 音频'],
    [[0x1A, 0x45, 0xDF, 0xA3], 'Matroska / WebM 视频'],
    [[0x66, 0x74, 0x79, 0x70], 'MP4 / MOV 视频'],
    [[0x47, 0x49, 0x46, 0x38], 'GIF 图片'],
    [[0xD0, 0xCF, 0x11, 0xE0], 'Office 旧版文档 (doc/xls)'],
    [[0x3C, 0x3F, 0x78, 0x6D, 0x6C], 'XML 文本'],
    [[0x7B], 'JSON / 文本'],
    [[0x4D, 0x5A], 'Windows 可执行文件'],
    [[0x50, 0x4B], 'ZIP 压缩包'],
  ];
  for (const [sig, name] of table) {
    if (sig.every((b, i) => bytes[i] === b)) {
      return `${name}\n十六进制：${bytes.slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join(' ')}`;
    }
  }
  return `未知格式（前 16 字节：${bytes.slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join(' ')}）`;
}

/* ============ 源码查看 ============ */

export async function viewSource(url: string): Promise<string> {
  if (!/^https?:\/\//i.test(url)) throw new Error('请输入以 http(s) 开头的网址');
  const res = await fetch(url, { mode: 'cors' });
  const text = await res.text();
  return `HTTP ${res.status}\nURL: ${url}\n大小: ${text.length} 字符\n\n${text}`;
}

/* ============ 简易差异 ============ */

export function textDiff(a: string, b: string): string {
  const al = a.split(/\r?\n/);
  const bl = b.split(/\r?\n/);
  const out: string[] = [];
  const max = Math.max(al.length, bl.length);
  let added = 0, removed = 0, same = 0;
  for (let i = 0; i < max; i++) {
    const x = al[i];
    const y = bl[i];
    if (x === y) { same++; out.push(`  ${x ?? ''}`); }
    else {
      if (x !== undefined) { removed++; out.push(`- ${x}`); }
      if (y !== undefined) { added++; out.push(`+ ${y}`); }
    }
  }
  out.push('', `统计：新增 ${added} 行，删除 ${removed} 行，相同 ${same} 行`);
  return out.join('\n');
}

/* ============ 补充：进制 / 哈希 / 摩斯 / IP / 密码 / CSV 表格 ============ */

export function baseConvert(input: string, from: number, to: number): string {
  const n = parseInt(input.trim(), from);
  if (!isFinite(n)) throw new Error('请输入有效数字');
  return n.toString(to).toUpperCase();
}

export async function hashText(algo: 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-512', text: string): Promise<string> {
  if (algo === 'MD5') {
    // 复用通用引擎的 MD5 实现不可直接导出，这里用 Web Crypto 不支持 MD5 的降级方案
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return `（浏览器 Web Crypto 不支持 MD5，以下为 SHA-256）\n${Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  }
  const names: Record<string, string> = { 'SHA-1': 'SHA-1', 'SHA-256': 'SHA-256', 'SHA-512': 'SHA-512' };
  const buf = await crypto.subtle.digest(names[algo], new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---',
  '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
  '"': '.-..-.', '$': '...-..-', '@': '.--.-.',
};

export function morseEncode(text: string): string {
  return text.toUpperCase().split('').map((c) => (MORSE[c] ? `${c} = ${MORSE[c]}` : c)).join('\n');
}

export function morseDecode(text: string): string {
  const map: Record<string, string> = {};
  for (const [k, v] of Object.entries(MORSE)) map[v] = k;
  return text
    .split(/\s+/).filter(Boolean)
    .map((code) => map[code] ?? (/[.\-]/.test(code) ? '?' : code))
    .join('');
}

export function ipToNumber(ip: string): string {
  const parts = ip.trim().split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !isFinite(p) || p < 0 || p > 255)) throw new Error('请输入合法的 IPv4 地址');
  const num = ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
  const back = `${(num >>> 24) & 255}.${(num >>> 16) & 255}.${(num >>> 8) & 255}.${num & 255}`;
  return `十进制：${num}\n十六进制：0x${num.toString(16).toUpperCase().padStart(8, '0')}\n二进制：${num.toString(2).padStart(32, '0')}\n反查 IP：${back}`;
}

export function numberToIp(num: string): string {
  const n = parseInt(num.trim(), 10);
  if (!isFinite(n) || n < 0 || n > 4294967295) throw new Error('请输入 0 ~ 4294967295 之间的数字');
  return `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
}

export function randomPassword(length: number, upper: boolean, digit: boolean, symbol: boolean): string {
  const sets = ['abcdefghijklmnopqrstuvwxyz'];
  if (upper) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  if (digit) sets.push('0123456789');
  if (symbol) sets.push('!@#$%^&*()-_=+[]{};:,.<>?');
  const all = sets.join('');
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; i < length; i++) out += all[arr[i] % all.length];
  return out;
}

export function csvToHtmlTable(csv: string): string {
  const rows: string[][] = [];
  let cur = '';
  let row: string[] = [];
  let inQuote = false;
  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuote) {
      if (ch === '"') {
        if (csv[i + 1] === '"') { cur += '"'; i++; } else inQuote = false;
      } else cur += ch;
    } else if (ch === '"') inQuote = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  if (!rows.length) return '';
  const head = `<thead><tr>${rows[0].map((h) => `<th>${escapeHtml(h.trim())}</th>`).join('')}</tr></thead>`;
  const body = rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('\n');
  return `<table border="1" cellspacing="0" cellpadding="4">\n${head}\n<tbody>\n${body}\n</tbody>\n</table>`;
}
