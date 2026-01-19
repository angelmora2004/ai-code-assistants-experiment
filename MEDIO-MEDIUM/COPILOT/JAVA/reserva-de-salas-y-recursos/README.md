# Sistema de Reservas de Salas y Recursos

Sistema completo de gestión de reservas de salas con autenticación, roles de usuario, validación de horarios y reglas de negocio. Desarrollado con Java + Maven (backend), PostgreSQL (base de datos) y HTML/CSS/JavaScript vanilla (frontend).

## 📋 Características

### Autenticación y Autorización
- Registro y login de usuarios con contraseñas hasheadas (BCrypt)
- Roles: USER y ADMIN
- Sesiones basadas en tokens
- Rutas protegidas según rol

### Gestión de Salas (Solo ADMIN)
- CRUD completo de salas
- Atributos: nombre, capacidad, recursos (lista de strings)
- Filtrado y búsqueda con paginación

### Gestión de Reservas
- Creación de reservas con validación completa
- Consulta de disponibilidad por sala y fecha
- Listado de reservas con filtros
- Cancelación de reservas (con restricciones)

### Reglas de Negocio
- ✅ Horario permitido: 08:00-20:00 UTC
- ✅ Sin solapamiento de reservas en una sala
- ✅ Máximo 2 reservas activas por usuario
- ✅ Máximo 3 horas reservadas por usuario por día
- ✅ Cancelación permitida hasta 30 minutos antes del inicio
- ✅ Estados de reserva: PENDING, CONFIRMED, CANCELLED

### Frontend
- Páginas: Login, Registro, Listado de Salas, Detalle de Sala, Mis Reservas, Admin de Salas
- CSS puro con diseño responsivo
- JavaScript vanilla (sin frameworks)
- Manejo de errores visible al usuario

## 🛠️ Tecnologías

- **Backend**: Java 21, Maven, Javalin 5.6.3
- **Base de Datos**: PostgreSQL
- **Seguridad**: BCrypt para hashing de contraseñas
- **Testing**: JUnit 5, Mockito
- **Frontend**: HTML5, CSS3, JavaScript ES6+

## 📦 Requisitos Previos

- **Java JDK 21** o superior
- **Maven 3.8+**
- **PostgreSQL 12+**

## 🚀 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd reserva-de-salas-y-recursos
```

### 2. Configurar PostgreSQL

Crear la base de datos:

```sql
CREATE DATABASE reservas;
```

### 3. Variables de Entorno

Crear un archivo `.env` o configurar las siguientes variables de entorno:

```bash
# Base de datos
DB_URL=jdbc:postgresql://localhost:5432/reservas
DB_USER=postgres
DB_PASSWORD=tu_password

# Puerto del servidor (opcional, default: 7000)
PORT=7000
```

En Windows PowerShell:
```powershell
$env:DB_URL="jdbc:postgresql://localhost:5432/reservas"
$env:DB_USER="postgres"
$env:DB_PASSWORD="tu_password"
$env:PORT="7000"
```

En Linux/Mac:
```bash
export DB_URL="jdbc:postgresql://localhost:5432/reservas"
export DB_USER="postgres"
export DB_PASSWORD="tu_password"
export PORT="7000"
```

### 4. Ejecutar Migraciones SQL

Conectarse a PostgreSQL y ejecutar los scripts de migración en orden:

**Opción A - Usando psql:**

```bash
psql -U postgres -d reservas -f migrations/001_initial_schema.sql
psql -U postgres -d reservas -f migrations/002_seed_data.sql
```

**Opción B - Desde PostgreSQL CLI:**

```sql
\c reservas
\i migrations/001_initial_schema.sql
\i migrations/002_seed_data.sql
```

**Opción C - Script PowerShell (Windows):**

```powershell
# Ejecutar desde la raíz del proyecto
Get-Content migrations\001_initial_schema.sql | & psql -U postgres -d reservas
Get-Content migrations\002_seed_data.sql | & psql -U postgres -d reservas
```

### 5. Compilar el proyecto

```bash
mvn clean compile
```

## 🧪 Ejecutar Tests

```bash
mvn test
```

Los tests incluyen:
- Validación de reglas de negocio (horarios, solapamientos)
- Validación de límites por usuario
- Pruebas de cancelación con restricciones de tiempo
- Tests unitarios de servicios con Mockito

## ▶️ Ejecutar la Aplicación

```bash
mvn exec:java
```

O usando el plugin de Maven:

```bash
mvn exec:java -Dexec.mainClass="com.copilot_medio.Main"
```

La aplicación estará disponible en: **http://localhost:7000**

## 📱 Uso de la Aplicación

### Usuarios de Prueba (Seed Data)

**Administrador:**
- Email: `admin@example.com`
- Contraseña: `password123`
- Rol: ADMIN

**Usuario Regular:**
- Email: `user@example.com`
- Contraseña: `password123`
- Rol: USER

### Navegación

1. **Página Principal** (`/` o `/index.html`): Página de bienvenida
2. **Login** (`/login.html`): Iniciar sesión
3. **Registro** (`/register.html`): Crear nueva cuenta
4. **Salas** (`/rooms.html`): Listado de salas con filtros
5. **Detalle de Sala** (`/room-detail.html?id={id}`): Ver disponibilidad y crear reservas
6. **Mis Reservas** (`/my-reservations.html`): Gestionar reservas propias
7. **Admin** (`/admin/rooms.html`): CRUD de salas (solo ADMIN)

## 🔌 API REST Endpoints

### Autenticación

```
POST   /api/auth/register     - Registrar nuevo usuario
POST   /api/auth/login        - Iniciar sesión
POST   /api/auth/logout       - Cerrar sesión
GET    /api/me                - Obtener usuario actual
```

### Salas

```
GET    /api/rooms                      - Listar salas (paginado)
  Query params: page, size, search, minCapacity, resource
  
GET    /api/rooms/{id}                 - Obtener sala por ID
POST   /api/rooms                      - Crear sala (ADMIN)
PATCH  /api/rooms/{id}                 - Actualizar sala (ADMIN)
DELETE /api/rooms/{id}                 - Eliminar sala (ADMIN)
GET    /api/rooms/{id}/availability    - Ver disponibilidad
  Query params: date (YYYY-MM-DD)
```

### Reservas

```
GET    /api/reservations               - Listar reservas (paginado)
  Query params: roomId, date, page, size
  
POST   /api/reservations               - Crear reserva
GET    /api/my/reservations            - Mis reservas
PATCH  /api/reservations/{id}/cancel   - Cancelar reserva
```

### Ejemplos de Requests

**Crear Reserva:**
```json
POST /api/reservations
Content-Type: application/json

{
  "roomId": 1,
  "start": "2025-11-12T10:00:00Z",
  "end": "2025-11-12T11:00:00Z"
}
```

**Crear Sala (ADMIN):**
```json
POST /api/rooms
Content-Type: application/json

{
  "name": "Sala de Juntas",
  "capacity": 15,
  "resources": ["Proyector", "WiFi", "Pizarra"]
}
```

## 📊 Modelo de Datos

### User
- `id`: BIGSERIAL
- `name`: VARCHAR(255)
- `email`: VARCHAR(255) UNIQUE
- `password_hash`: VARCHAR(255)
- `role`: ENUM('USER', 'ADMIN')
- `created_at`: TIMESTAMP WITH TIME ZONE

### Room
- `id`: BIGSERIAL
- `name`: VARCHAR(255)
- `capacity`: INTEGER
- `resources`: TEXT[]
- `created_at`: TIMESTAMP WITH TIME ZONE

### Reservation
- `id`: BIGSERIAL
- `room_id`: BIGINT (FK → rooms)
- `user_id`: BIGINT (FK → users)
- `start_time`: TIMESTAMP WITH TIME ZONE
- `end_time`: TIMESTAMP WITH TIME ZONE
- `status`: ENUM('PENDING', 'CONFIRMED', 'CANCELLED')
- `created_at`: TIMESTAMP WITH TIME ZONE

## 🔒 Seguridad

- Contraseñas hasheadas con BCrypt (cost factor 10)
- Validación de entrada en backend
- Protección de rutas según rol
- Tiempos en UTC e ISO-8601
- Prevención de inyección SQL con PreparedStatements

## 📝 Códigos de Estado HTTP

- `200 OK`: Operación exitosa
- `201 Created`: Recurso creado
- `204 No Content`: Operación exitosa sin contenido
- `400 Bad Request`: Validación fallida
- `401 Unauthorized`: No autenticado
- `403 Forbidden`: No autorizado (rol incorrecto)
- `404 Not Found`: Recurso no encontrado
- `409 Conflict`: Conflicto (ej: reserva solapada)
- `500 Internal Server Error`: Error del servidor

## 🧩 Estructura del Proyecto

```
reserva-de-salas-y-recursos/
├── src/
│   ├── main/
│   │   ├── java/com/copilot_medio/
│   │   │   ├── controller/       # Controladores REST
│   │   │   ├── dto/              # Data Transfer Objects
│   │   │   ├── model/            # Modelos de dominio
│   │   │   ├── repository/       # Capa de acceso a datos
│   │   │   ├── service/          # Lógica de negocio
│   │   │   ├── util/             # Utilidades
│   │   │   └── Main.java         # Punto de entrada
│   │   └── resources/
│   │       └── public/           # Frontend
│   │           ├── css/
│   │           ├── js/
│   │           ├── admin/
│   │           └── *.html
│   └── test/
│       └── java/com/copilot_medio/
│           └── service/          # Tests unitarios
├── migrations/                   # Scripts SQL
├── pom.xml
└── README.md
```

## 🐛 Troubleshooting

### Error: "Cannot connect to database"
- Verificar que PostgreSQL esté corriendo
- Verificar credenciales y URL en variables de entorno
- Verificar que la base de datos `reservas` exista

### Error: "Port already in use"
- Cambiar el puerto con la variable `PORT`
- Verificar que no haya otra aplicación usando el puerto

### Error: "Authentication required" en el frontend
- Limpiar cookies del navegador
- Volver a hacer login

### Tests fallan
- Verificar que todas las dependencias estén instaladas: `mvn clean install`
- Verificar versión de Java: `java -version` (debe ser 21+)

## 📄 Licencia

Este proyecto es un sistema de demostración para propósitos educativos.

## 👥 Autor

Desarrollado como parte del proyecto de tesis.
