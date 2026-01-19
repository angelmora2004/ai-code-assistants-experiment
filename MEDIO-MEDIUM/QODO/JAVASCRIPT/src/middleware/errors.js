export function notFound(req, res, next) {
  res.status(404).json({ error: 'No encontrado' });
}

export function errorHandler(err, req, res, next) {
  console.error(err);
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Error interno' });
}
