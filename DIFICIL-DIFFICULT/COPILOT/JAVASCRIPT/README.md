# Sistema de Boletería con Selección de Asientos

Sistema completo de venta de entradas con selección de asientos en tiempo real, sala de espera para eventos de alta demanda, y reservas temporales con TTL (Time To Live).

## 🎯 Características Principales

- **Autenticación y Autorización**: Registro, login con JWT, roles USER y ADMIN
- **Gestión de Eventos**: CRUD completo de recintos y eventos
- **Selección de Asientos en Tiempo Real**: Mapa interactivo con estados (AVAILABLE/HELD/SOLD)
- **Reservas Temporales (Holds)**: TTL configurable de 8 minutos con liberación automática
- **Checkout con Idempotencia**: Prevención de cargos duplicados
- **Pago Simulado Asíncrono**: Procesamiento de pagos con transiciones atómicas de estados
- **Sala de Espera**: Sistema de cola para eventos de alta demanda con admisión por lotes
- **Streaming en Tiempo Real (SSE)**: Actualizaciones instantáneas de asientos, órdenes y cola
- **Manejo de Concurrencia**: Bloqueos optimistas y transacciones atómicas en PostgreSQL

## 📋 Requisitos

- Node.js >= 16.x
- PostgreSQL >= 13.x
- npm >= 8.x

## 🚀 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd JAVASCRIPT
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Copia el archivo `.env.example` a `.env`:

```bash
cp .env.example .env
```

Edita `.env` con tus configuraciones:

```env
# Database Configuration
DATABASE_URL=postgresql://postgres:password@localhost:5432/boleteria
DB_HOST=localhost
DB_PORT=5432
DB_NAME=boleteria
DB_USER=postgres
DB_PASSWORD=password

# Server Configuration
PORT=3000
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRES_IN=24h

# Hold Configuration (minutes)
HOLD_TTL_MINUTES=8

# Queue Configuration
QUEUE_ADMISSION_RATE_PER_SECOND=10
QUEUE_TOKEN_TTL_MINUTES=15

# Payment Configuration
PAYMENT_TIMEOUT_SECONDS=120
```

### 4. Crear base de datos PostgreSQL

```sql
CREATE DATABASE boleteria;
```

### 5. Inicializar esquema de base de datos

```bash
npm run db:init
```

Este comando:

- Crea todas las tablas necesarias
- Configura índices para optimización
- Inserta un usuario administrador por defecto

**Credenciales de Admin por defecto:**

- Email: `admin@boleteria.com`
- Password: `admin123`

## 🏃 Ejecutar la Aplicación

### Modo Desarrollo

```bash
npm run dev
```

### Modo Producción

```bash
npm start
```

La aplicación estará disponible en: `http://localhost:3000`

## 🧪 Ejecutar Tests

```bash
npm test
```

Los tests incluyen:

- **Tests Unitarios**: Validación de lógica de negocio
- **Tests de Integración**: Flujos completos de hold, checkout, pagos
- **Tests de Concurrencia**: Validación de atomicidad en operaciones concurrentes
- **Tests de TTL**: Verificación de expiración automática de holds

## 📁 Estructura del Proyecto

```
JAVASCRIPT/
├── src/
│   ├── db/
│   │   ├── pool.js              # Conexión a PostgreSQL
│   │   └── schema.sql           # Esquema de base de datos
│   ├── middleware/
│   │   ├── auth.js              # Middleware de autenticación JWT
│   │   └── errors.js            # Manejo de errores
│   ├── routes/
│   │   ├── auth.js              # Rutas de autenticación
│   │   ├── events.js            # Rutas de eventos
│   │   ├── holds.js             # Rutas de holds
│   │   ├── orders.js            # Rutas de órdenes
│   │   ├── queue.js             # Rutas de cola
│   │   └── admin.js             # Rutas de administración
│   ├── services/
│   │   ├── authService.js       # Lógica de autenticación
│   │   ├── venueService.js      # Lógica de recintos
│   │   ├── eventService.js      # Lógica de eventos
│   │   ├── holdService.js       # Lógica de holds con TTL
│   │   ├── orderService.js      # Lógica de órdenes y pagos
│   │   ├── queueService.js      # Lógica de cola
│   │   ├── sseService.js        # Server-Sent Events
│   │   └── scheduler.js         # Tareas programadas (TTL, admisión)
│   └── index.js                 # Punto de entrada
├── public/
│   ├── css/
│   │   └── styles.css           # Estilos de la aplicación
│   ├── js/
│   │   ├── api.js               # Cliente API
│   │   ├── auth.js              # Utilidades de autenticación
│   │   ├── events.js            # Listado de eventos
│   │   ├── event-detail.js      # Selección de asientos
│   │   ├── queue.js             # Sala de espera
│   │   ├── order.js             # Detalles de orden
│   │   ├── login.js             # Login
│   │   ├── register.js          # Registro
│   │   └── admin.js             # Panel admin
│   ├── index.html               # Página principal
│   ├── login.html               # Página de login
│   ├── register.html            # Página de registro
│   ├── event.html               # Página de evento
│   ├── queue.html               # Página de cola
│   ├── order.html               # Página de orden
│   └── admin.html               # Panel de admin
├── __tests__/
│   ├── auth.test.js             # Tests de autenticación
│   ├── holds.test.js            # Tests de holds
│   ├── orders.test.js           # Tests de órdenes
│   ├── concurrency.test.js      # Tests de concurrencia
│   └── queue.test.js            # Tests de cola
├── scripts/
│   └── init-db.js               # Script de inicialización de DB
├── package.json
├── jest.config.js
└── README.md
```

## 🔌 API Endpoints

### Autenticación

- `POST /auth/register` - Registrar nuevo usuario
- `POST /auth/login` - Iniciar sesión
- `POST /auth/logout` - Cerrar sesión
- `GET /auth/me` - Obtener perfil de usuario

### Eventos

- `GET /events` - Listar todos los eventos
- `GET /events/:id` - Obtener detalles de evento
- `GET /events/:id/seats` - Obtener asientos del evento
- `GET /events/:id/stream` - Stream SSE de actualizaciones del evento
- `POST /events/:id/holds` - Crear hold (reserva temporal)

### Holds

- `GET /holds/:id` - Obtener detalles de hold
- `DELETE /holds/:id` - Liberar hold manualmente

### Órdenes

- `POST /orders` - Crear orden (requiere header `X-Idempotency-Key`)
- `GET /orders/:id` - Obtener detalles de orden
- `GET /orders/user/me` - Obtener órdenes del usuario
- `GET /orders/:id/stream` - Stream SSE de actualizaciones de orden

### Cola (Queue)

- `POST /queue/events/:eventId/enter` - Entrar a la cola
- `GET /queue/:id` - Obtener estado de la cola
- `GET /queue/:id/stream` - Stream SSE de actualizaciones de cola

### Admin (requiere rol ADMIN)

#### Recintos (Venues)

- `POST /admin/venues` - Crear recinto
- `GET /admin/venues` - Listar recintos
- `GET /admin/venues/:id` - Obtener recinto
- `PUT /admin/venues/:id` - Actualizar recinto
- `DELETE /admin/venues/:id` - Eliminar recinto

#### Eventos

- `POST /admin/events` - Crear evento
- `PUT /admin/events/:id` - Actualizar evento
- `DELETE /admin/events/:id` - Eliminar evento

## 🔄 Flujos Principales

### Flujo Normal de Compra

1. Usuario se registra/inicia sesión
2. Visualiza lista de eventos disponibles
3. Selecciona un evento y ve el mapa de asientos
4. Selecciona asientos (máx 6 por compra)
5. Crea hold → Asientos pasan a estado HELD
6. Timer de 8 minutos comienza
7. Procede al checkout → Crea orden con clave de idempotencia
8. Pago se procesa asíncronamente (2-5 segundos)
9. Si pago exitoso: HELD → SOLD, usuario recibe confirmación
10. Si pago falla: HELD → AVAILABLE, asientos se liberan

### Flujo con Alta Demanda (Queue)

1. Usuario intenta acceder a evento marcado como `highDemand`
2. Sistema redirige a sala de espera
3. Usuario entra a cola y recibe posición
4. Scheduler admite usuarios por lotes (10/segundo configurable)
5. Al ser admitido, recibe `queueToken` con TTL de 15 minutos
6. Con token válido, puede crear holds
7. Continúa flujo normal de compra

### Expiración Automática (TTL)

- **Scheduler** ejecuta cada 30 segundos
- Busca holds con `expires_at < NOW()`
- Libera asientos: HELD → AVAILABLE
- Marca órdenes PENDING como EXPIRED
- Emite eventos SSE `SeatReleased`

## 🗄️ Modelo de Datos

### Principales Tablas

- **users**: Usuarios del sistema (USER/ADMIN)
- **venues**: Recintos con layout de asientos
- **seats**: Asientos físicos por recinto
- **events**: Eventos con fecha, estado, highDemand flag
- **price_tiers**: Precios por sección y evento
- **seat_statuses**: Estado actual de cada asiento por evento (AVAILABLE/HELD/SOLD)
- **holds**: Reservas temporales con TTL
- **orders**: Órdenes de compra con estados e idempotencia
- **payment_attempts**: Intentos de pago
- **queue_entries**: Entradas en sala de espera

### Estados y Transiciones

#### Asientos (seat_statuses.status)

```
AVAILABLE → HELD (al crear hold)
HELD → AVAILABLE (al expirar hold o liberar manualmente)
HELD → SOLD (al confirmar pago exitoso)
```

#### Órdenes (orders.status)

```
PENDING → PAID (pago exitoso)
PENDING → FAILED (pago rechazado)
PENDING → EXPIRED (hold expiró antes de pagar)
```

#### Eventos (events.status)

```
EN_VENTA (tickets disponibles)
AGOTADO (todos los asientos vendidos)
EN_ESPERA (configurado manualmente)
```

## 🔒 Reglas de Negocio

### Límites

- Máximo 6 asientos por orden
- Máximo 8 asientos por usuario y evento (entre HELD y SOLD)
- TTL de holds: 8 minutos (configurable)
- Timeout de pago: 120 segundos (configurable)

### Atomicidad

- Holds son todo-o-nada: si un asiento falla, se hace rollback completo
- Pagos exitosos marcan todos los asientos como SOLD en una sola transacción
- Uso de `SELECT FOR UPDATE` para evitar race conditions

### Idempotencia

- Header `X-Idempotency-Key` requerido en POST /orders
- Misma clave para mismo usuario+evento retorna la misma orden
- Previene cargos duplicados

### Concurrencia

- Bloqueo optimista con columna `version` en seat_statuses
- Actualización condicional: solo si estado y versión coinciden
- Transacciones aisladas para operaciones críticas

## 📊 Tiempos y Formato

Todos los tiempos se manejan en **UTC** y formato **ISO-8601**:

```javascript
// Ejemplo de fecha
"2025-10-19T15:30:00.000Z";
```

## 🎨 Frontend

El frontend está desarrollado en HTML, CSS y JavaScript vanilla (sin frameworks):

- **Responsive**: Adaptable a dispositivos móviles
- **Real-time**: Actualización automática vía SSE
- **Interactive**: Mapa de asientos con selección visual
- **Timer**: Contador regresivo de TTL de holds

### Páginas Principales

- `/` - Listado de eventos
- `/login` - Inicio de sesión
- `/register` - Registro de usuario
- `/event.html?id={id}` - Selección de asientos
- `/queue.html?id={id}` - Sala de espera
- `/order.html?id={id}` - Estado de orden
- `/admin` - Panel de administración (solo ADMIN)

## 🔧 Configuración de Producción

### Variables de Entorno Críticas

```env
NODE_ENV=production
JWT_SECRET=<generar-secreto-fuerte-aleatorio>
DATABASE_URL=<connection-string-produccion>
```

### Recomendaciones

1. **PostgreSQL**: Usar pool de conexiones adecuado para carga esperada
2. **JWT_SECRET**: Generar secreto fuerte de 256 bits mínimo
3. **HTTPS**: Usar certificado SSL/TLS en producción
4. **Rate Limiting**: Implementar límite de peticiones por IP
5. **Logs**: Configurar sistema de logs centralizado
6. **Monitoreo**: Implementar health checks y métricas

## 🐛 Troubleshooting

### Base de datos no conecta

```bash
# Verificar que PostgreSQL esté corriendo
sudo service postgresql status

# Verificar credenciales en .env
psql -U postgres -d boleteria
```

### Tests fallan

```bash
# Asegurarse de tener base de datos de test
createdb boleteria_test

# Limpiar y reiniciar
npm run db:init
npm test
```

### Holds no expiran

```bash
# Verificar que el scheduler esté activo
# Ver logs del servidor: "Scheduler started successfully"
```

## 📝 Notas de Desarrollo

- Los tests usan la misma base de datos configurada en `.env`
- El pago simulado tiene 90% de tasa de éxito
- El scheduler se inicia automáticamente con el servidor
- SSE requiere conexión HTTP keep-alive

## 📄 Licencia

ISC

## 👥 Contribución

Este proyecto es para fines educativos/demostración.

---

**Desarrollado con Node.js, PostgreSQL, y JavaScript vanilla**
