# Sistema de Reservas de Salas y Recursos

Sistema completo de gestión de reservas de salas con autenticación, roles de usuario, validación de horarios y límites de reserva. Desarrollado con Node.js, PostgreSQL y frontend vanilla (HTML/CSS/JavaScript).

## 🚀 Características

### Funcionalidades Principales

- **Autenticación y Autorización**

  - Registro y login de usuarios con hash de contraseñas (bcrypt)
  - Roles: USER y ADMIN
  - Sesiones persistentes con PostgreSQL
  - Rutas protegidas según rol

- **Gestión de Salas**

  - CRUD completo (solo ADMIN)
  - Listado con paginación y filtros (nombre, capacidad, recursos)
  - Visualización de disponibilidad por fecha

- **Sistema de Reservas**

  - Crear reservas con validación de horarios
  - Cancelación con restricción de tiempo (30 min antes)
  - Estados: PENDING, CONFIRMED, CANCELLED
  - Validación de solapamientos
  - Límites por usuario:
    - Máximo 2 reservas activas
    - Máximo 3 horas de reserva por día

- **Reglas de Negocio**
  - Horario permitido: 08:00 - 20:00 UTC
  - Sin solapamientos en una misma sala
  - Cancelación hasta 30 minutos antes del inicio
  - Todas las fechas en formato ISO-8601 (UTC)

### Frontend

- HTML/CSS/JavaScript vanilla (sin frameworks)
- SPA con routing del lado del cliente
- Diseño responsivo
- Validación de formularios
- Manejo de errores visible
- Páginas:
  - Login/Registro
  - Listado de salas con filtros
  - Detalle de sala con disponibilidad
  - Mis reservas
  - Panel de administración (ADMIN)

## 📋 Requisitos

- Node.js >= 16.x
- PostgreSQL >= 12.x
- npm >= 7.x

## 🛠️ Instalación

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

Crear un archivo `.env` en la raíz del proyecto (copiar desde `.env.example`):

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=room_reservations
DB_USER=postgres
DB_PASSWORD=postgres

# Server Configuration
PORT=3000
NODE_ENV=development

# Session Configuration
SESSION_SECRET=change-this-secret-in-production-please-use-a-long-random-string
```

### 4. Crear la base de datos

Conectarse a PostgreSQL y crear la base de datos:

```bash
psql -U postgres
```

```sql
CREATE DATABASE room_reservations;
\q
```

### 5. Ejecutar migraciones

```bash
npm run migrate
```

Esto creará todas las tablas necesarias:

- `users` - Usuarios del sistema
- `rooms` - Salas disponibles
- `reservations` - Reservas
- `session` - Sesiones de usuario

### 6. Cargar datos iniciales (seed)

```bash
npm run seed
```

Esto creará:

- 2 usuarios de prueba:
  - **Admin**: email: `admin@example.com`, password: `admin123`
  - **Usuario**: email: `user@example.com`, password: `user123`
- 3 salas de ejemplo
- 3 reservas de muestra

## 🚀 Ejecución

### Modo desarrollo

```bash
npm run dev
```

### Modo producción

```bash
npm start
```

La aplicación estará disponible en: `http://localhost:3000`

## 🧪 Tests

Ejecutar todos los tests:

```bash
npm test
```

Los tests incluyen:

- **Tests unitarios**: Validación de utilidades de fecha/hora
- **Tests de integración**:
  - Autenticación (registro, login, logout)
  - Gestión de salas (CRUD)
  - Reservas (creación, validación, cancelación)
  - Reglas de negocio (solapamientos, límites, horarios)

### Configuración de tests

Los tests requieren una base de datos PostgreSQL en ejecución. Asegúrate de que las variables de entorno en `.env` apunten a tu base de datos de desarrollo/test.

## 📁 Estructura del Proyecto

```
JAVASCRIPT/
├── migrations/              # Migraciones SQL
│   └── 001_initial_schema.sql
├── scripts/                 # Scripts de utilidad
│   ├── migrate.js          # Ejecutar migraciones
│   └── seed.js             # Cargar datos iniciales
├── src/                     # Código fuente del backend
│   ├── config/
│   │   └── database.js     # Configuración de PostgreSQL
│   ├── controllers/        # Controladores
│   │   ├── authController.js
│   │   ├── roomController.js
│   │   └── reservationController.js
│   ├── middleware/         # Middlewares
│   │   └── auth.js         # Autenticación y autorización
│   ├── models/             # Modelos de datos
│   │   ├── User.js
│   │   ├── Room.js
│   │   └── Reservation.js
│   ├── routes/             # Definición de rutas
│   │   ├── authRoutes.js
│   │   ├── roomRoutes.js
│   │   └── reservationRoutes.js
│   ├── utils/              # Utilidades
│   │   └── dateUtils.js    # Funciones de fecha/hora
│   └── server.js           # Servidor Express
├── public/                  # Frontend
│   ├── css/
│   │   └── styles.css      # Estilos
│   ├── js/
│   │   ├── api.js          # Cliente API
│   │   ├── auth.js         # Gestión de autenticación
│   │   ├── router.js       # Router del cliente
│   │   └── app.js          # Inicialización
│   └── index.html          # HTML principal
├── tests/                   # Tests
│   ├── dateUtils.test.js
│   ├── auth.test.js
│   └── reservations.test.js
├── .env.example            # Ejemplo de variables de entorno
├── .gitignore
├── jest.config.js          # Configuración de Jest
├── package.json
└── README.md
```

## 🔌 API REST

### Autenticación

- `POST /auth/register` - Registrar nuevo usuario
- `POST /auth/login` - Iniciar sesión
- `POST /auth/logout` - Cerrar sesión
- `GET /auth/me` - Obtener usuario actual

### Salas

- `GET /rooms` - Listar salas (con filtros y paginación)
  - Query params: `search`, `minCapacity`, `resource`, `page`, `size`
- `GET /rooms/:id` - Obtener detalle de sala
- `POST /rooms` - Crear sala (ADMIN)
- `PATCH /rooms/:id` - Actualizar sala (ADMIN)
- `DELETE /rooms/:id` - Eliminar sala (ADMIN)
- `GET /rooms/:id/availability?date=YYYY-MM-DD` - Ver disponibilidad

### Reservas

- `POST /reservations` - Crear reserva
  - Body: `{ roomId, start, end }` (ISO-8601 UTC)
- `GET /reservations` - Listar reservas
  - Query params: `roomId`, `date`, `page`, `size`
- `GET /my/reservations` - Mis reservas
- `PATCH /reservations/:id/cancel` - Cancelar reserva

## 💾 Base de Datos

### Modelo de datos

**users**

- id (serial, PK)
- name (varchar)
- email (varchar, unique)
- password_hash (varchar)
- role (varchar: USER, ADMIN)
- created_at, updated_at (timestamp)

**rooms**

- id (serial, PK)
- name (varchar)
- capacity (integer)
- resources (text[])
- created_at, updated_at (timestamp)

**reservations**

- id (serial, PK)
- room_id (FK → rooms)
- user_id (FK → users)
- start_time (timestamp with time zone)
- end_time (timestamp with time zone)
- status (varchar: PENDING, CONFIRMED, CANCELLED)
- created_at, updated_at (timestamp)

## ⚙️ Configuración de Producción

### Variables de entorno recomendadas

```env
NODE_ENV=production
PORT=3000
SESSION_SECRET=<generate-a-long-random-string>
DB_HOST=<production-db-host>
DB_PORT=5432
DB_NAME=room_reservations
DB_USER=<production-db-user>
DB_PASSWORD=<secure-password>
```

### Seguridad

- Las contraseñas se hashean con bcrypt (10 rounds)
- Las sesiones usan cookies httpOnly
- CORS configurado según necesidad
- Validación de entrada en todas las rutas
- Prepared statements para prevenir SQL injection

## 🐛 Solución de Problemas

### Error de conexión a la base de datos

Verificar que PostgreSQL está ejecutándose:

```bash
# Windows
pg_ctl status

# Linux/Mac
sudo systemctl status postgresql
```

Verificar credenciales en `.env`

### Los tests fallan

Asegurarse de que la base de datos está accesible y las migraciones se han ejecutado.

### Puerto en uso

Cambiar el `PORT` en `.env` a otro disponible.

## 📝 Notas de Desarrollo

- Todas las fechas se manejan en UTC (ISO-8601)
- El horario de reservas es 08:00 - 20:00 UTC
- Los límites por usuario son: 2 reservas activas, 3 horas/día
- La cancelación requiere mínimo 30 minutos de anticipación
- Las sesiones expiran después de 30 días

## 📄 Licencia

ISC

## 👤 Autor

Angel Mora

---

**¡Importante!** Recuerda cambiar el `SESSION_SECRET` en producción por un string aleatorio largo y seguro.
