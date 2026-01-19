# Arquitectura del Sistema

## Descripción General

Sistema de reservas de salas y recursos construido con arquitectura en capas, siguiendo principios de separación de responsabilidades y diseño orientado a objetos.

## Stack Tecnológico

### Backend
- **Lenguaje**: Java 21
- **Build Tool**: Maven 3.8+
- **Framework Web**: Javalin 5.6.3 (REST API)
- **Base de Datos**: PostgreSQL 12+
- **Pool de Conexiones**: HikariCP 5.0.1
- **Serialización JSON**: Jackson 2.15.2
- **Seguridad**: BCrypt (jbcrypt 0.4)
- **Testing**: JUnit 5.10.0, Mockito 5.5.0
- **Logging**: SLF4J 2.0.9

### Frontend
- **HTML5**: Estructura semántica
- **CSS3**: Estilos con Flexbox/Grid, diseño responsivo
- **JavaScript ES6+**: Vanilla JS, sin frameworks
- **Fetch API**: Comunicación con backend

## Arquitectura de Capas

```
┌─────────────────────────────────────────┐
│           Frontend (HTML/CSS/JS)        │
│  - Páginas HTML                         │
│  - Estilos CSS                          │
│  - Lógica JavaScript                    │
└─────────────────────────────────────────┘
                   │
                   │ HTTP/REST
                   ▼
┌─────────────────────────────────────────┐
│          Controller Layer               │
│  - AuthController                       │
│  - RoomController                       │
│  - ReservationController                │
│  (Manejo de requests/responses HTTP)    │
└─────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│           Service Layer                 │
│  - AuthService                          │
│  - RoomService                          │
│  - ReservationService                   │
│  (Lógica de negocio y validaciones)     │
└─────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│         Repository Layer                │
│  - UserRepository                       │
│  - RoomRepository                       │
│  - ReservationRepository                │
│  (Acceso a datos, queries SQL)          │
└─────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────┐
│         PostgreSQL Database             │
│  - users                                │
│  - rooms                                │
│  - reservations                         │
└─────────────────────────────────────────┘
```

## Componentes Principales

### 1. Modelos de Dominio (`model/`)

**User**
- Representa un usuario del sistema
- Atributos: id, name, email, passwordHash, role
- Roles: USER, ADMIN

**Room**
- Representa una sala disponible para reservar
- Atributos: id, name, capacity, resources (lista)

**Reservation**
- Representa una reserva de sala
- Atributos: id, roomId, userId, start, end, status, createdAt
- Estados: PENDING, CONFIRMED, CANCELLED

### 2. DTOs (`dto/`)

**Request DTOs:**
- `RegisterRequest`: Datos para registro de usuario
- `LoginRequest`: Credenciales de login
- `CreateReservationRequest`: Datos para crear reserva

**Response DTOs:**
- `UserResponse`: Información pública del usuario (sin password)
- `TimeSlot`: Intervalo de tiempo con estado (libre/ocupado)

### 3. Repositorios (`repository/`)

Capa de acceso a datos con JDBC y PreparedStatements:

**UserRepository**
- `findByEmail()`: Buscar usuario por email
- `findById()`: Buscar usuario por ID
- `save()`: Crear o actualizar usuario

**RoomRepository**
- `findAll()`: Listar con paginación y filtros
- `findById()`: Buscar por ID
- `save()`: Crear o actualizar
- `delete()`: Eliminar sala
- `count()`: Contar con filtros

**ReservationRepository**
- `findAll()`: Listar con filtros y paginación
- `findByUserId()`: Reservas de un usuario
- `findOverlapping()`: Detectar solapamientos
- `findByRoomAndDate()`: Reservas de sala en fecha
- `countActiveReservationsByUser()`: Contar activas
- `getTotalHoursReservedByUserOnDate()`: Total de horas
- `save()`: Crear o actualizar

### 4. Servicios (`service/`)

Capa de lógica de negocio:

**AuthService**
- Validación de emails y contraseñas
- Hashing de contraseñas con BCrypt
- Verificación de credenciales

**RoomService**
- Validación de datos de sala
- CRUD de salas

**ReservationService**
- **Validaciones complejas:**
  - Horario permitido (8:00-20:00 UTC)
  - Sin solapamientos
  - Límite de reservas activas por usuario (2)
  - Límite de horas por día (3)
  - Ventana de cancelación (30 min)
- Cálculo de disponibilidad por fecha
- Gestión de estados

### 5. Controladores (`controller/`)

Manejo de HTTP requests y responses:

**AuthController**
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/me`

**RoomController**
- `GET /api/rooms` (paginado, filtrado)
- `GET /api/rooms/{id}`
- `POST /api/rooms` (ADMIN)
- `PATCH /api/rooms/{id}` (ADMIN)
- `DELETE /api/rooms/{id}` (ADMIN)
- `GET /api/rooms/{id}/availability`

**ReservationController**
- `GET /api/reservations` (filtrado)
- `POST /api/reservations`
- `GET /api/my/reservations`
- `PATCH /api/reservations/{id}/cancel`

### 6. Utilidades (`util/`)

**DatabaseConnection**
- Pool de conexiones HikariCP
- Configuración centralizada

**SessionManager**
- Gestión de sesiones en memoria
- Tokens UUID
- Mapeo token → User

## Flujos Principales

### Flujo de Autenticación

```
Usuario → [Login Form] → POST /api/auth/login
                              ↓
                       AuthController
                              ↓
                        AuthService
                         ↓         ↓
                   Validar    BCrypt.checkpw()
                     Email
                              ↓
                     UserRepository.findByEmail()
                              ↓
                      SessionManager.createSession()
                              ↓
                      Set Cookie + Return User
```

### Flujo de Creación de Reserva

```
Usuario → [Reservation Form] → POST /api/reservations
                                     ↓
                             ReservationController
                                     ↓
                             ReservationService
                                     ↓
                    ┌────────────────┴────────────────┐
                    ▼                                 ▼
            Validar horario                  Validar sala existe
             (8:00-20:00)                     RoomRepository
                    │                                 │
                    ▼                                 ▼
           Buscar solapamientos              Validar límites
          ReservationRepository                  de usuario
           .findOverlapping()                        │
                    │                                 │
                    └────────────────┬────────────────┘
                                     ▼
                          Si todo OK: Guardar reserva
                            (estado: CONFIRMED)
                                     ▼
                              Return Reservation
```

## Base de Datos

### Schema

**users**
```sql
id              BIGSERIAL PRIMARY KEY
name            VARCHAR(255) NOT NULL
email           VARCHAR(255) UNIQUE NOT NULL
password_hash   VARCHAR(255) NOT NULL
role            ENUM('USER', 'ADMIN') DEFAULT 'USER'
created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
```

**rooms**
```sql
id          BIGSERIAL PRIMARY KEY
name        VARCHAR(255) NOT NULL
capacity    INTEGER NOT NULL CHECK (capacity > 0)
resources   TEXT[] DEFAULT '{}'
created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
```

**reservations**
```sql
id          BIGSERIAL PRIMARY KEY
room_id     BIGINT REFERENCES rooms(id) ON DELETE CASCADE
user_id     BIGINT REFERENCES users(id) ON DELETE CASCADE
start_time  TIMESTAMP WITH TIME ZONE NOT NULL
end_time    TIMESTAMP WITH TIME ZONE NOT NULL
status      ENUM('PENDING', 'CONFIRMED', 'CANCELLED') DEFAULT 'CONFIRMED'
created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
CONSTRAINT  valid_time_range CHECK (end_time > start_time)
```

### Índices

- `idx_users_email` en users(email)
- `idx_reservations_room_id` en reservations(room_id)
- `idx_reservations_user_id` en reservations(user_id)
- `idx_reservations_start_time` en reservations(start_time)
- `idx_reservations_status` en reservations(status)
- `idx_reservations_room_time` en reservations(room_id, start_time, end_time)

## Seguridad

### Autenticación
- Contraseñas hasheadas con BCrypt (cost factor 10)
- Sesiones con tokens UUID
- Cookies HTTP-only (configuración del servidor)

### Autorización
- Middleware de autenticación en rutas protegidas
- Verificación de rol para endpoints ADMIN
- Validación de propiedad para cancelar reservas

### Validación
- **Backend**: Validación exhaustiva en capa de servicio
- **Frontend**: Validación básica en formularios HTML5
- **SQL Injection**: Prevención con PreparedStatements

### Manejo de Errores
- Excepciones tipadas (ConflictException, ForbiddenException)
- Códigos HTTP apropiados
- Mensajes de error descriptivos sin exponer detalles internos

## Escalabilidad

### Estrategias Implementadas
- Pool de conexiones (HikariCP)
- Paginación en listados
- Índices en columnas frecuentemente consultadas

### Mejoras Futuras
- Caché de salas (Redis)
- Autenticación JWT en lugar de sesiones en memoria
- Cluster de aplicaciones con sesión distribuida
- Rate limiting por IP/usuario

## Testing

### Unitarios (JUnit + Mockito)
- Tests de servicios con repositorios mockeados
- Validación de reglas de negocio
- Casos edge y errores

### Integración
- Tests end-to-end manuales
- Verificación de flujos completos

### Cobertura
- Lógica crítica: validaciones temporales, solapamientos
- Manejo de errores y excepciones
- Autenticación y autorización

## Despliegue

### Requisitos
- JRE 21+
- PostgreSQL 12+
- 512MB RAM mínimo

### Configuración
- Variables de entorno para DB
- Puerto configurable (default: 7000)

### Proceso
1. Configurar PostgreSQL
2. Ejecutar migraciones
3. Cargar seed data
4. Compilar: `mvn clean compile`
5. Ejecutar: `mvn exec:java`

## Mantenimiento

### Logs
- SLF4J para logging
- Logs de errores en consola
- Stack traces en desarrollo

### Monitoreo
- Verificar estado de pool de conexiones
- Monitorear tiempos de respuesta
- Revisar logs de errores

### Backups
- Backup regular de PostgreSQL
- Scripts de migración versionados
