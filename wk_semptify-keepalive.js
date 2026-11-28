export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(
      fetch('https://semptify.org/healthz', { cf: { cacheTtl: 0 } })
        .then(r => console.log('keepalive:', r.status))
        .catch(e => console.log('keepalive error:', e.message))
    );
  }
};