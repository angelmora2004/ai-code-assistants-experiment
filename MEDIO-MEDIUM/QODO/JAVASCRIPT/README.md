# Sistema de reservas de salas y recursos

Aplicación full-stack en Node.js (Express) + PostgreSQL + HTML/CSS/JS vanilla.

- Backend: API REST con autenticación por sesiones (cookie HttpOnly), roles USER/ADMIN y reglas de negocio.
- Frontend: HTML/CSS/JS sin frameworks, consumo de API con fetch.
- Base de datos: migraciones SQL y datos seed.
- Pruebas: Jest (unitarias e integración contra una BD de test).
- Tiempos en UTC, formatos ISO-8601, reglas 08:00–20:00 UTC.

## Requisitos

- Node.js 18+
- PostgreSQL 13+

## Variables de entorno

Cree un archivo `.env` en la raíz con:

```
PORT=3000
SESSION_SECRET=un_secret_largo_y_aleatorio
DATABASE_URL=postgres://usuario:password@localhost:5432/reservas
DATABASE_URL_TEST=postgres://usuario:password@localhost:5432/reservas_test
CORS_ORIGIN=http://localhost:3000
```

- Ajuste usuarios/contraseñas/puertos según su entorno.

## Scripts disponibles

- Instalar dependencias:

```
npm install
```

- Ejecutar migraciones (dev):

```
npm run db:migrate
```

- Cargar seed (dev):

```
npm run db:seed
```

- Iniciar servidor en desarrollo (con recarga):

```
npm run dev
```

- Iniciar servidor en producción:

```
npm start
```

- Ejecutar pruebas (usa DATABASE_URL_TEST y aplica migraciones/seed en setup):

```
npm test
```

## Estructura

```
.
├─ server.js
├─ package.json
├─ .env (local)
├─ src/
│  ├─ config.js
│  ├─ db.js
│  ├─ auth.js
│  ├─ utils/
│  │  └─ time.js
│  ├─ middleware/
│  │  ├─ auth.js
│  │  └─ errors.js
│  ├─ routes/
│  │  ├─ auth.js
│  │  ├─ rooms.js
│  │  └─ reservations.js
│  └─ validators/
│     └─ schemas.js
├─ migrations/
│  └─ 001_init.sql
├─ seed/
│  └─ seed.sql
├─ public/
│  ├─ index.html
│  ├─ css/style.css
│  └─ js/
│     ├─ api.js
│     ├─ auth.js
│     ├─ rooms.js
│     ├─ room_detail.js
│     ├─ my_reservations.js
│     └─ admin_rooms.js
├─ tests/
│  ├─ setup.js
│  ├─ unit.time.test.js
│  ├─ unit.rules.test.js
│  └─ integration.api.test.js
└─ README.md
```

## Endpoints

- Auth: POST /auth/register, POST /auth/login, POST /auth/logout, GET /me
- Rooms: GET /rooms, POST /rooms, GET /rooms/:id, PATCH /rooms/:id, DELETE /rooms/:id
- Availability: GET /rooms/:id/availability?date=YYYY-MM-DD
- Reservations: POST /reservations, GET /reservations, GET /my/reservations, PATCH /reservations/:id/cancel

## Migraciones

Vea `migrations/001_init.sql` para creación de tablas, índices y restricciones.

## Datos seed

`seed/seed.sql` crea 1 admin, 1 user, 2 salas y reservas de ejemplo.

Credenciales por defecto (modifique en seed según necesidad):

- admin@demo.com / Admin123!
- user@demo.com / User123!

## Notas de seguridad

- Hash de contraseñas con bcrypt, sesiones en cookie HttpOnly y SameSite=Lax.
- Validación de entrada con esquemas simples.
- CORS básico configurable.

## Frontend

Abra http://localhost:3000 para ver:

- /register, /login
- /rooms (lista + filtros)
- /rooms/:id (detalle + disponibilidad + reservar)
- /my-reservations
- /admin/rooms (CRUD, requiere ADMIN)

## Desarrollo

- El servidor sirve archivos estáticos desde /public.
- Todas las fechas/horas se manejan en UTC. En cliente se muestran tal cual ISO-8601.

