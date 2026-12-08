export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(warm());
  },
  async fetch(request) {
    return new Response(await warm());
  }
};
async function warm() {
  try {
    const r = await fetch('https://semptify-jsam.onrender.com/healthz', { cf: { cacheTtl: 0 } });
    return 'warm ' + r.status + ' ' + new Date().toISOString();
  } catch (e) {
    return 'ping-error ' + e;
  }
}