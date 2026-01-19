# 🎯 QUICK REFERENCE - Boletería Qodo Java

## ⚡ Inicio en 5 Minutos

```bash
# 1. Crear BD
psql -U postgres -f setup_database.sql

# 2. Iniciar app (Windows)
start.bat
# O (Linux/Mac)
./start.sh

# 3. Acceder
http://localhost:8080
```

---

## 🔐 Credenciales de Prueba

| Email | Password | Role |
|-------|----------|------|
| admin@boleteria.com | password123 | ADMIN |
| john@example.com | password123 | USER |
| jane@example.com | password123 | USER |

---

## 🌐 Endpoints Principales

### Autenticación
```bash
# Registro
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123!"
}

# Login
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
Response: { "token": "eyJ...", "expiresIn": 86400, "user": {...} }

# Mi Perfil
GET /api/auth/me
Header: Authorization: Bearer {token}
```

### Eventos
```bash
# Listar eventos
GET /api/events

# Ver detalle evento
GET /api/events/{eventId}
Response: { id, name, venue, seats: { bySection: {...} } }
```

### Reservas (Holds)
```bash
# Crear reserva (max 6 asientos, 8 min TTL)
POST /api/holds/events/{eventId}/create
Header: Authorization: Bearer {token}
{
  "seatIds": [1, 2, 3]
}
Response: { id, expiresAt, seats: [...] }

# Liberar reserva
DELETE /api/holds/{holdId}
Header: Authorization: Bearer {token}
```

### Órdenes (Pagos)
```bash
# Crear orden & pagar
POST /api/orders
Header: Authorization: Bearer {token}
Header: X-Idempotency-Key: {uuid}
{
  "holdId": 10
}
Response: { id, status: "PAID", total: 450.00, tickets: [...] }

# Ver orden
GET /api/orders/{orderId}
Header: Authorization: Bearer {token}
```

### Sala de Espera
```bash
# Entrar a cola
POST /api/queue/events/{eventId}/enter
Header: Authorization: Bearer {token}
Response: { id, position: 3, expiresAt: "..." }

# Ver posición en cola
GET /api/queue/{queueId}
Header: Authorization: Bearer {token}
```

---

## 🛠️ Comandos Útiles

### Build & Run
```bash
# Compilar
mvn clean install

# Tests
mvn test

# Ejecutar
mvn spring-boot:run

# Build JAR
mvn clean package -DskipTests
java -jar target/boleteria-*.jar
```

### Base de Datos
```bash
# Conectar
psql -U boleteria -d boleteria_db

# Ver usuarios
SELECT * FROM users;

# Ver órdenes pagadas
SELECT * FROM orders WHERE status = 'PAID';

# Ver holds activos
SELECT * FROM holds WHERE expires_at > NOW();

# Ver asientos de evento
SELECT s.*, t.status FROM seats s
LEFT JOIN tickets t ON t.seat_id = s.id
WHERE t.event_id = 1;
```

### Logs
```bash
# Ver logs en tiempo real
tail -f target/boleteria.log

# Con grep
tail -f target/boleteria.log | grep ERROR

# Windows PowerShell
Get-Content target/boleteria.log -Tail 50 -Wait
```

---

## 📊 Flujo de Compra

```
1. REGISTER          POST /api/auth/register
   ↓
2. LOGIN             POST /api/auth/login → JWT Token
   ↓
3. VER EVENTOS       GET /api/events
   ↓
4. VER DETALLE       GET /api/events/{eventId}
   ↓
5. CREAR HOLD        POST /api/holds/events/{eventId}/create
   ├─ Timer: 8 minutos
   ├─ Max 6 asientos
   └─ Max 8 holds por usuario
   ↓
6. PAGAR             POST /api/orders (X-Idempotency-Key)
   ├─ 90% éxito
   ├─ Idempotencia: Mismo key = Misma orden
   └─ Status: PAID/FAILED
   ↓
7. BOLETOS           GET /api/orders/{orderId}
   └─ QR + Detalles de asientos
```

---

## 🚨 Códigos de Error

| Código | Significado | Causa |
|--------|------------|-------|
| **400** | Bad Request | Validación falla, hold max 6 asientos, password corta |
| **401** | Unauthorized | JWT inválido, credenciales incorrectas |
| **403** | Forbidden | Sin permisos (intenta ver orden de otro usuario) |
| **404** | Not Found | Evento, hold, orden no existe |
| **409** | Conflict | Asientos no disponibles, hold expirado |
| **422** | Unprocessable | Email duplicado, datos inválidos |

---

## 🔧 Troubleshooting Rápido

### Puerto 8080 ocupado
```bash
# Windows
Get-Process -Id (Get-NetTCPConnection -LocalPort 8080).OwningProcess | Stop-Process -Force

# Linux/Mac
lsof -ti:8080 | xargs kill -9
```

### PostgreSQL no conecta
```bash
# Verificar que está corriendo
# Windows: Services → PostgreSQL debe estar "Running"
# Linux: sudo systemctl status postgresql
# Mac: brew services list | grep postgres

# Credenciales por defecto
# Host: localhost
# Port: 5432
# User: boleteria
# Pass: boleteria123
# DB: boleteria_db
```

### JWT Token inválido
```bash
# Limpiar localStorage (F12 en navegador)
# Volver a hacer login
# Si persiste: reiniciar aplicación
```

### Hold no expira
```bash
# Verificar que @EnableScheduling está en BoletoriaApplication.java ✓
# Ver logs: "Running expiration task"
# TTL es 8 minutos por defecto (configurable en HoldService)
```

---

## 📁 Estructura Rápida

```
boleteria-qodo-java/
├─ src/main/java/com/dificil/
│  ├─ controller/           → REST endpoints
│  ├─ service/              → Lógica de negocio
│  ├─ repository/           → Acceso a datos
│  ├─ entity/               → Modelos JPA
│  ├─ config/               → Configuración
│  └─ security/             → JWT, Auth
├─ src/main/resources/
│  ├─ application.yml       → Config (BD, JWT, logging)
│  ├─ db/migration/         → SQL migrations (Flyway)
│  └─ static/               → Frontend (HTML, CSS, JS)
├─ src/test/               → Tests (JUnit, Mockito)
├─ pom.xml                  → Dependencias Maven
├─ start.bat/start.sh       → Scripts de inicio
└─ setup_database.sql       → Setup de BD

📚 DOCUMENTACIÓN:
├─ README.md                → Guía completa (30 min)
├─ SETUP.md                 → Setup & troubleshooting (20 min)
├─ ARCHITECTURE.md          → Arquitectura técnica (45 min)
├─ API_EXAMPLES.md          → Ejemplos de API (25 min)
├─ TESTING_MANUAL.md        → Testing manual (30 min)
├─ MANIFEST.md              → Índice completo
└─ QUICK_REFERENCE.md       → Este archivo
```

---

## 💾 Base de Datos (11 Tablas)

| Tabla | Propósito |
|-------|----------|
| **users** | Usuarios registrados (email UNIQUE) |
| **venues** | Salas de eventos (rows × columns) |
| **seats** | Asientos en venues |
| **events** | Eventos con venue y status |
| **price_tiers** | Precio por sección y evento |
| **tickets** | Asientos de evento (AVAILABLE/HELD/SOLD) con optimistic lock |
| **holds** | Reservas temporales (8 min TTL) |
| **orders** | Órdenes pagadas (idempotency key UNIQUE) |
| **payment_attempts** | Intentos de pago (simulado 90% éxito) |
| **queue_entries** | Cola de espera para eventos agotados |

---

## 🧪 Testing Rápido

```bash
# Todos los tests
mvn test

# Test específico
mvn test -Dtest=HoldServiceTest

# Método específico
mvn test -Dtest=HoldServiceTest#testCreateHoldSuccess

# Con logs
mvn test -X 2>&1 | tee test.log
```

---

## 🎨 Frontend Pages

| Página | URL | Propósito |
|--------|-----|----------|
| **index.html** | `/` | Homepage con descripción |
| **register.html** | `/register.html` | Formulario de registro |
| **login.html** | `/login.html` | Formulario de login |
| **events.html** | `/events.html` | Listado de eventos |
| **event.html** | `/event.html?eventId=1` | Mapa interactivo de asientos |
| **checkout.html** | `/checkout.html?holdId=10` | Pago & resumen |
| **orders.html** | `/orders.html?orderId=5` | Confirmación de compra |

---

## 🔐 Seguridad Resumen

✅ **Passwords:** BCrypt (rounds=10)  
✅ **Tokens:** JWT (HS256, 24 horas)  
✅ **CORS:** http://localhost:8080  
✅ **Roles:** USER, ADMIN  
✅ **Validaciones:** Email, Password min 8 chars, Hold max 6 seats  
✅ **Idempotencia:** X-Idempotency-Key header en POST /api/orders  

---

## 📈 Performance

| Aspecto | Valor |
|--------|-------|
| **Connection Pool** | 10 conexiones (HikariCP) |
| **Hold TTL** | 8 minutos (configurable) |
| **Payment Success Rate** | 90% (simulado) |
| **Auto Expire Task** | Cada 1 minuto |
| **Queue Admit Rate** | 10 usuarios/segundo |
| **JWT Expiration** | 24 horas |

---

## 🚀 Deployment

### JAR Standalone
```bash
mvn clean package -DskipTests
java -jar target/boleteria-*.jar
```

### Docker
```bash
docker build -t boleteria:latest .
docker run -d \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/boleteria_db \
  -p 8080:8080 \
  boleteria:latest
```

### Docker Compose
```bash
docker-compose up -d
# Inicia PostgreSQL + App automáticamente
```

---

## 📞 Referencia Rápida de APIs

### Generar JWT
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}' | jq '.token'
```

### Guardar JWT
```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"password123"}' | jq -r '.token')
```

### Usar JWT en requests
```bash
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/auth/me
```

### Test de concurrencia (5 usuarios, 3 asientos)
```bash
# Ver TESTING_MANUAL.md para script completo
# Resultado esperado: 1 éxito, 4 conflictos (409)
```

---

## 🎓 Arquitectura en 30 Segundos

```
┌─────────────┐
│  Navegador  │ (HTML5, CSS3, JS vanilla)
└──────┬──────┘
       │ HTTP/REST
       ↓
┌──────────────────────┐
│  Spring Boot API     │ (Java 21, Spring Boot 3.2)
├──────────────────────┤
│  Controllers (5)     │
│  Services (7)        │
│  Repositories (10)   │
│  Entities (14)       │
└──────┬───────────────┘
       │ JDBC
       ↓
┌──────────────────────┐
│  PostgreSQL (11 DB)  │ (UUID, FK, Índices)
└──────────────────────┘
```

**Seguridad:**
- JWT tokens (HS256)
- BCrypt passwords
- CORS filter

**Concurrencia:**
- Optimistic locking (version field)
- SERIALIZABLE transactions
- SELECT FOR UPDATE

**Idempotencia:**
- X-Idempotency-Key header
- UNIQUE constraint en orders

---

## ⏱️ Tiempos Típicos

| Operación | Tiempo |
|-----------|--------|
| Registro | <500ms |
| Login | <500ms |
| Listar eventos | <100ms |
| Ver evento | <100ms |
| Crear hold | <1s |
| Crear orden (pago) | <2s |
| Entrar a cola | <500ms |

---

## 🎯 Checklist Final

- [ ] PostgreSQL corriendo
- [ ] `mvn clean install` sin errores
- [ ] `mvn test` pasando
- [ ] `mvn spring-boot:run` inicia en 8080
- [ ] Frontend accesible en http://localhost:8080
- [ ] Registro funciona
- [ ] Login genera JWT
- [ ] Ver eventos lista eventos
- [ ] Crear hold funciona (max 6 asientos)
- [ ] Pagar orden funciona (90% éxito)

---

**Para detalles completos, ver:** README.md, ARCHITECTURE.md, TESTING_MANUAL.md

**Última actualización:** 2024  
**Versión:** 1.0.0-FINAL
