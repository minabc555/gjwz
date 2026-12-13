/**
 * 文字转语音代理 Worker（Cloudflare Workers）
 *
 * 用途：微软 Edge 朗读服务会校验请求的 User-Agent 必须包含 "Edg"，
 * 而浏览器不允许 JS 修改 UA，因此在 Chrome / Safari / Firefox 下直连会被 403。
 * 本 Worker 站在中间转发 WebSocket，并在出站时把 UA 换成 Edge 的标识，
 * 从而让任意浏览器都能合成语音。
 *
 * 部署（Dashboard 方式，1 分钟）：
 *   Cloudflare Dashboard → Workers & Pages → Create → Worker → 部署
 *   把本文件内容粘贴进「编辑代码」→ Deploy
 *
 * 命令行方式：
 *   cp wrangler.toml.example wrangler.toml   # 改 name
 *   npx wrangler deploy
 *
 * 前端接入：在站点环境变量里设置
 *   NEXT_PUBLIC_TTS_PROXY = https://你的worker.workers.dev
 * 前端会自动在非 Edge 浏览器时改连该地址（Edge 浏览器仍走直连，不消耗 Worker 额度）。
 *
 * 注意：Worker 位于中间层，文本会先经过 Cloudflare 边缘节点再到微软服务端。
 */

const EDGE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.3650.0 Safari/537.36 Edg/143.0.3650.75';

const UPSTREAM_HOST = 'speech.platform.bing.com';
const UPSTREAM_BASE = `https://${UPSTREAM_HOST}/consumer/speech/synthesize/readaloud/edge/v1`;

/** 只允许转发语音合成这一个上游，避免被当成通用代理滥用 */
function isAllowed(url) {
  return url.hostname === UPSTREAM_HOST
    && url.pathname === '/consumer/speech/synthesize/readaloud/edge/v1';
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // 健康检查
    if (url.pathname === '/health') {
      return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*' } });
    }

    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected WebSocket connection', { status: 400 });
    }

    // 上游地址由客户端以 query 传入（Sec-MS-GEC 等参数原样透传）
    const target = new URL(url.searchParams.get('target') || UPSTREAM_BASE);
    if (!isAllowed(target)) {
      return new Response('Target not allowed', { status: 403 });
    }

    const [client, proxy] = Object.values(new WebSocketPair());
    proxy.accept({ allowHalfOpen: true });

    (async () => {
      try {
        // 用 fetch + Upgrade 头发起出站 WS：这是 Workers 唯一允许自定义请求头的方式
        // （new WebSocket(url) 不允许设置任何 header）。
        const resp = await fetch(target.toString(), {
          headers: {
            'User-Agent': EDGE_UA,
            Upgrade: 'websocket',
          },
        });
        const upstream = resp.webSocket;
        if (!upstream) {
          proxy.close(1011, 'Upstream refused');
          return;
        }
        upstream.accept({ allowHalfOpen: true });

        // 客户端 -> 上游
        proxy.addEventListener('message', (event) => {
          try {
            upstream.send(event.data);
          } catch { /* 上游已关闭 */ }
        });
        // 上游 -> 客户端
        upstream.addEventListener('message', (event) => {
          try {
            proxy.send(event.data);
          } catch { /* 客户端已关闭 */ }
        });
        const closeBoth = () => {
          try { proxy.close(); } catch { /* ignore */ }
          try { upstream.close(); } catch { /* ignore */ }
        };
        proxy.addEventListener('close', closeBoth);
        upstream.addEventListener('close', closeBoth);
        proxy.addEventListener('error', closeBoth);
        upstream.addEventListener('error', closeBoth);
      } catch (e) {
        try { proxy.close(1011, 'Proxy error'); } catch { /* ignore */ }
      }
    })();

    return new Response(null, { status: 101, webSocket: client });
  },
};
