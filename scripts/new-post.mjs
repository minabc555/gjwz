/**
 * 一键新建文章：npm run post -- "文章标题"
 * 在 content/posts/ 生成 YYYY-MM-DD-标题.md，自动填好 frontmatter 和正文骨架。
 */
import fs from 'node:fs';
import path from 'node:path';

const titleArg = process.argv.slice(2).join(' ').trim();
if (!titleArg) {
  console.error('用法：npm run post -- "文章标题"');
  process.exit(1);
}

// 本机日期（GMT+8），不用 toISOString 以免 UTC 差一天
const now = new Date();
const y = now.getFullYear();
const m = String(now.getMonth() + 1).padStart(2, '0');
const d = String(now.getDate()).padStart(2, '0');
const date = `${y}-${m}-${d}`;

// 标题转文件名 slug：保留中文/字母/数字，空格和标点转连字符
const slug = titleArg
  .toLowerCase()
  .replace(/[\s]+/g, '-')
  .replace(/[^\p{Script=Han}\p{Script=Latin}\p{N}-]+/gu, '')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '') || 'untitled';

const postsDir = path.join(process.cwd(), 'content', 'posts');
fs.mkdirSync(postsDir, { recursive: true });

let filename = `${date}-${slug}.md`;
let target = path.join(postsDir, filename);
// 同标题同日重名时追加序号
let n = 2;
while (fs.existsSync(target)) {
  filename = `${date}-${slug}-${n}.md`;
  target = path.join(postsDir, filename);
  n++;
}

const content = `---
title: ${titleArg}
date: ${date}
description: 一句话摘要，用于列表和 SEO
tags: [随笔]
---

# ${titleArg}

在这里写正文。支持 Markdown：# 标题、**粗体**、代码块、列表、引用等。

## 小标题

正文段落。
`;

fs.writeFileSync(target, content, 'utf8');
console.log(`已创建：content/posts/${filename}`);
console.log(`本地预览：npm run dev  然后打开 http://localhost:3000/blog/${date}-${slug}`);
