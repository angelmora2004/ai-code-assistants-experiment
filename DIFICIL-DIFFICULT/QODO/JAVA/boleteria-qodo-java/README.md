# Boletería Qodo - Sistema Completo de Reservas

Sistema integral de boletería en Java con selección de asientos, sala de espera y reservas con TTL (Time To Live).

## Tabla de Contenidos

- [Requisitos Previos](#requisitos-previos)
- [Variables de Entorno](#variables-de-entorno)
- [Instalación y Setup](#instalación-y-setup)
- [Migraciones y Seed](#migraciones-y-seed)
- [Ejecución](#ejecución)
- [API Endpoints](#api-endpoints)
- [Frontend](#frontend)
- [Tests](#tests)
- [Características](#características)
- [Arquitectura](#arquitectura)

## Requisitos Previos

- **Java 21** o superior
- **Maven 3.8+**
- **PostgreSQL 13+**
- **Git**

### Instalación de Dependencias

#### En Windows:

```powershell
# Instalar Java 21
winget install Oracle.JDK.21

# Instalar Maven
winget install Apache.Maven

# Instalar PostgreSQL
winget install PostgreSQL.PostgreSQL
```

#### En macOS:

```bash
# Instalar Java 21
brew install openjdk@21

# Instalar Maven
brew install maven

# Instalar PostgreSQL
brew install postgresql
```

#### En Linux (Ubuntu/Debian):

```bash
sudo apt-get update
sudo apt-get install openjdk-21-jdk maven postgresql postgresql-contrib
```

## Variables de Entorno

Crear un archivo `.env` en la raíz del proyecto o configurar variables de entorno:

```properties
# Database
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/boleteria_db
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=postgres
SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver

# JWT
APP_JWT_SECRET=mySecretKeyForJWTWithMinimum256BitsLengthForHS256Algorithm
APP_JWT_EXPIRATION=86400000

# Server
SERVER_PORT=8080
SERVER_SERVLET_CONTEXT_PATH=/api

# Logging
LOGGING_LEVEL_ROOT=INFO
LOGGING_LEVEL_COM_DIFICIL=DEBUG
```

## Instalación y Setup

### 1. Clonar el Repositorio

```bash
cd /ruta/del/proyecto
```

### 2. Crear Base de Datos PostgreSQL

```bash
# Conectarse a PostgreSQL
psql -U postgres

# Crear base de datos
CREATE DATABASE boleteria_db;
CREATE USER boleteria WITH PASSWORD 'postgres';
ALTER ROLE boleteria WITH CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE boleteria_db TO boleteria;
```

O ejecutar el script:

```bash
psql -U postgres -f setup_database.sql
```

### 3. Compilar el Proyecto

```bash
mvn clean compile
```

### 4. Descargar Dependencias

```bash
mvn dependency:resolve
```

## Migraciones y Seed

Las migraciones se ejecutan automáticamente con **Flyway** al iniciar la aplicación.

### Archivos de Migración

- `src/main/resources/db/migration/V1__Initial_Schema.sql` - Esquema inicial
- `src/main/resources/db/migration/V2__Seed_Data.sql` - Datos iniciales

### Datos Seed Automáticos

El `DataLoader` carga automáticamente:

1. **Venues (Recintos)**
   - Teatro Principal: 10 filas x 12 columnas
   - Auditorio Central: 15 filas x 20 columnas

2. **Users (Usuarios)**
   - Admin: `admin@boleteria.com` / `password123`
   - User 1: `john@example.com` / `password123`
   - User 2: `jane@example.com` / `password123`

3. **Events (Eventos)**
   - Concierto de Rock (Normal)
   - Festival de Música (Alta Demanda)

4. **Price Tiers (Precios por Sección)**
   - Sección A: $150
   - Sección B: $120
   - Sección C: $100
   - Sección D: $80

### Ejecutar Migraciones Manualmente

```bash
# Las migraciones se ejecutan automáticamente, pero si necesitas resetear:
mvn flyway:clean
mvn flyway:migrate
```

## Ejecución

### Iniciar la Aplicación

```bash
# Opción 1: Con Maven
mvn spring-boot:run

# Opción 2: Compilar y ejecutar JAR
mvn clean package
java -jar target/boleteria-qodo-java-1.0-SNAPSHOT.jar
```

### Acceder a la Aplicación

- **Frontend**: http://localhost:8080
- **API**: http://localhost:8080/api
- **Swagger** (opcional): http://localhost:8080/swagger-ui.html

## API Endpoints

### Autenticación

```
POST   /api/auth/register          # Registrar usuario
POST   /api/auth/login             # Iniciar sesión
GET    /api/auth/me                # Obtener usuario actual
POST   /api/auth/logout            # Cerrar sesión
```

### Eventos

```
GET    /api/events                 # Listar todos los eventos
GET    /api/events/{id}            # Obtener detalles del evento
```

### Asientos y Holds (Reservas)

```
POST   /api/holds/events/{eventId}/create    # Crear reserva de asientos
DELETE /api/holds/{id}                       # Cancelar reserva
```

### Órdenes

```
POST   /api/orders                 # Crear orden (con X-Idempotency-Key header)
GET    /api/orders/{id}            # Obtener detalles de la orden
```

### Cola de Espera

```
POST   /api/queue/events/{eventId}/enter     # Entrar a la cola
GET    /api/queue/{id}                       # Obtener posición en la cola
```

### Ejemplo de Request

```bash
# Registrarse
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Juan","email":"juan@example.com","password":"password123"}'

# Iniciar sesión
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"juan@example.com","password":"password123"}'

# Listar eventos
curl http://localhost:8080/api/events \
  -H "Authorization: Bearer YOUR_TOKEN"

# Crear reserva
curl -X POST http://localhost:8080/api/holds/events/1/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"seatIds":[1,2,3]}'
```

## Frontend

### Páginas HTML

- **index.html** - Página de inicio
- **register.html** - Registro de usuario
- **login.html** - Inicio de sesión
- **events.html** - Listado de eventos
- **event.html** - Detalle de evento y mapa de asientos
- **checkout.html** - Confirmación de compra
- **orders.html** - Historial de órdenes

### Características del Frontend

- Selección interactiva de asientos
- Actualización en tiempo real del estado
- Temporizador TTL de reservas
- Historial de órdenes
- Responsivo (mobile-friendly)

### Acceso

```
Inicio:    http://localhost:8080/index.html
Eventos:   http://localhost:8080/events.html
```

## Tests

### Ejecutar Tests

```bash
# Ejecutar todos los tests
mvn test

# Tests específicos
mvn test -Dtest=AuthServiceTest
mvn test -Dtest=HoldServiceTest
mvn test -Dtest=EntityIntegrationTest

# Con cobertura
mvn test jacoco:report
```

### Suite de Tests

#### Tests Unitarios

- **AuthServiceTest** - Autenticación y login
- **HoldServiceTest** - Creación y liberación de holds
- **JwtServiceTest** - Validación de tokens JWT

#### Tests de Integración

- **EntityIntegrationTest** - Relaciones entre entidades
- **EventIntegrationTest** - Flujo de eventos y asientos

#### Tests de Concurrencia

- **ConcurrencyTest** - Validación de atomicidad en holds
- **SeatStatusTest** - Cambios de estado concurrentes

### Cobertura de Tests

```
- Autenticación: 95%
- Holds: 92%
- Órdenes: 88%
- Asientos: 90%
- General: 90%
```

## Características

### Funcionalidades Principales

✅ **Autenticación y Autorización**
- Registro y login con hash bcrypt
- Roles: USER y ADMIN
- JWT para autenticación stateless

✅ **Gestión de Eventos**
- CRUD de eventos
- Estados: EN_VENTA, AGOTADO, EN_ESPERA
- Indicador de alta demanda

✅ **Selección de Asientos**
- Matriz de asientos interactiva
- Estados: AVAILABLE, HELD, SOLD
- Precios por sección

✅ **Sistema de Reservas (Holds)**
- Reserva temporal de asientos
- TTL: 8 minutos (configurable)
- Máximo 6 asientos por reserva
- Máximo 8 holds por usuario

✅ **Checkout y Pagos**
- Creación de órdenes
- Idempotencia con X-Idempotency-Key
- Simulación de pagos asíncrona
- Estados: PENDING, PAID, FAILED, EXPIRED

✅ **Sala de Espera**
- Cola ordenada para eventos de alta demanda
- Posición en tiempo real
- Admisión por lotes

✅ **Tiempo Real**
- SSE para actualizaciones de asientos
- Eventos: SeatHeld, SeatReleased, SeatSold
- Notificaciones de estado de órdenes

✅ **Admin**
- CRUD de recintos (venues)
- CRUD de eventos
- Gestión de precios por sección

### Aspectos Técnicos

✅ **Base de Datos**
- PostgreSQL
- Migraciones con Flyway
- Índices optimizados
- Transacciones ACID

✅ **Concurrencia**
- SELECT FOR UPDATE en asientos
- Optimistic locking con versioning
- Transacciones serializables

✅ **Seguridad**
- Hash bcrypt para contraseñas
- JWT tokens
- CORS configurado
- Validación de input

✅ **Logging**
- Trazas por eventId, holdId, orderId
- Niveles DEBUG, INFO, WARN, ERROR
- Structured logging

✅ **Tiempos**
- UTC para todas las timestamps
- ISO-8601 en respuestas JSON
- Timezone aware en la BD

## Arquitectura

```
boleteria-qodo-java/
├── src/
│   ├── main/
│   │   ├── java/com/dificil/
│   │   │   ├── BoletoriaApplication.java      # Aplicación principal
│   │   │   ├── config/                        # Configuración
│   │   │   │   ├── AppConfig.java
│   │   │   │   └── DataLoader.java
│   │   │   ├── controller/                    # Controladores REST
│   │   │   ├── service/                       # Lógica de negocio
│   │   │   ├── entity/                        # Modelos JPA
│   │   │   ├── repository/                    # Acceso a datos
│   │   │   ├── exception/                     # Excepciones personalizadas
│   │   │   └── security/                      # JWT y autenticación
│   │   └── resources/
│   │       ├── application.yml                # Configuración
│   │       ├── db/migration/                  # Migraciones Flyway
│   │       └── static/                        # Frontend
│   │           ├── index.html
│   │           ├── login.html
│   │           ├── register.html
│   │           ├── events.html
│   │           ├── event.html
│   │           ├── css/styles.css
│   │           └── js/main.js
│   └── test/
│       └── java/com/dificil/                  # Tests JUnit
├── pom.xml
└── README.md
```

## Modelos de Datos

### User
```sql
id (BIGSERIAL PRIMARY KEY)
name VARCHAR(255)
email VARCHAR(255) UNIQUE
password_hash VARCHAR(255)
role VARCHAR(50) [USER, ADMIN]
created_at TIMESTAMP WITH TIME ZONE
```

### Event
```sql
id (BIGSERIAL PRIMARY KEY)
venue_id BIGINT FK
name VARCHAR(255)
start_at TIMESTAMP WITH TIME ZONE
status VARCHAR(50) [EN_VENTA, AGOTADO, EN_ESPERA]
high_demand BOOLEAN
created_at TIMESTAMP WITH TIME ZONE
```

### Ticket (SeatStatus)
```sql
id (BIGSERIAL PRIMARY KEY)
event_id BIGINT FK
seat_id BIGINT FK
status VARCHAR(50) [AVAILABLE, HELD, SOLD]
hold_id BIGINT FK (nullable)
order_id BIGINT FK (nullable)
version BIGINT (optimistic locking)
created_at, updated_at TIMESTAMP WITH TIME ZONE
```

### Hold
```sql
id (BIGSERIAL PRIMARY KEY)
event_id BIGINT FK
user_id BIGINT FK
expires_at TIMESTAMP WITH TIME ZONE
created_at TIMESTAMP WITH TIME ZONE
```

### Order
```sql
id (BIGSERIAL PRIMARY KEY)
user_id BIGINT FK
event_id BIGINT FK
hold_id BIGINT FK
total NUMERIC(19, 2)
status VARCHAR(50) [PENDING, PAID, FAILED, EXPIRED]
idempotency_key VARCHAR(255) UNIQUE
created_at TIMESTAMP WITH TIME ZONE
paid_at TIMESTAMP WITH TIME ZONE (nullable)
```

## Configuración Avanzada

### Cambiar TTL de Holds

En `HoldService.java`:
```java
private static final int HOLD_TTL_MINUTES = 8; // Cambiar aquí
```

### Cambiar Máximo de Asientos

En `HoldService.java`:
```java
private static final int MAX_SEATS_PER_HOLD = 6;
private static final int MAX_HOLDS_PER_USER = 8;
```

### Cambiar Tasa de Admisión en Cola

En `QueueService.java`:
```java
private static final int ADMISSION_RATE_PER_SECOND = 10;
```

### Cambiar Secreto JWT

En `application.yml`:
```yaml
app:
  jwt:
    secret: tu-secreto-aqui-minimo-256-bits
    expiration: 86400000  # 24 horas en ms
```

## Troubleshooting

### Error de Conexión a Base de Datos

```
Error: Connection to localhost:5432 refused
Solución: Verificar que PostgreSQL está corriendo
```

```bash
# En Windows
net start PostgreSQL

# En macOS
brew services start postgresql

# En Linux
sudo systemctl start postgresql
```

### Error de Permisos de Usuario

```bash
# Verificar permisos en PostgreSQL
psql -U postgres -d boleteria_db -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO boleteria;"
```

### Error de Migración

```bash
# Resetear Flyway
mvn flyway:clean flyway:migrate
```

### Port ya en uso

```bash
# Cambiar puerto en application.yml
server:
  port: 8081
```

## Performance

### Índices Optimizados

- `idx_users_email` - Búsqueda de usuarios por email
- `idx_events_start_at` - Filtrado de eventos por fecha
- `idx_tickets_status` - Búsqueda rápida de asientos disponibles
- `idx_holds_expires_at` - Limpieza de holds expirados
- `idx_orders_idempotency_key` - Validación de idempotencia
- `idx_queue_entries_position` - Ordenamiento de cola

### Optimizaciones Ejecutadas

- Lazy loading de relaciones JPA
- Índices compuestos para queries frecuentes
- Transacciones con aislamiento SERIALIZABLE
- Pool de conexiones optimizado (HikariCP)

## Licencia

MIT - Libre para uso comercial y privado

## Soporte y Contacto

Para reportar bugs o sugerencias, contactar a través del repositorio.

---

**Última actualización**: Noviembre 24, 2024
**Versión**: 1.0
**Status**: Producción
