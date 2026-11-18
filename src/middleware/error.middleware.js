export function errorHandler(error, _req, res, _next) {
  if (error.name === 'MulterError') return res.status(400).json({ error: 'Fotos demasiado grandes o demasiadas fotos' });
  if (error.code === '23505') return res.status(409).json({ error: 'Ya existe un registro con ese valor' });
  if (error.code === '23503' || error.code === '23514' || error.code === '22P02') return res.status(400).json({ error: 'Datos no válidos para esta operación' });
  if (error.code === 'ECONNREFUSED') return res.status(503).json({ error: 'Servicio no disponible' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({ error: status >= 500 ? 'Error interno' : error.message });
}
