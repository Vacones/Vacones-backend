# Vacones: probar los 28 endpoints en Postman

Esta guía corresponde al backend Node.js que corre en `http://127.0.0.1:3000` y al servicio BCS que corre en `http://127.0.0.1:8000`. Las respuestas son JSON. **Las pruebas de creación y edición sí escriben datos en `vacones_dev`**; usa cuentas y vacas de prueba.

## 0. Preparación

En una Terminal, deja encendido PostgreSQL y el backend:

```bash
pg_isready
```

```bash
cd "$HOME/Proyectos/Vacones/backend"
```

```bash
npm run dev
```

En otra Terminal confirma:

```bash
curl -sS http://127.0.0.1:3000/health
```

Para los pasos **24 y 25** también debe responder el microservicio BCS:

```bash
curl -sS http://127.0.0.1:8000/ready
```

Debe mostrar `{"status":"ready"}`. El contenedor BCS debe compartir la misma carpeta `fotos_locales` indicada por `PHOTO_DIR` en el `.env` del backend. Las fotos que subirás en Postman deben ser **tres JPEG**, de hasta **15 MB cada uno**; los HEIC no se aceptan directamente.

### Configura Postman una sola vez

1. Crea un **Environment** llamado `Vacones local` y selecciónalo como ambiente activo.
2. Agrega estas variables. Escribe `baseUrl` = `http://127.0.0.1:3000`; deja vacías `token`, `userId`, `ranchId`, `corralId`, `cowId`, `lactationId`, `analysisId` y `otherEmail`.
3. Crea una **Collection** llamada `Vacones local`. En su pestaña **Authorization**, elige **Bearer Token** y escribe `{{token}}` en *Token*. Las solicitudes protegidas pueden usar **Inherit auth from parent**. En `GET /health`, registro y login selecciona **No Auth**.
4. En cada solicitud JSON selecciona **Body → raw → JSON**. Postman agregará `Content-Type: application/json`. Para solicitudes `GET`, deja **Body → none**. No escribas `Bearer ` dentro del valor de `token`: Postman lo añade.
5. Sustituye los segmentos `:ranchId`, `:cowId`, etc. por `{{ranchId}}`, `{{cowId}}`, etc. **`1204` es el arete; `cowId` es un UUID distinto**.

En las solicitudes de creación puedes copiar el UUID del JSON de respuesta y pegarlo en el ambiente. Para automatizarlo, abre **Scripts → Post-response** de esa solicitud y pega el fragmento indicado más abajo. Postman permite definir variables con `pm.environment.set(...)`.

> **URL base:** cada ruta de la lista se construye como `{{baseUrl}}` + la ruta indicada. Ejemplo: `{{baseUrl}}/api/ranches`.

## 1. Salud y autenticación

**1 · GET `/health`** — Sin autorización, sin Params y sin Body. Espera `200` y `{"status":"ok","database":"ok"}`.

**2 · POST `/api/auth/register`** — Sin autorización, sin Params. Body JSON:

```json
{"full_name":"Jacob Prueba","email":"jacob.prueba.20261117@example.test","password":"ClaveDePrueba-2026!"}
```

Espera `201` con `user` y `token`. El correo debe ser nuevo; si ya lo registraste, usa otro. En **Post-response** puedes guardar el token y el usuario:

```javascript
const data = pm.response.json();
pm.environment.set("token", data.token);
pm.environment.set("userId", data.user.id);
```

**3 · POST `/api/auth/login`** — Sin autorización, sin Params. Usa el mismo correo y contraseña:

```json
{"email":"jacob.prueba.20261117@example.test","password":"ClaveDePrueba-2026!"}
```

Espera `200` con `user` y un `token` nuevo. Usa el mismo script Post-response del paso 2 para actualizar `token`. **No pongas `JWT_SECRET` de `.env` en Postman**: el cliente solo usa el token recibido.

**4 · GET `/api/me`** — Con Bearer `{{token}}`, sin Params ni Body. Espera `200` con `id`, `full_name`, `email` y `created_at`; **no** debe aparecer `password_hash`.

**5 · PATCH `/api/me`** — Con Bearer, sin Params. Body JSON:

```json
{"full_name":"Jacob Prueba Actualizado"}
```

Espera `200` con el perfil actualizado. También puedes enviar `email` válido; si cambias el correo, usa el nuevo para hacer login.

**6 · POST `/api/me/password`** — Con Bearer, sin Params. Hazlo **al final de tus pruebas** para no cambiar la contraseña antes de las demás solicitudes. Body JSON:

```json
{"current_password":"ClaveDePrueba-2026!","new_password":"ClaveNuevaDePrueba-2026!"}
```

Espera `200` con `{"changed":true}`. El nuevo password debe tener de 12 a 128 caracteres. Después repite el paso 3 usando la contraseña nueva.

## 2. Ranchos y miembros

**7 · GET `/api/ranches`** — Bearer, sin Params ni Body. Espera `200` y una lista; antes de crear uno puede ser `[]`.

**8 · POST `/api/ranches`** — Bearer, sin Params. Body JSON:

```json
{"name":"Rancho de Prueba","timezone":"America/Mexico_City"}
```

Espera `201`. Guarda el `id` como `ranchId`:

```javascript
pm.environment.set("ranchId", pm.response.json().id);
```

**9 · PATCH `/api/ranches/{{ranchId}}`** — Bearer y rol `owner`. Sin Params. Body JSON:

```json
{"name":"Rancho de Prueba Actualizado"}
```

Espera `200`. `timezone` también es editable.

**10 · GET `/api/ranches/{{ranchId}}/members`** — Bearer, sin Params ni Body. Espera `200` y una lista con tu usuario como `owner`.

**11 · POST `/api/ranches/{{ranchId}}/members`** — Bearer y rol `owner`. Primero registra **otra cuenta** repitiendo el paso 2 con un correo diferente, por ejemplo `otra.prueba.20261117@example.test`. Después haz login de nuevo con la cuenta **owner** del paso 3 para recuperar su token. Body JSON:

```json
{"email":"otra.prueba.20261117@example.test","role":"viewer"}
```

Espera `201`. `role` admite `manager`, `worker` o `viewer`. El usuario debe existir previamente en `users`; repetir la misma membresía devuelve `409`.

**12 · GET `/api/ranches/{{ranchId}}/dashboard`** — Bearer, sin Params ni Body. Espera `200` con `active_cows`, `corrals`, `completed_analyses`, `average_saved_bcs` y `low_bcs_assessments`. Los conteos cambian al completar los pasos posteriores.

## 3. Corrales y vacas

**13 · GET `/api/ranches/{{ranchId}}/corrals`** — Bearer, sin Params ni Body. Espera `200` y una lista.

**14 · POST `/api/ranches/{{ranchId}}/corrals`** — Bearer con rol `owner`, `manager` o `worker`. Body JSON:

```json
{"name":"Corral Norte"}
```

Espera `201`. Guarda el `id` como `corralId`:

```javascript
pm.environment.set("corralId", pm.response.json().id);
```

**15 · PATCH `/api/ranches/{{ranchId}}/corrals/{{corralId}}`** — Bearer con permiso de edición. Body JSON:

```json
{"name":"Corral Norte 1"}
```

Espera `200` con el nuevo nombre.

**16 · GET `/api/ranches/{{ranchId}}/cows`** — Bearer, sin Body. El **único parámetro query opcional** es `status`: en la pestaña **Params** escribe `status` = `active` o `archived`. Equivale a `?status=active`. Sin ese parámetro devuelve ambas clases. Espera `200` y una lista.

**17 · POST `/api/ranches/{{ranchId}}/cows`** — Bearer con permiso de edición. Body JSON:

```json
{"ear_tag":"1204","name":"Vaca de prueba","breed":"Holstein","corral_id":"{{corralId}}","notes":"Registro de prueba"}
```

Solo `ear_tag` es obligatorio; el arete debe ser único dentro del rancho. Espera `201`. Guarda `id` como `cowId`:

```javascript
pm.environment.set("cowId", pm.response.json().id);
```

**18 · GET `/api/ranches/{{ranchId}}/cows/{{cowId}}`** — Bearer, sin Params ni Body. Espera `200` con la ficha de la vaca.

**19 · PATCH `/api/ranches/{{ranchId}}/cows/{{cowId}}`** — Bearer con permiso de edición. Body JSON, por ejemplo:

```json
{"name":"Vaca 1204 actualizada","notes":"Revisada hoy"}
```

Espera `200`. Puedes cambiar `ear_tag`, `breed`, `corral_id`, `notes` o `status`. Para archivar usa `{"status":"archived"}`; luego `GET /cows?status=active` ya no la mostrará. **No la archives antes de terminar las pruebas de análisis.**

## 4. Lactancias

**20 · GET `/api/ranches/{{ranchId}}/cows/{{cowId}}/lactations`** — Bearer, sin Params ni Body. Espera `200` y una lista; al principio puede ser `[]`.

**21 · POST `/api/ranches/{{ranchId}}/cows/{{cowId}}/lactations`** — Bearer con permiso de edición. Body JSON:

```json
{"calving_date":"2026-10-01"}
```

Espera `201`. La fecha debe tener formato `AAAA-MM-DD`. Guarda `id` como `lactationId`:

```javascript
pm.environment.set("lactationId", pm.response.json().id);
```

**22 · PATCH `/api/ranches/{{ranchId}}/cows/{{cowId}}/lactations/{{lactationId}}/end`** — Bearer con permiso de edición. Body JSON:

```json
{"ended_on":"2026-11-17"}
```

Espera `200`. La fecha final no puede ser anterior a `calving_date` y solo puede cerrarse una lactancia abierta.

## 5. Análisis, fotos y BCS

**23 · GET `/api/ranches/{{ranchId}}/cows/{{cowId}}/analyses`** — Bearer, sin Params ni Body. Devuelve `200` con el historial de intentos, incluso fallidos. Al principio puede ser `[]`.

**24 · POST `/api/ranches/{{ranchId}}/cows/{{cowId}}/analyses`** — Bearer con permiso de edición. Body JSON:

```json
{"capture_source":"gallery"}
```

Espera `201` con `status: "created"`. `capture_source` puede ser `camera` o `gallery`. Opcionalmente envía `client_request_id` como UUID para que un reintento de red devuelva el mismo análisis. Guarda `id` como `analysisId`:

```javascript
pm.environment.set("analysisId", pm.response.json().id);
```

**25 · GET `/api/ranches/{{ranchId}}/analyses/{{analysisId}}`** — Bearer, sin Params ni Body. Espera `200`. Ahora verás `status: "created"`; después de subir fotos será `uploaded`, y después de la predicción será `completed`, `not_evaluable` o `failed`.

**26 · POST `/api/ranches/{{ranchId}}/analyses/{{analysisId}}/photos`** — Bearer con permiso de edición. En **Body → form-data**, crea **tres filas con la misma Key `photos`**. En cada fila cambia el tipo de `Text` a `File` y selecciona, en orden, `1.jpg`, `2.jpg` y `3.jpg`. No uses raw JSON ni agregues manualmente el encabezado `Content-Type`; Postman prepara `multipart/form-data`. Espera `200` con `status: "uploaded"` y tres `photo_keys`. Cada JPEG puede medir hasta 15 MB.

**27 · POST `/api/ranches/{{ranchId}}/analyses/{{analysisId}}/predict`** — Bearer con permiso de edición, **Body → none**. Requiere el microservicio BCS en `127.0.0.1:8000` y las fotos del paso 26. Puede tardar. Espera `200` con dos objetos: `analysis` (estado guardado en PostgreSQL) y `prediction` (JSON del modelo). Con las tres fotos de prueba anteriores, el BCS observado fue `2.75`; con otras fotos puede ser distinto. Si el modelo no puede evaluar ninguna, `prediction.bcs` será `null` y el análisis quedará `not_evaluable`.

**28 · POST `/api/ranches/{{ranchId}}/analyses/{{analysisId}}/confirm`** — Bearer con permiso de edición. Selecciona **Body → raw → JSON** y envía:

```json
{"notes":"Evaluación confirmada por el usuario"}
```

También sirve `{}` si no quieres notas. Espera `201` con una fila de `bcs_assessments`. Solo funciona cuando el análisis está `completed`; si falló o no fue evaluable, devuelve `409`. Repetir la confirmación devuelve la misma evaluación, sin duplicarla.

**29 · GET `/api/ranches/{{ranchId}}/cows/{{cowId}}/assessments`** — Bearer, sin Params ni Body. Espera `200` y la lista de BCS **confirmados**. Los intentos que no guardaste siguen en el historial del paso 23, pero no aparecen aquí.

> Hay **29 solicitudes** en esta guía porque se incluye `GET /health` además de los **28 endpoints de `/api`**.

## 6. Comprobaciones útiles de errores

- `GET /api/me` sin Bearer → `401`.
- `GET /api/me` con token inventado → `401`.
- Intenta `POST /corrals` con el token de un miembro `viewer` → `403`.
- Intenta leer un rancho al que tu usuario no pertenece → `404`.
- Intenta subir solo dos fotos o un HEIC → `400`.
- Intenta registrar otra vaca con el mismo arete `1204` en el mismo rancho → `409`.
- Si BCS no está encendido, `POST /predict` devuelve `502`; el análisis queda `failed` y no se crea un BCS confirmado.

El login y el registro tienen un límite de **10 solicitudes cada 15 minutos por IP**; si haces muchas pruebas seguidas puedes recibir `429`.

## 7. Verificación directa en DataGrip

Después de las solicitudes, abre una consola SQL de `vacones_dev` y consulta:

```sql
SELECT id, ear_tag, name, status FROM cows WHERE ear_tag = '1204';
```

```sql
SELECT id, cow_id, status, predicted_bcs, image_s3_keys FROM analyses ORDER BY created_at DESC LIMIT 10;
```

```sql
SELECT id, cow_id, analysis_id, bcs, assessed_at FROM bcs_assessments ORDER BY assessed_at DESC LIMIT 10;
```

Las consultas anteriores solo leen; las fotos JPEG están en `PHOTO_DIR` y PostgreSQL conserva sus rutas.

## Referencias de Postman

- [Enviar JSON, parámetros y archivos con form-data](https://learning.postman.com/docs/use/send-requests/create-requests/parameters/)
- [Variables de ambiente y `pm.environment.set`](https://learning.postman.com/docs/use/send-requests/variables/environment-variables)
- [Configurar autorización Bearer](https://learning.postman.com/docs/use/send-requests/authorization/specifying-authorization-details)
