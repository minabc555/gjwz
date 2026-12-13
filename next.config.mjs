/** @type {import('next').NextConfig} */
const nextConfig = {
  // 纯静态导出，产物在 out/，直接丢给 Cloudflare Pages
  output: 'export',
  // 工具页 /tools/pdf2word/ 形式，静态托管对 trailingSlash 更友好
  trailingSlash: true,
  // 静态导出下不能用 next/image 优化，关掉避免构建报错
  images: { unoptimized: true },
  // 工具在浏览器本地处理，不需要服务端
};

export default nextConfig;
