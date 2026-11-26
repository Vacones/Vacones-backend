# Vacones · Backend local Node.js (MVC)

Base funcional para desarrollar en macOS con **Node.js + Express 5 + PostgreSQL 18**. Las rutas y controladores devuelven JSON. El modelo BCS sigue en **otro proceso/contenedor** y el backend lo llama por HTTP.

Para probar cada ruta en Postman, sigue [la guía de los 28 endpoints](guia_pruebas_endpoints_postman.md).

## Backend Railway con inferencia en AWS Lambda

En Railway, `BCS_SERVICE_URL` debe ser la URL HTTPS de la función Lambda (sin `/v1/predict`) y `BCS_SERVICE_TOKEN` debe contener el mismo secreto configurado en Lambda. El backend agrega `X-BCS-Service-Token` al llamar a `POST /v1/predict`; la app móvil sigue llamando únicamente al backend Railway. La función descarga los pesos del bucket privado y lee las fotos por sus claves `analyses/{analysis_id}/...`. No pongas el token en Git, Postman ni la aplicación móvil.

El tiempo de espera de la llamada BCS es de 300 segundos, para tolerar un arranque frío del modelo. Configura Lambda con un tiempo máximo menor (por ejemplo, 240 segundos) y comprueba una predicción completa antes de cambiar `BCS_SERVICE_URL` en Railway.

## Qué incluye

- Registro e inicio de sesión con contraseña protegida por Argon2id y token Bearer de 8 horas.
- Ranchos, membresías, corrales, vacas, lactancias, análisis, evaluaciones confirmadas y dashboard.
- Subida de **tres fotos JPEG** a la carpeta local que comparte el contenedor BCS.
- Llamada desde el backend a `POST /v1/predict` del servicio BCS.
- Consultas SQL parametrizadas, permisos por rancho, validación de entradas y límites básicos de solicitudes.

**Importante:** esto es un **prototipo local**, escuchando solo en `127.0.0.1`. Para ponerlo en Internet faltan HTTPS, almacenamiento privado S3, subida con URL firmada, gestión segura de secretos, registros/monitoreo, copias de respaldo y un almacén de límites de solicitudes compartido. La app móvil nunca debe llamar directamente al contenedor BCS.

## 1. Copiar a tu carpeta

Desde cualquier Terminal, pega esta línea completa:

```bash
cp -R "/Users/jacobespejelguiza/.codex/.chatgpt-projects/g-p-6abd6866ee4c8191a022ba2dcd1af435/vacones_backend_node/." "$HOME/Proyectos/Vacones/backend/"
```

El archivo `schema.sql` que ya tienes en esa carpeta se conserva. Entra:

```bash
cd "$HOME/Proyectos/Vacones/backend"
```

## 2. Instalar dependencias y crear la configuración

Confirma Node.js 22 o más reciente:

```bash
node --version
```

Tu Mac tenía Node.js 24. Instala las dependencias del `package.json`:

```bash
npm ci
```

Crea `.env` con un secreto aleatorio automáticamente:

```bash
npm run setup
```

**No compartas `.env` ni lo subas a GitHub.** El ejemplo apunta a `vacones_dev`, al usuario PostgreSQL `jacobespejelguiza` y a la carpeta local del modelo que ya usaste. Si cambiaste esas rutas, edita únicamente esos valores en `.env`.

## 3. Aplicar la migración de tres fotos

Tu esquema de ocho tablas tiene solo `analyses.image_s3_key`, una clave. Esta migración agrega `image_s3_keys` como lista JSONB, sin crear una novena tabla. Ejecútala **una sola vez**:

```bash
psql -X -v ON_ERROR_STOP=1 -d vacones_dev -f migrations/001_three_photos.sql
```

Comprueba la nueva columna:

```bash
psql -d vacones_dev -c "SELECT column_name,data_type FROM information_schema.columns WHERE table_name='analyses' AND column_name='image_s3_keys';"
```

### Datos de la vaca

Después de la migración 001, aplica una sola vez la migración 002 en la base correspondiente, antes de iniciar esta versión del backend:

```bash
psql -X -v ON_ERROR_STOP=1 -d vacones_dev -f migrations/002_cow_measurements.sql
```

En el formulario de alta (`POST /api/ranches/:ranchId/cows`), el peso es opcional. El formulario puede enviar, por ejemplo, `{"ear_tag":"1204","weight_kg":480.5}`. Las vacas existentes conservan sus datos y los campos nuevos empiezan vacíos.

- `weight_kg` acepta un número positivo en kilogramos. Para reemplazar el peso actual, envía `{"weight_kg":495}` mediante `PATCH /api/ranches/:ranchId/cows/:cowId`. Se guarda un solo peso por vaca. Omitir el campo conserva el valor y enviar `null` lo borra.
- `weight_measured_on` es la fecha opcional del pesaje. Al enviar un peso nuevo, incluye la fecha si la conoces. Si la omites, la fecha del nuevo pesaje queda vacía. Se puede corregir la fecha por separado si ya hay peso.
- `birth_date` es la fecha de nacimiento opcional. Las fechas de entrada usan `AAAA-MM-DD` y admiten como máximo el día actual del rancho.
- La lista y la ficha devuelven `age_months` (meses cumplidos) y `days_in_milk` (días desde el parto de la lactancia abierta, contando el parto como día cero). Ambos son de lectura. Cuando falta el dato de origen o se desconoce la zona horaria, el indicador correspondiente queda en `null`.

### Código para unirse a un rancho

La migración 003 agrega a `ranches` la columna `invite_code`, sin crear una novena tabla. Aplícala una sola vez después de la 002:

```bash
psql -X -v ON_ERROR_STOP=1 -d vacones_dev -f migrations/003_ranch_invite_code.sql
```

El dueño o el encargado ve el código del rancho y lo comparte. Quien lo escribe en la app entra al rancho con rol `worker`. El código tiene 8 caracteres sin 0, O, 1 ni I para que no se confunda al dictarlo. Cada usuario puede intentar 10 códigos cada 15 minutos.

### Invitaciones dentro de la aplicación

La migración 004 crea `ranch_invitations`. El backend la aplica automáticamente **antes de escuchar peticiones** y es seguro ejecutarla de nuevo. Si necesitas aplicarla manualmente después de la 003:

```bash
psql -X -v ON_ERROR_STOP=1 -d vacones_dev -f migrations/004_ranch_invitations.sql
```

El propietario o encargado invita por el correo de una cuenta **ya registrada**. La invitación aparece en Ajustes de esa cuenta; aceptar crea la membresía y rechazarla deja la invitación cerrada. No se envía correo ni se usa un código de ocho caracteres en este flujo. Un encargado puede invitar `worker` o `viewer`; solo el propietario puede invitar `manager`.

En Railway se aplicará durante el arranque de la nueva versión. La CI verifica ese mismo arranque desde una base temporal que aún no tiene la tabla.

## 4. Encender el backend

Comprueba que PostgreSQL siga encendido:

```bash
pg_isready
```

En la carpeta `backend`, ejecuta:

```bash
npm run dev
```

Deja esa Terminal abierta. En **otra Terminal** comprueba:

```bash
curl -sS http://127.0.0.1:3000/health
```

Respuesta esperada:

```json
{"status":"ok","database":"ok"}
```

## 5. Probar los endpoints sin escribir JSON a mano

En otra Terminal, dentro de `backend`, ejecuta:

```bash
npm run smoke
```

Esta prueba **sí crea datos de ejemplo** en `vacones_dev`: dos usuarios con correo `@example.test`, un rancho, un corral y la vaca cuyo **arete es 1204**. También comprueba login, perfil, historial y rechazo de tokens inválidos o acceso a otro rancho. Imprime los UUID generados y consulta el dashboard. El arete `1204` no es el UUID interno de la vaca.

Después puedes ver la vaca en DataGrip con:

```sql
SELECT id, ear_tag, name FROM cows ORDER BY created_at DESC LIMIT 10;
```

## 6. Prueba completa con el modelo BCS local

Primero enciende el contenedor de inferencia **desde la carpeta del repositorio del modelo**. Deja esa Terminal abierta:

```bash
cd "$HOME/Proyectos/Modelos_BCS/modelos/Modelo final DINOv2 ridge BCS"
```

```bash
docker run --rm --name vacones-bcs-local --platform linux/amd64 -p 8000:8000 -e PHOTO_SOURCE=local -e PHOTO_DIR=/fotos_locales -v "$(pwd)/fotos_locales:/fotos_locales:ro" vacones-bcs:bcs-2026-11-12-v1
```

Si ya lo tienes encendido, no lo ejecutes una segunda vez. Verifica:

```bash
curl -sS http://127.0.0.1:8000/ready
```

Si Docker dice que la imagen `vacones-bcs:bcs-2026-11-12-v1` no existe, vuelve a construirla desde la misma carpeta del modelo:

```bash
docker buildx build --platform linux/amd64 -f Dockerfile.bcs -t vacones-bcs:bcs-2026-11-12-v1 --load .
```

Después repite el comando `docker run` anterior. La prueba de predicción real solo funciona con ese contenedor.

En otra Terminal, entra al backend:

```bash
cd "$HOME/Proyectos/Vacones/backend"
```

Indica **tres archivos JPEG** reales y ejecuta la prueba. `PHOTO_1`, `PHOTO_2` y `PHOTO_3` se usan solo en esta orden:

```bash
PHOTO_1="$HOME/Proyectos/fotos_prueba_bcs/1.jpg" PHOTO_2="$HOME/Proyectos/fotos_prueba_bcs/2.jpg" PHOTO_3="$HOME/Proyectos/fotos_prueba_bcs/3.jpg" npm run smoke
```

La prueba crea un análisis nuevo, sube las fotos por el backend, llama al contenedor BCS, muestra su JSON y, si hay BCS, crea la evaluación confirmada en `bcs_assessments`. El backend debe seguir corriendo en otra Terminal. Las fotos **no se guardan en PostgreSQL**; allí quedan solo sus rutas.

## Endpoints principales

Todos usan el prefijo `/api`. Salvo registro e inicio de sesión, requieren `Authorization: Bearer TU_TOKEN`.

- `POST /auth/register` — `{ "full_name": "...", "email": "...", "password": "12 caracteres o más" }`
- `POST /auth/login` — `{ "email": "...", "password": "..." }`
- `GET|PATCH /me` — consultar y editar nombre/correo del usuario.
- `POST /me/password` — cambiar contraseña indicando `current_password` y `new_password`.
- `GET /ranches`, `POST /ranches` — ranchos del usuario y creación de rancho.
- `PATCH /ranches/:ranchId` — editar nombre/zona horaria; requiere rol `owner`.
- `GET /ranches/:ranchId/members`, `POST /ranches/:ranchId/members` — miembros; agregar requiere rol `owner` y usuario ya registrado.
- `GET /ranches/:ranchId/invite-code`: código para unirse al rancho. Lo crea si no existe y requiere rol `owner` o `manager`.
- `POST /ranches/:ranchId/invite-code`: genera un código nuevo, anula el anterior y requiere rol `owner`.
- `POST /ranches/join`: recibe `{ "invite_code": "ABCD2345" }` y une al usuario como `worker`. Responde `404` si el código no existe.
- `POST /ranches/:ranchId/invitations`: recibe `{ "email": "usuario@ejemplo.com", "role": "worker" }`; crea invitación pendiente. Requiere `owner` o `manager`.
- `GET /ranches/:ranchId/invitations`: invitaciones pendientes enviadas a ese rancho; requiere `owner` o `manager`.
- `GET /me/invitations`: invitaciones pendientes del usuario autenticado.
- `POST /me/invitations/:invitationId/accept`: acepta la invitación y activa la membresía.
- `POST /me/invitations/:invitationId/decline`: rechaza la invitación.
- `GET /ranches/:ranchId/dashboard` — conteos y promedio BCS confirmado.
- `GET|POST /ranches/:ranchId/corrals` — corrales.
- `PATCH /ranches/:ranchId/corrals/:corralId` — renombrar corral.
- `GET|POST /ranches/:ranchId/cows` — vacas; `POST` requiere `ear_tag`.
- `GET|PATCH /ranches/:ranchId/cows/:cowId` — detalle y actualización de vaca.
- `GET /ranches/:ranchId/cows/:cowId/photo` — JPEG de la primera foto del análisis más reciente de esa vaca; requiere token y pertenecer al rancho. Responde `404` si aún no hay foto. El bucket permanece privado.
- `GET|POST /ranches/:ranchId/cows/:cowId/lactations` — lactancias.
- `PATCH /ranches/:ranchId/cows/:cowId/lactations/:lactationId/end` — cerrar lactancia.
- `GET|POST /ranches/:ranchId/cows/:cowId/analyses` — historial y creación de análisis; `POST` recibe `capture_source: "camera"` o `"gallery"`.
- `GET /ranches/:ranchId/analyses/:analysisId` — estado y resultado de un análisis.
- `POST /ranches/:ranchId/analyses/:analysisId/photos` — multipart/form-data, campo `photos` repetido **tres veces**, JPEG de hasta 15 MB cada uno.
- `POST /ranches/:ranchId/analyses/:analysisId/predict` — llama al servicio BCS local y actualiza `analyses`.
- `POST /ranches/:ranchId/analyses/:analysisId/confirm` — cuerpo `{}` o `{ "notes": "..." }`; guarda en `bcs_assessments` solo si terminó correctamente.
- `GET /ranches/:ranchId/cows/:cowId/assessments` — BCS confirmados de la vaca.

Los roles `owner`, `manager` y `worker` pueden modificar datos; `viewer` solo consulta. Cada ruta de rancho valida membresía activa. `GET /health` no requiere token.

Si la app reintenta crear un análisis por una falla de red, debe reutilizar el mismo `client_request_id` (UUID); el backend devolverá el mismo análisis. Si la app no envía uno, el backend genera uno nuevo.

## Arquitectura MVC

```text
src/
  model/        Objetos modelo; todas las consultas SQL de la aplicación
  controller/   Controladores JSON por área: auth, perfil, ganado, historial...
  routes/       Endpoints por área; index.js los monta bajo /api
  service/      Contraseñas, JWT, fotos, inferencia y transacciones de negocio
  middleware/   Autenticación, permisos, límites de carga y errores
  db.js         Pool y transacciones PostgreSQL
  config.js     Variables de entorno
  http.js       Tipos y validación compartidos
  app.js        Configura Express
  server.js     Arranca el servidor
```

Cada modelo es un objeto que recibe el ejecutor de base de datos en el constructor. Los controladores no contienen SQL. `JWT_SECRET` permanece en el `.env` local que creó `npm run setup`; el refactor no lo cambia ni invalida los tokens actuales.

El componente **View** de esta API MVC son las **respuestas JSON**. Las pantallas Swift/Kotlin serán clientes de esas respuestas. El servicio BCS no se incluye en este proceso Node; solo se invoca por HTTP.

## Límites del prototipo

- Los uploads son archivos locales compartidos con el contenedor BCS. Para despliegue, cambiar por S3 privado y URL firmada.
- La tabla `analyses` conserva `image_s3_key` por compatibilidad con el SQL inicial; `image_s3_keys` contiene las tres claves usadas por el modelo.
- Las rutas de historial tienen límites fijos de 100/500 registros; agregar paginación antes de crecer.
- Los tokens no tienen cierre de sesión remoto ni revocación; antes de producción usar sesiones/refresh tokens con revocación.
- El límite de intentos vive en memoria y sirve solo para una instancia local.
- No uses usuarios ni fotos reales sensibles en la prueba automatizada.
