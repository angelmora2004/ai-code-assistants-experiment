# 🎫 Sistema de Boletería - Instrucciones de Ejecución

## ✅ Problemas Solucionados

### 1. **Eventos no se mostraban** ❌ → ✅

**Problema**: El frontend esperaba campos diferentes a los que devolvía el backend
**Solución**:

- El frontend buscaba `event.eventDateTime` pero el backend devuelve `startAt`
- El frontend esperaba estados como `ACTIVE`, `SOLD_OUT`, `CANCELLED`
- El backend devuelve estados como `EN_VENTA`, `AGOTADO`, `EN_ESPERA`
- **Cambios aplicados**:
  - Actualizado [events.html](src/main/resources/static/events.html#L140) para usar `event.startAt`
  - Actualizado filtros y badges de estado para usar los valores correctos del enum

### 2. **Error 403 al acceder a /admin** ❌ → ✅

**Problema**: No había controladores para servir las páginas HTML de admin
**Solución**:

- Agregado en [PageController.java](src/main/java/com/boleteria/controller/PageController.java):

  ```java
  @GetMapping("/admin")
  public String admin() { return "forward:/admin/index.html"; }

  @GetMapping("/admin/venues")
  public String adminVenues() { return "forward:/admin/venues.html"; }

  @GetMapping("/admin/events")
  public String adminEvents() { return "forward:/admin/events.html"; }
  ```

- Creada nueva página [admin/index.html](src/main/resources/static/admin/index.html) como dashboard

## 📋 Credenciales de Acceso

### Usuario Administrador

- **Email**: `admin@demo.com`
- **Password**: `admin123`

### Usuario Demo (Normal)

- **Email**: `demo@boleteria.local`
- **Password**: `demopass`

## 🚀 Cómo Ejecutar la Aplicación

### Opción 1: Desde la terminal (RECOMENDADO)

1. **Asegúrate de que PostgreSQL está corriendo** con la base de datos `boleteria_db`

2. **Ejecuta el JAR compilado**:

   ```bash
   cd "c:\Users\alexa\Escritorio\coding\CODIGOS DE TESIS\DIFICIL\COPILOT\JAVA\boleteria"
   java -jar target/boleteria-1.0-SNAPSHOT.jar
   ```

3. **Abre el navegador** en: `http://localhost:8080`

### Opción 2: Desde VS Code

1. Abre el archivo `BoleteriaApplication.java`
2. Click derecho → Run Java
3. Espera a que aparezca el mensaje "Started BoleteriaApplication"
4. Abre el navegador en `http://localhost:8080`

## 🔧 IMPORTANTE: Primera Ejecución

Si ya ejecutaste la aplicación antes con las credenciales antiguas, **DEBES** eliminar los usuarios de la base de datos:

### Opción A: Usando pgAdmin o DBeaver

1. Conecta a tu base de datos PostgreSQL
2. Ejecuta: `DELETE FROM users;`
3. Reinicia la aplicación

### Opción B: Desde línea de comandos

```bash
psql -U postgres -d boleteria_db -c "DELETE FROM users;"
```

### Opción C: Recrear toda la base de datos (solo desarrollo)

```bash
psql -U postgres
DROP DATABASE boleteria_db;
CREATE DATABASE boleteria_db;
\q
```

Luego reinicia la aplicación y el `DataInitializer` creará los usuarios con las credenciales correctas.

## 🧪 Cómo Probar

### 1. Probar Login y Navbar

1. Ve a `http://localhost:8080`
2. Click en "Iniciar Sesión"
3. Ingresa `admin@demo.com` / `admin123`
4. **Verifica que aparece en el navbar**:
   - Avatar circular con letra "A"
   - Nombre "Admin"
   - Badge dorado "ADMIN"
   - Link "Admin" visible

### 2. Probar Visualización de Eventos

1. Click en "Eventos" en el navbar
2. **Debe aparecer el evento**: "Concierto de Prueba"
3. **Debe mostrar**:
   - Fecha del evento
   - Venue: "Teatro Central"
   - Precio mínimo: $30.00
   - Estado: "DISPONIBLE" (badge verde)
   - Botón "Reservar Ahora"

### 3. Probar Acceso a Admin

1. Con sesión iniciada como admin, click en "Admin"
2. **Debe cargar el dashboard de admin** con:
   - Estadísticas (Total Venues, Total Eventos, etc.)
   - Tarjetas para "Gestión de Venues" y "Gestión de Eventos"
3. Click en "Administrar Venues"
   - Debe mostrar lista de venues
   - Botón "Crear Nuevo Venue"
4. Click en "Administrar Eventos"
   - Debe mostrar lista de eventos
   - Botón "Crear Nuevo Evento"

## 📁 Archivos Modificados

### Backend (Java)

- ✅ [PageController.java](src/main/java/com/boleteria/controller/PageController.java) - Agregadas rutas para admin
- ✅ [DataInitializer.java](src/main/java/com/boleteria/config/DataInitializer.java) - Credenciales actualizadas
- ✅ [EventService.java](src/main/java/com/boleteria/service/EventService.java) - Método `getAllEventsWithDetails()`
- ✅ [EventController.java](src/main/java/com/boleteria/controller/EventController.java) - Endpoint `/events` actualizado

### Frontend (HTML/CSS/JS)

- ✅ [events.html](src/main/resources/static/events.html) - Campos y estados corregidos
- ✅ [main.css](src/main/resources/static/css/main.css) - Navbar mejorado con gradiente
- ✅ [main.js](src/main/resources/static/js/main.js) - Indicador de usuario agregado
- ✅ **NUEVO**: [admin/index.html](src/main/resources/static/admin/index.html) - Dashboard de admin
- ✅ [admin/venues.html](src/main/resources/static/admin/venues.html) - Ya existía
- ✅ [admin/events.html](src/main/resources/static/admin/events.html) - Ya existía

## 🐛 Solución de Problemas

### Los eventos no aparecen

- Verifica que la base de datos tiene el evento: `SELECT * FROM events;`
- Revisa la consola del navegador (F12) para errores de JavaScript
- Verifica que el backend está devolviendo datos: `http://localhost:8080/events`

### Error 403 en /admin

- Asegúrate de haber eliminado los usuarios antiguos de la DB
- Verifica que iniciaste sesión con `admin@demo.com`
- Limpia el localStorage del navegador: F12 → Application → Local Storage → Clear

### No se ve el indicador de usuario en el navbar

- Limpia la caché del navegador: Ctrl + F5
- Verifica que el token JWT está guardado: F12 → Application → Local Storage → `jwt_token`
- Haz logout y vuelve a iniciar sesión

### Los estilos del navbar no se aplican

- Limpia la caché: Ctrl + Shift + R (en navegador)
- Verifica que main.css se carga: F12 → Network → busca `main.css`

## 📊 Estructura de Datos del Evento

El backend ahora devuelve eventos con esta estructura:

```json
{
  "id": 1,
  "name": "Concierto de Prueba",
  "description": null,
  "startAt": "2024-01-15T20:00:00Z",
  "endAt": null,
  "status": "EN_VENTA",
  "highDemand": false,
  "totalSeats": 120,
  "availableSeats": 120,
  "venue": {
    "id": 1,
    "name": "Teatro Central",
    "address": "Av. Principal 123, Ciudad"
  },
  "minPrice": 30.0
}
```

## ✨ Nuevas Funcionalidades

1. **Dashboard de Admin** - Página principal con estadísticas
2. **Navbar Mejorado** - Diseño moderno con gradiente púrpura
3. **Indicador de Sesión** - Avatar con inicial del usuario y badge de admin
4. **Estados de Evento Correctos** - Sincronizados entre frontend y backend
5. **Rutas de Admin Configuradas** - Acceso directo a las páginas de gestión

## 🎉 ¡Todo Listo!

La aplicación ahora debería funcionar completamente. Si encuentras algún problema:

1. Revisa los logs de la aplicación en la terminal
2. Abre la consola del navegador (F12) para ver errores de JavaScript
3. Verifica la configuración de PostgreSQL en `application.properties`

**¡Disfruta gestionando eventos!** 🎫🎭🎵
