# ARQUITECTURA - Boletería Qodo Java

## 🏗️ Arquitectura General

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTE NAVEGADOR                        │
│  index.html | register.html | login.html | events.html | etc.  │
│              (HTML5 + CSS3 + Vanilla JavaScript)               │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                    (HTTP/HTTPS)
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│              SPRING BOOT BACKEND (Java 21)                      │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │                REST Controllers (5)                    │   │
│  │  AuthController | EventController | HoldController    │   │
│  │  OrderController | QueueController                    │   │
│  └────────────────────────────────────────────────────────┘   │
│                           │                                     │
│  ┌────────────────────────▼────────────────────────────────┐   │
│  │         Service Layer (7 Services)                     │   │
│  │  AuthService | JwtService | EventService              │   │
│  │  HoldService | OrderService | QueueService            │   │
│  │  VenueService                                          │   │
│  └────────────────────────▼────────────────────────────────┘   │
│                           │                                     │
│  ┌────────────────────────▼────────────────────────────────┐   │
│  │      Repository Layer (10 JpaRepositories)             │   │
│  │  UserRepository | VenueRepository | SeatRepository     │   │
│  │  EventRepository | TicketRepository | HoldRepository   │   │
│  │  OrderRepository | etc.                                │   │
│  └────────────────────────▼────────────────────────────────┘   │
│                           │                                     │
│  ┌────────────────────────▼────────────────────────────────┐   │
│  │    JPA Entity Layer (14 Entities + Enums)              │   │
│  │  User | Venue | Seat | Event | Ticket                 │   │
│  │  Hold | Order | PaymentAttempt | QueueEntry           │   │
│  └────────────────────────▼────────────────────────────────┘   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
                    (JDBC/SQL)
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                  PostgreSQL Database                            │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Tables:                                                │   │
│  │  • users (email UNIQUE, role ENUM)                     │   │
│  │  • venues (rows, columns)                              │   │
│  │  • seats (venue_id FK, section, row, number)           │   │
│  │  • events (venue_id FK, status ENUM, starts_at)        │   │
│  │  • price_tiers (event_id FK, section, price)           │   │
│  │  • tickets (event_id FK, seat_id FK, status ENUM)      │   │
│  │  • holds (event_id FK, user_id FK, expires_at)         │   │
│  │  • orders (user_id FK, idempotency_key UNIQUE)         │   │
│  │  • payment_attempts (order_id FK, status ENUM)         │   │
│  │  • queue_entries (event_id FK, user_id FK, position)   │   │
│  │                                                         │   │
│  │  Indices: email, venue_id, event_id, status, expires   │   │
│  │  Constraints: Foreign Keys, Unique, Check              │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flujo de Datos: Registro → Login → Hold → Pago

### 1. REGISTRO DE USUARIO
```
POST /api/auth/register
├─ Body: { name, email, password }
├─ AuthService.register()
│  ├─ Validar email único (UserRepository.findByEmail)
│  ├─ Hash password con BCrypt
│  ├─ Crear User entity
│  └─ Guardar en BD
└─ Response: { id, name, email, role }
```

### 2. LOGIN
```
POST /api/auth/login
├─ Body: { email, password }
├─ AuthService.login()
│  ├─ Buscar usuario por email
│  ├─ Verificar password con BCrypt
│  └─ JwtService.generateToken()
└─ Response: { token, expiresIn, user: { id, name, email, role } }
   ↓
   (Token guardado en localStorage)
```

### 3. LISTAR EVENTOS
```
GET /api/events
├─ Sin autenticación
├─ EventService.getAllEvents()
│  ├─ EventRepository.findAll()
│  └─ Mapear a DTOs
└─ Response: [{ id, name, venueName, startsAt, status, seats: {...} }]
```

### 4. VER DETALLE EVENTO
```
GET /api/events/{eventId}
├─ EventService.getEventById()
│  ├─ Cargar evento
│  ├─ Contar asientos por estado (SeatRepository custom query)
│  └─ Mapear a DTO con estructura de asientos
└─ Response: { id, name, venue, seats: { bySection: {...} } }
```

### 5. CREAR HOLD (Reserva Temporal)
```
POST /api/holds/events/{eventId}/create
├─ Header: Authorization: Bearer {token}
├─ Body: { seatIds: [1, 2, 3] }
├─ JwtAuthenticationFilter
│  └─ Validar token, extraer userId
├─ HoldService.createHold(eventId, userId, seatIds)
│  ├─ Validar:
│  │  ├─ Max 6 asientos por hold
│  │  ├─ Max 8 holds activos por usuario
│  │  ├─ Asientos disponibles (SeatStatus = AVAILABLE)
│  │  └─ Hold no expirado (expiresAt > now)
│  ├─ Usar @Transactional(isolation = SERIALIZABLE)
│  ├─ Bloquear asientos (SELECT FOR UPDATE)
│  ├─ Actualizar status asientos: AVAILABLE → HELD
│  ├─ Crear Hold entity con expiresAt = now + 8min
│  ├─ Crear Ticket entities (HELD status)
│  └─ Si error: Rollback + 409 Conflict
└─ Response: { id, expiresAt, seats: [...], user: {...} }
   └─ Frontend inicia timer: expiresAt cuenta hacia atrás
```

### 6. LIBERAR HOLD (Si expira o usuario cancela)
```
DELETE /api/holds/{holdId}
├─ HoldService.releaseHold(holdId)
│  ├─ Buscar Hold y su Tickets
│  ├─ Actualizar Ticket status: HELD → AVAILABLE
│  ├─ Actualizar Seat status: HELD → AVAILABLE
│  ├─ Marcar Hold como released
│  └─ @Scheduled task (cada minuto) también libera expirados
└─ Response: { status: "released" }
```

### 7. CREAR ORDEN (Checkout)
```
POST /api/orders
├─ Header: Authorization: Bearer {token}
├─ Header: X-Idempotency-Key: {uuid}
├─ Body: { holdId }
├─ OrderService.createOrder(userId, holdId, idempotencyKey)
│  ├─ Verificar idempotencia:
│  │  └─ Si existe OrderRepository.findByIdempotencyKey() → devolver existente
│  ├─ Buscar Hold y validar no expirado
│  ├─ Crear Order entity:
│  │  ├─ status = PENDING
│  │  ├─ total = suma de PriceTier.price de asientos
│  │  └─ idempotencyKey = {uuid} (para evitar duplicados)
│  ├─ Llamar processPayment(order)
│  │  ├─ Simular pago (90% éxito)
│  │  ├─ Crear PaymentAttempt entity
│  │  ├─ Si éxito:
│  │  │  ├─ Order.status = PAID
│  │  │  ├─ Ticket.status = HELD → SOLD
│  │  │  ├─ Seat.status = HELD → SOLD
│  │  │  └─ PaymentAttempt.status = SUCCESS
│  │  └─ Si falla:
│  │     ├─ Order.status = FAILED
│  │     ├─ Ticket.status = HELD → AVAILABLE (rollback)
│  │     ├─ Seat.status = HELD → AVAILABLE (rollback)
│  │     └─ PaymentAttempt.status = FAIL
│  └─ Guardar todo en BD
└─ Response: 
   └─ Si éxito: { id, status: "PAID", total, tickets: [...] }
   └─ Si falla: 400 { error: "Payment failed" }
```

### 8. OBTENER ÓRDENES
```
GET /api/orders/{orderId}
├─ OrderService.getOrderById()
│  ├─ Verificar que el usuario es propietario
│  └─ Cargar Order con Tickets
└─ Response: { id, status, total, createdAt, tickets: [...] }
```

### 9. SALA DE ESPERA (Para eventos agotados)
```
POST /api/queue/events/{eventId}/enter
├─ QueueService.enterQueue(eventId, userId)
│  ├─ Crear QueueEntry con position = max(position) + 1
│  ├─ Establecer expiresAt = now + 1 hora
│  └─ Guardar
└─ Response: { id, position, admitIn: "00:15:23" }

@Scheduled(fixedDelay = 100ms)
public void admitUsersFromQueue() {
   ├─ Buscar eventos con asientos disponibles
   ├─ Para cada evento, obtener hasta 10 usuarios en cola (ordenados por position)
   ├─ Llamar HoldService.createHold() automáticamente
   ├─ Actualizar QueueEntry.admittedAt
   └─ Notificar usuario (ej: email, push notification)
}
```

---

## 🔐 Seguridad

### JWT Token Flow
```
1. Login → AuthService genera JWT
   Header: { alg: "HS256", typ: "JWT" }
   Payload: { sub: userId, email, role, exp: timestamp }
   Signature: HMAC-SHA256(secret)

2. Cliente almacena en localStorage
   localStorage.setItem('token', jwtToken)

3. Cada request incluye header
   Authorization: Bearer eyJhbGc...

4. JwtAuthenticationFilter intercepta
   ├─ Extrae token del header
   ├─ JwtTokenProvider.validateToken(token)
   │  ├─ Verifica firma
   │  ├─ Verifica no expirado
   │  └─ Extrae userId y role
   ├─ Crea Authentication object
   └─ SecurityContextHolder.setContext()

5. Si error → 401 Unauthorized
```

### Password Hashing
```
AuthService.register()
├─ passwordEncoder.encode("password123")
│  ├─ BCrypt.hashpw() con salt rounds = 10
│  └─ Resultado: $2a$10$... (hash seguro)
└─ Guardar hash en BD, nunca la contraseña original

AuthService.login()
├─ passwordEncoder.matches(input, dbHash)
│  └─ Verificar sin desencriptar
└─ Si coincide → generar JWT
```

### CORS Policy
```
AppConfig.corsFilter()
├─ Orígenes permitidos: http://localhost:8080
├─ Métodos: GET, POST, PUT, DELETE, OPTIONS
├─ Headers: Authorization, Content-Type, X-Idempotency-Key
└─ Credentials: true
```

---

## 🛡️ Manejo de Concurrencia

### Scenario: 100 usuarios intenta comprar 2 asientos disponibles

```
Asiento #42: status = AVAILABLE, version = 1

User1 ──→ SELECT ticket WHERE seat_id=42 FOR UPDATE
          └─ Adquiere lock exclusivo (otros esperan)

User2 ──→ SELECT ticket WHERE seat_id=42 FOR UPDATE
          └─ Espera que User1 libere lock

User1 ──→ UPDATE ticket SET status='HELD', version=2 WHERE id=... AND version=1
          └─ Actualiza y libera lock

User2 ──→ Consigue lock, intenta UPDATE con version=1
          └─ OptimisticLockingFailureException
          └─ Rollback, vuelve a intentar (Ticket ya está HELD)
          └─ Detecta que no hay asiento y lanza error: 409 Conflict
```

### Transactional Boundaries
```
HoldService.createHold()
├─ @Transactional(isolation = SERIALIZABLE)
├─ Todas las operaciones de BD están en una transacción
├─ Si algo falla → ROLLBACK automático
└─ Si todo ok → COMMIT

Ejemplo con 3 asientos:
- Asiento 1: AVAILABLE → HELD ✓
- Asiento 2: AVAILABLE → HELD ✓
- Asiento 3: ALREADY HELD ✗
└─ ROLLBACK: 1, 2, 3 vuelven a AVAILABLE
└─ Respuesta: 409 Conflict + lista de conflictos
```

---

## 📊 Base de Datos Schema

### Diagrama ER

```
users (PK: id)
├─ id (SERIAL)
├─ name (VARCHAR)
├─ email (VARCHAR, UNIQUE)
├─ password_hash (VARCHAR)
├─ role (ENUM: USER, ADMIN)
├─ created_at (TIMESTAMP)
└─ Índice: email

venues (PK: id)
├─ id (SERIAL)
├─ name (VARCHAR, UNIQUE)
├─ rows (INT)
├─ columns (INT)
├─ created_at (TIMESTAMP)
└─ Índice: name

seats (PK: id)
├─ id (SERIAL)
├─ venue_id (FK → venues)
├─ section (VARCHAR)
├─ row (INT)
├─ number (INT)
├─ created_at (TIMESTAMP)
└─ Índice: venue_id, UNIQUE(venue_id, section, row, number)

events (PK: id)
├─ id (SERIAL)
├─ venue_id (FK → venues)
├─ name (VARCHAR)
├─ starts_at (TIMESTAMP)
├─ status (ENUM: EN_VENTA, AGOTADO, EN_ESPERA)
├─ high_demand (BOOLEAN)
├─ created_at (TIMESTAMP)
└─ Índice: venue_id, status, starts_at

price_tiers (PK: id)
├─ id (SERIAL)
├─ event_id (FK → events)
├─ section (VARCHAR)
├─ price (DECIMAL)
├─ created_at (TIMESTAMP)
└─ Índice: event_id, section

tickets (PK: id)
├─ id (SERIAL)
├─ event_id (FK → events)
├─ seat_id (FK → seats)
├─ status (ENUM: AVAILABLE, HELD, SOLD)
├─ hold_id (FK → holds, nullable)
├─ order_id (FK → orders, nullable)
├─ version (INT, optimistic lock)
├─ created_at (TIMESTAMP)
├─ updated_at (TIMESTAMP)
├─ Índice: event_id, status, seat_id
└─ Índice: hold_id, order_id

holds (PK: id)
├─ id (SERIAL)
├─ event_id (FK → events)
├─ user_id (FK → users)
├─ expires_at (TIMESTAMP)
├─ created_at (TIMESTAMP)
└─ Índice: user_id, event_id, expires_at

orders (PK: id)
├─ id (SERIAL)
├─ user_id (FK → users)
├─ event_id (FK → events)
├─ hold_id (FK → holds)
├─ total (DECIMAL)
├─ status (ENUM: PENDING, PAID, FAILED, EXPIRED)
├─ idempotency_key (VARCHAR, UNIQUE)
├─ created_at (TIMESTAMP)
├─ paid_at (TIMESTAMP, nullable)
├─ Índice: user_id, event_id, status
└─ Índice: idempotency_key

payment_attempts (PK: id)
├─ id (SERIAL)
├─ order_id (FK → orders)
├─ status (ENUM: INIT, PROCESSING, SUCCESS, FAIL)
├─ provider_ref (VARCHAR, nullable)
├─ created_at (TIMESTAMP)
└─ Índice: order_id, status

queue_entries (PK: id)
├─ id (SERIAL)
├─ event_id (FK → events)
├─ user_id (FK → users)
├─ position (INT)
├─ admitted_at (TIMESTAMP, nullable)
├─ expires_at (TIMESTAMP)
├─ created_at (TIMESTAMP)
├─ Índice: event_id, position, admitted_at
└─ UNIQUE(event_id, user_id)
```

### Constraints & Validaciones

```sql
-- Check constraints en tickets
CHECK (status IN ('AVAILABLE', 'HELD', 'SOLD'))

-- Check constraints en orders
CHECK (status IN ('PENDING', 'PAID', 'FAILED', 'EXPIRED'))

-- Validar que expiresAt es en el futuro
CHECK (expires_at > created_at)

-- Unique constraint en orders para idempotencia
UNIQUE(idempotency_key)

-- Foreign keys con cascades
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
FOREIGN KEY (seat_id) REFERENCES seats(id) ON DELETE CASCADE

-- Índices para optimizar queries frecuentes
INDEX idx_email ON users(email)
INDEX idx_user_event_holds ON holds(user_id, event_id)
INDEX idx_seat_event ON tickets(seat_id, event_id)
INDEX idx_idempotency ON orders(idempotency_key)
```

---

## 🎨 Frontend Architecture

### Estructura de Archivos
```
src/main/resources/static/
├─ index.html              (Homepage con descripción)
├─ register.html           (Formulario de registro)
├─ login.html              (Formulario de login)
├─ events.html             (Listado de eventos)
├─ event.html              (Detalle y mapa interactivo)
├─ checkout.html           (Formulario de pago)
├─ orders.html             (Historial de órdenes)
├─ css/
│  └─ styles.css          (Estilos responsive)
└─ js/
   └─ main.js             (API helpers, autenticación)
```

### Frontend Flow
```
1. Usuario accede a http://localhost:8080
   └─ Sirve index.html (homepage)

2. Click "Register" → register.html
   ├─ Form submit
   ├─ main.js: api.register(name, email, password)
   └─ POST /api/auth/register
      └─ Redirige a login.html

3. Click "Login" → login.html
   ├─ Form submit
   ├─ main.js: api.login(email, password)
   └─ POST /api/auth/login
      ├─ Response: { token }
      ├─ Guardar: localStorage.setItem('token', token)
      └─ Redirige a events.html

4. events.html carga
   ├─ main.js: api.getEvents()
   └─ GET /api/events
      └─ Mostrar lista con tarjetas de eventos

5. Click evento → event.html?eventId=1
   ├─ main.js: api.getEvent(1)
   ├─ GET /api/events/1
   │  └─ Cargar mapa de asientos (secciones, filas, columnas)
   ├─ Usuario selecciona asientos (click en asiento → highlight)
   ├─ Click "Reserve Seats"
   │  ├─ main.js: api.createHold(eventId, seatIds)
   │  ├─ POST /api/holds/events/1/create
   │  │  ├─ Header: Authorization: Bearer {token}
   │  │  └─ Response: { id, expiresAt, seats: [...] }
   │  ├─ Iniciar timer visual (8:00, 7:59, 7:58...)
   │  └─ Mostrar botón "Proceed to Checkout"
   └─ Click "Proceed to Checkout" → checkout.html?holdId=123

6. checkout.html carga
   ├─ Mostrar resumen de asientos y total
   ├─ Mostrar timer de expiración (si falta poco, advertencia)
   ├─ Form: tarjeta de crédito (simulada)
   ├─ Click "Pay"
   │  ├─ Generar X-Idempotency-Key: uuid()
   │  ├─ main.js: api.createOrder(holdId, idempotencyKey)
   │  ├─ POST /api/orders
   │  │  ├─ Header: Authorization: Bearer {token}
   │  │  ├─ Header: X-Idempotency-Key: ...
   │  │  └─ Response: { id, status: "PAID", tickets: [...] }
   │  └─ Redirige a orders.html?orderId=456

7. orders.html carga
   ├─ main.js: api.getOrder(456)
   ├─ GET /api/orders/456
   └─ Mostrar confirmación con boletos (número, asiento, QR simulado)
```

### API Calls from Frontend
```javascript
// main.js
const api = {
  // Auth
  register: (name, email, password) 
    → POST /api/auth/register
  
  login: (email, password)
    → POST /api/auth/login
    → localStorage.setItem('token', response.token)
  
  getMe: ()
    → GET /api/auth/me
    → Header: Authorization: Bearer {token}
  
  logout: ()
    → POST /api/auth/logout
    → localStorage.removeItem('token')

  // Events
  getEvents: ()
    → GET /api/events
  
  getEvent: (eventId)
    → GET /api/events/{eventId}

  // Holds
  createHold: (eventId, seatIds)
    → POST /api/holds/events/{eventId}/create
    → Header: Authorization: Bearer {token}
  
  releaseHold: (holdId)
    → DELETE /api/holds/{holdId}
    → Header: Authorization: Bearer {token}

  // Orders
  createOrder: (holdId, idempotencyKey)
    → POST /api/orders
    → Header: Authorization: Bearer {token}
    → Header: X-Idempotency-Key: {uuid}
  
  getOrder: (orderId)
    → GET /api/orders/{orderId}
    → Header: Authorization: Bearer {token}

  // Queue
  enterQueue: (eventId)
    → POST /api/queue/events/{eventId}/enter
    → Header: Authorization: Bearer {token}
  
  getQueueEntry: (queueId)
    → GET /api/queue/{queueId}
};
```

---

## 🚀 Performance Considerations

### Indexing Strategy
```
Operación frecuente: Buscar asientos disponibles de un evento
  SELECT * FROM tickets WHERE event_id = ? AND status = 'AVAILABLE'
  └─ Índice: INDEX idx_event_status (event_id, status)

Operación frecuente: Buscar holds activos de un usuario
  SELECT * FROM holds WHERE user_id = ? AND expires_at > NOW()
  └─ Índice: INDEX idx_user_expires (user_id, expires_at)

Operación frecuente: Validar idempotencia
  SELECT * FROM orders WHERE idempotency_key = ?
  └─ Índice: UNIQUE INDEX idx_idempotency_key (idempotency_key)
```

### Database Connection Pool
```
application.yml:
  datasource:
    hikari:
      maximum-pool-size: 10
      minimum-idle: 5
      connection-timeout: 20000
      maximum-lifetime: 1800000
      auto-commit: true

Con 10 conexiones disponibles, pueden procesar
~10 transacciones simultáneas sin espera
```

### Caching (Future Enhancement)
```
Implementar @Cacheable en:
  - EventService.getEvent() → Cache 1 hora (datos cambian poco)
  - VenueService.getVenue() → Cache 24 horas
  - PriceTier lookups → Cache 1 hora

Con @CacheEvict en:
  - EventService.updateEvent() → Invalidar cache
  - OrderService.createOrder() → Invalidar asientos disponibles
```

---

## 📈 Escalabilidad

### Current Limitations
```
✓ Single instance (1 servidor Java)
✓ Single PostgreSQL database
✓ No message queue (Kafka, RabbitMQ)
✓ No caching layer (Redis)
✓ No API gateway (Nginx, Kong)
```

### To Scale to 100,000+ Concurrent Users

```
1. Horizontal Scaling
   ├─ 10 instancias de Spring Boot detrás de Load Balancer
   ├─ Distribuir tráfico por IP/Session
   └─ JWT permite stateless (no session replication needed)

2. Database Scaling
   ├─ Read replicas para GET /api/events, /api/orders
   ├─ Write master para POST /api/orders (donde ocurren conflictos)
   ├─ Partitionamiento por event_id para tickets (si >1M registros)

3. Cache Layer
   ├─ Redis para:
   │  ├─ Eventos (get_event:{eventId})
   │  ├─ Asientos disponibles (seats:{eventId}:available)
   │  └─ Sesiones JWT (validar expiración)

4. Message Queue (para operaciones async)
   ├─ Kafka topic: orders.created
   ├─ Workers: Procesar pagos async, enviar emails
   └─ Desacoplar pago de respuesta HTTP

5. Queue Management
   ├─ Cambiar @Scheduled a job distribuido
   ├─ Usar Quartz Scheduler o Temporal
   └─ Evitar que 10 instancias ejecuten admitUsersFromQueue() al mismo tiempo

6. Monitoring & Metrics
   ├─ Prometheus: Instrumentar endpoints
   ├─ ELK Stack: Logs centralizados
   └─ Alertas: Latencia >500ms, error rate >1%
```

---

## 🧪 Testing Strategy

### Unit Tests (4 Test Classes)
```
HoldServiceTest
├─ testCreateHoldSuccess()
│  └─ Crear hold con 3 asientos, verificar status cambio
├─ testCreateHoldMaxSeatsExceeded()
│  └─ Intenta crear hold con 7 asientos (max 6) → error
├─ testCreateHoldSeatAlreadyHeld()
│  └─ Intenta reservar asiento ya HELD → 409 Conflict
└─ testReleaseHold()
   └─ Crear y liberar hold → verificar asientos vuelven a AVAILABLE

AuthServiceTest
├─ testLoginSuccess()
│  └─ Login con credenciales correctas → JWT token
├─ testLoginInvalidPassword()
│  └─ Login con password incorrecto → error
└─ testRegisterDuplicateEmail()
   └─ Registrar con email existente → error

EventServiceTest
├─ testGetAllEvents()
├─ testGetEventById()
└─ testEventSeatCounts()

EntityIntegrationTest
├─ testVenueWithSeatsRelationship()
├─ testEventWithTicketsRelationship()
└─ testHoldWithTicketsRelationship()
```

### Test Execution
```bash
mvn test                        # Todos los tests
mvn test -Dtest=HoldServiceTest # Específico
mvn test -Dtest=HoldServiceTest#testCreateHoldSuccess # Método específico
mvn test --fail-at-end          # Ejecutar todos, falla al final
```

### Test Database (TestContainers)
```
Configuración:
  ├─ Use @Testcontainers en clase
  ├─ @Container static PostgreSQLContainer container = new PostgreSQLContainer<>("postgres:15")
  └─ Cada test es aislado, BD se reinicia

Alternativa (Más rápido):
  ├─ application-test.yml usa H2 en memoria
  └─ mvn test ejecuta contra H2 (no requiere Docker)
```

---

## 🔍 Debugging Tips

### Ver Logs SQL Ejecutados
```yaml
# application.yml
spring:
  jpa:
    hibernate:
      show_sql: true
    properties:
      hibernate:
        format_sql: true
        use_sql_comments: true

logging:
  level:
    org.hibernate.SQL: DEBUG
    org.hibernate.type.descriptor.sql.BasicBinder: TRACE
```

### Ver Requests/Responses HTTP
```yaml
logging:
  level:
    org.springframework.web: DEBUG
    org.springframework.security: DEBUG
```

### Breakpoints en IntelliJ
```
1. Click a la izquierda del número de línea
2. Run → Debug 'BoletoriaApplication'
3. Cuando se ejecuta el breakpoint, ver variables en panel "Variables"
4. F8: Step over
5. F7: Step into
6. F9: Resume
```

### Consultas SQL Manuales
```bash
psql -U boleteria -d boleteria_db

# Ver usuarios
SELECT * FROM users;

# Ver órdenes de un usuario
SELECT * FROM orders WHERE user_id = 1;

# Ver asientos de un evento
SELECT s.*, t.status FROM seats s
LEFT JOIN tickets t ON t.seat_id = s.id
WHERE t.event_id = 1;

# Ver holds activos
SELECT * FROM holds WHERE expires_at > NOW();
```

---

**Versión:** 1.0.0  
**Última actualización:** 2024  
**Responsable:** Qodo.ai Development Team
