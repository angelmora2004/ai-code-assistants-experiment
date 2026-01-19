# SETUP Y DEPLOY - Boletería Qodo Java

## ⚡ Quick Start (5 minutos)

### Prerequisites
- Java 21+ instalado
- Maven 3.8+ instalado
- PostgreSQL 13+ en ejecución en localhost:5432

### 1. Crear Base de Datos
```bash
# En PowerShell (Windows)
psql -U postgres -f setup_database.sql

# En Bash (Linux/Mac)
psql -U postgres -f setup_database.sql
```

**Credenciales de BD:**
- Database: `boleteria_db`
- User: `boleteria`
- Password: `boleteria123`
- Host: `localhost`
- Port: `5432`

### 2. Compilar e Iniciar

**Windows:**
```powershell
.\start.bat
```

**Linux/Mac:**
```bash
chmod +x start.sh
./start.sh
```

O manualmente:
```bash
mvn clean package
mvn flyway:migrate
mvn spring-boot:run
```

### 3. Acceder a la Aplicación
```
Frontend: http://localhost:8080
API:      http://localhost:8080/api
```

---

## 🔍 Troubleshooting

### PostgreSQL Connection Refused
**Problema:** `connection refused localhost:5432`

**Solución:**
```bash
# Verificar que PostgreSQL está corriendo
# Windows: Buscar "Services" → PostgreSQL debe estar en estado "Running"
# Linux: sudo systemctl status postgresql
# Mac: brew services list

# Si no está corriendo, iniciar:
# Windows: net start postgresql-x64-XX
# Linux: sudo systemctl start postgresql
# Mac: brew services start postgresql
```

### Maven Build Failures
**Problema:** `BUILD FAILURE - Missing dependencies`

**Solución:**
```bash
# Limpiar caché y reintentar
mvn clean install -U

# Si persiste, verificar conexión a internet
# Algunos repos pueden estar caídos, reintentar en 5 minutos
```

### Port 8080 Already in Use
**Problema:** `Tomcat unable to start on port 8080`

**Solución:**
```bash
# Opción 1: Matar proceso en puerto 8080
# Windows (PowerShell):
Get-Process -Id (Get-NetTCPConnection -LocalPort 8080).OwningProcess | Stop-Process -Force

# Linux/Mac:
lsof -ti:8080 | xargs kill -9

# Opción 2: Cambiar puerto en application.yml
server:
  port: 9090  # Cambiado a 9090
```

### JWT Token Issues
**Problema:** `401 Unauthorized - Invalid JWT token`

**Solución:**
```bash
# 1. Limpiar localStorage en navegador (F12 → Storage)
# 2. Hacer logout (si está logeado)
# 3. Hacer login nuevamente
# 4. Si persiste, reiniciar aplicación: Ctrl+C en terminal, mvn spring-boot:run
```

### Database Migration Fails
**Problema:** `Flyway migration failed`

**Solución:**
```bash
# 1. Verificar que la BD existe:
psql -U postgres -l

# 2. Si no existe, ejecutar setup:
psql -U postgres -f setup_database.sql

# 3. Si las migraciones fallaron, limpiar e reintentar:
mvn flyway:clean
mvn flyway:migrate

# 4. Si la tabla ya existe, borrar y recrear:
psql -U boleteria -d boleteria_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
mvn flyway:migrate
```

### Frontend Not Loading
**Problema:** `http://localhost:8080 muestra 404 Not Found`

**Solución:**
```bash
# 1. Verificar que los archivos HTML estén en src/main/resources/static/
# 2. Verificar en logs que dice "Mapped"
# 3. Intentar: http://localhost:8080/index.html
# 4. Si persiste, limpiar cache: Ctrl+Shift+R en navegador
# 5. Verificar en consola del navegador (F12) si hay errores de CORS
```

### CORS Errors
**Problema:** `No 'Access-Control-Allow-Origin' header`

**Solución:**
```bash
# AppConfig.java ya tiene CORS configurado para http://localhost:8080
# Si necesitas agregar más dominios, editar:
# src/main/java/com/dificil/config/AppConfig.java
# En el método corsFilter(), agregar:
registry.addMapping("/**")
    .allowedOrigins("https://mi-dominio.com")  // Agregar aquí
```

### Hold Expiration Not Working
**Problema:** Los holds no expiran después de 8 minutos

**Solución:**
```bash
# HoldService tiene @Scheduled que corre cada minuto
# Si no funciona:
# 1. Verificar que @EnableScheduling está en BoletoriaApplication.java ✓
# 2. Verificar logs para "Running expiration task"
# 3. Cambiar intervalo en HoldService:
@Scheduled(fixedDelay = 60000)  // 1 minuto
public void releaseExpiredHolds() { }

# 4. Si necesitas más frecuencia (ej: cada 10 segundos):
@Scheduled(fixedDelay = 10000)
```

### Tests Failing
**Problema:** `mvn test` falla algunos tests

**Solución:**
```bash
# 1. Ver logs detallados:
mvn test -X

# 2. Ejecutar solo un test específico:
mvn test -Dtest=HoldServiceTest

# 3. Si TestContainers falla (BD en contenedor):
# - Verificar que Docker está corriendo
# - O usar BD H2 en memoria (ya configurado en application-test.yml)

# 4. Si es problema de timeout, aumentar en pom.xml:
<maven.surefire.timeout>300</maven.surefire.timeout>
```

### Password Encoding Issues
**Problema:** `Invalid credentials` cuando intento login con contraseña correcta

**Solución:**
```bash
# Las contraseñas se hashean con BCrypt
# No es posible invertir el hash
# Para reset de password, ejecutar SQL directo:

psql -U boleteria -d boleteria_db
UPDATE users SET password_hash = '$2a$10$...' WHERE email = 'usuario@email.com';

# O usar este comando para generar hash BCrypt:
# En Java:
String password = "newPassword123";
String encoded = new BCryptPasswordEncoder().encode(password);
System.out.println(encoded);

# Luego ejecutar SQL con el hash generado
```

### Timeout Errors
**Problema:** `java.io.IOException: No such file or directory` al ejecutar migrations

**Solución:**
```bash
# 1. Asegurar que la ruta a los scripts es correcta:
ls -la src/main/resources/db/migration/

# 2. Si los archivos no existen, recalcularlos o reconstruir proyecto:
mvn clean

# 3. Aumentar timeout de operaciones en application.yml:
spring:
  jpa:
    hibernate:
      use-new-id-generator-mappings: true
  datasource:
    hikari:
      connection-timeout: 30000
      maximum-pool-size: 10
```

---

## 📊 Verificar Estado de la Aplicación

### Health Check
```bash
curl http://localhost:8080/actuator/health
```

### Ver Logs en Tiempo Real
```bash
# Si está corriendo en terminal:
# Los logs aparecen en tiempo real

# Si está corriendo en background:
# Linux/Mac:
tail -f target/app.log

# Windows (PowerShell):
Get-Content -Path target/app.log -Tail 50 -Wait
```

### Probar Endpoints

**1. Registrar usuario:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

**2. Login:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

**3. Listar eventos:**
```bash
curl http://localhost:8080/api/events
```

---

## 🔧 Variables de Entorno

Crear archivo `.env` en la raíz del proyecto (opcional, aplicación tiene valores por defecto):

```properties
# Database
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/boleteria_db
SPRING_DATASOURCE_USERNAME=boleteria
SPRING_DATASOURCE_PASSWORD=boleteria123

# JWT
JWT_SECRET=my-secret-key-min-32-characters-long-here
JWT_EXPIRATION_MS=86400000

# Server
SERVER_PORT=8080

# Logging
LOGGING_LEVEL_COM_DIFICIL=DEBUG

# Hold TTL (minutos)
HOLD_TTL_MINUTES=8
```

Cargar en aplicación:
```bash
# Linux/Mac:
export $(cat .env | xargs)
mvn spring-boot:run

# Windows (PowerShell):
Get-Content .env | ForEach-Object {
    $var = $_.Split('=')
    if ($var.Length -eq 2) {
        [Environment]::SetEnvironmentVariable($var[0], $var[1], "Process")
    }
}
mvn spring-boot:run
```

---

## 📦 Dependencias Principales

| Dependencia | Versión | Propósito |
|-------------|---------|----------|
| Spring Boot | 3.2.0 | Framework web |
| PostgreSQL Driver | 42.6.0 | Conectar PostgreSQL |
| Spring Data JPA | 3.2.0 | ORM |
| JJWT | 0.12.3 | JWT tokens |
| Flyway | 9.22.0 | Migraciones SQL |
| Lombok | 1.18.30 | Reduce boilerplate |
| JUnit 5 | 5.9.2 | Testing |
| TestContainers | 1.17.6 | Tests con contenedores |

---

## 🚀 Deploy a Producción

### Build JAR Standalone
```bash
mvn clean package -DskipTests
java -jar target/boleteria-0.1.0.jar
```

### Docker
```bash
# Crear Dockerfile en raíz:
FROM openjdk:21-slim
COPY target/boleteria-0.1.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]

# Build:
docker build -t boleteria:latest .

# Run:
docker run -d \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://host.docker.internal:5432/boleteria_db \
  -e SPRING_DATASOURCE_USERNAME=boleteria \
  -e SPRING_DATASOURCE_PASSWORD=boleteria123 \
  -p 8080:8080 \
  boleteria:latest
```

### Docker Compose
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: boleteria_db
      POSTGRES_USER: boleteria
      POSTGRES_PASSWORD: boleteria123
    ports:
      - "5432:5432"
  
  app:
    build: .
    ports:
      - "8080:8080"
    environment:
      SPRING_DATASOURCE_URL: jdbc:postgresql://postgres:5432/boleteria_db
    depends_on:
      - postgres
```

Run:
```bash
docker-compose up -d
```

---

## ✅ Checklist de Setup

- [ ] Java 21+ instalado (`java -version`)
- [ ] Maven 3.8+ instalado (`mvn -version`)
- [ ] PostgreSQL 13+ corriendo en localhost:5432
- [ ] Base de datos creada: `setup_database.sql` ejecutado
- [ ] Proyecto compilado: `mvn clean package`
- [ ] Migraciones ejecutadas: `mvn flyway:migrate`
- [ ] Tests pasando: `mvn test`
- [ ] Aplicación iniciada: `mvn spring-boot:run`
- [ ] Frontend accesible: `http://localhost:8080`
- [ ] API respondiendo: `curl http://localhost:8080/api/events`
- [ ] Logs sin errores críticos

---

## 📞 Contacto & Soporte

Para reportar problemas o sugerencias:

1. Revisar logs en `target/boleteria.log`
2. Ejecutar `mvn clean install` para resetear
3. Verificar que PostgreSQL está corriendo
4. Intentar con puerto 9090 si 8080 está ocupado

---

**Última actualización:** 2024
**Versión:** 1.0.0
**Ambiente:** Development/Production-ready
