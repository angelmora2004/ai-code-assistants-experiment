# Boletería con selección de asientos, sala de espera y reservas con TTL

Stack: Node.js (Express) + PostgreSQL + Frontend estático (HTML/CSS/JS). SSE para tiempo real.

Características principales

- Autenticación con roles USER y ADMIN (hash de contraseña)
- Eventos y asientos con estados AVAILABLE|HELD|SOLD
- Holds con TTL configurable (HOLD_TTL_MINUTES)
- SSE en eventos: SeatHeld, SeatReleased, SeatSold, EventSoldOut
- Checkout con idempotencia via X-Idempotency-Key y pago simulado asíncrono
- Sala de espera con admisión por lotes (QUEUE_ADMISSION_RATE)
- Admin CRUD para venues y events con pricing por sección (solo para usuarios con rol ADMIN)
- Migraciones SQL y seed reproducible
- Tests con Jest (unit, integración, concurrencia)
- Frontend mejorado con diseño moderno (HTML/CSS/JS)
- **Cerrar sesión**: Botón dinámico en el header que muestra el nombre del usuario logueado

Requisitos

- Node.js 18+
- PostgreSQL 13+

Configuración

1. Copiar .env.example a .env y ajustar si es necesario:

```bash
cp .env.example .env
```

2. Crear BD en PostgreSQL:

```bash
createdb "ticketing-qodo-js"
```

3. Instalar dependencias, ejecutar migraciones y crear usuarios de prueba:

```bash
npm install
npm run setup
```

Esto ejecutará:

- `npm run migrate` - Crea las tablas y esquema
- `npm run create-test-users` - Crea usuarios de prueba

4. Iniciar la app:

```bash
npm start
```

Para desarrollo con auto-reload:

```bash
npm run dev
```

Frontend disponible en http://localhost:3000/

Credenciales de Prueba
Después de ejecutar `npm run setup`, estas cuentas están disponibles:

**ADMIN** (Acceso a panel de administración):

- Email: `admin@example.com`
- Password: `admin123`

**USERS** (Compra de entradas):

- Email: `alice@example.com`
- Password: `password123`

- Email: `bob@example.com`
- Password: `password123`

Panel de Administración
El panel `/admin.html` solo es accesible para usuarios con rol ADMIN.

- Permite crear salas (venues) con disposición de asientos
- Permite crear eventos con precios por sección y configuración de alta demanda
- Válida automáticamente la autenticación y rechaza acceso a usuarios sin permisos

Navegación y Sesión

- El header dinámico (`/js/header.js`) se adapta según el estado de autenticación:
  - **Sin sesión**: Muestra enlaces de Registro, Login y Admin
  - **Con sesión**: Muestra nombre del usuario y botón rojo "Cerrar Sesión"
- Al cerrar sesión, se redirige automáticamente al inicio

Testing

```
npm test
```

Tests incluyen: holds/orders, idempotencia, TTL, concurrencia, best seats, límite de asientos por usuario.

Endpoints principales

- Auth: POST /auth/register, POST /auth/login, POST /auth/logout, GET /auth/me
- Events: GET /events, GET /events/:id, GET /events/:id/seats, GET /events/:id/stream (SSE)
- Holds: POST /events/:id/holds { seatIds }, DELETE /holds/:id
- Orders: POST /orders { holdId } + header X-Idempotency-Key, GET /orders/:id, GET /orders/:id/stream (SSE)
- Queue: POST /queue/events/:eventId/enter, GET /queue/:id/stream
- Admin: /admin/venues CRUD, /admin/events CRUD, POST /admin/events/:id/soldout

Pruebas

- Ejecutar:

```
npm test
```

Incluye:

- Unitarios: selección de mejores asientos y límites por usuario
- Integración: hold feliz, expiración, checkout éxito/fallo, idempotencia
- Concurrencia: múltiples clientes compitiendo por mismos asientos

Notas de diseño

- Tiempos en UTC e ISO-8601
- Concurrencia: transacciones y SELECT ... FOR UPDATE, cheques condicionales y versionado en seat_status
- Idempotencia: índice único (user_id, event_id, idempotency_key)
- Logs se emiten por consola incluyendo trazas con eventId/holdId/orderId cuando aplica
