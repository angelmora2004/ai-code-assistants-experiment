// Simple contextual logger
export function logCtx(ctx, msg, extra) {
  const base = { time: new Date().toISOString(), ...ctx };
  if (extra && typeof extra === 'object') Object.assign(base, extra);
  console.log('[log]', JSON.stringify(base), msg);
}
export function errorCtx(ctx, msg, err) {
  const base = { time: new Date().toISOString(), ...ctx, error: err?.message }; 
  console.error('[error]', JSON.stringify(base), msg);
}
