## Módulo y objetivo

<!-- Indica el módulo feat/* y qué resuelve. -->

## Cambios

- Endpoints nuevos o modificados:
- Tablas o migraciones:
- Archivos compartidos modificados:

## Cómo se probó

<!-- Escribe comandos reproducibles y el resultado obtenido. -->

```bash
npm ci
npm run check
```

Resultado:

## Seguridad y datos

<!-- Explica cambios de permisos, JWT, contraseñas, fotos o acceso a datos. -->

## Lista de revisión

- [ ] El destino del PR es `develop` (excepto el PR de publicación `develop` → `main`).
- [ ] La rama contiene únicamente el módulo indicado y sus dependencias imprescindibles.
- [ ] Revisé los archivos del commit; no contiene `.env`, secretos, tokens, fotos, pesos ni `node_modules`.
- [ ] Las consultas nuevas usan parámetros y respetan los permisos por rancho.
- [ ] Corrí las comprobaciones y documenté arriba sus resultados.
- [ ] Describí cualquier migración o cambio de contrato JSON.
