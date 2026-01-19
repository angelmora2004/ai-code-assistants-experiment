# Casos de Prueba y Validación

## Casos de Prueba Automáticos (JUnit)

### AuthServiceTest
- ✅ Registro exitoso de usuario
- ✅ Registro con email duplicado (falla)
- ✅ Registro con email inválido (falla)
- ✅ Registro con contraseña corta (falla)
- ✅ Login con credenciales inválidas (falla)

### RoomServiceTest
- ✅ Crear sala exitosamente
- ✅ Crear sala con datos inválidos (falla)
- ✅ Actualizar sala existente
- ✅ Actualizar sala inexistente (falla)
- ✅ Eliminar sala existente
- ✅ Eliminar sala inexistente (falla)

### ReservationServiceTest
- ✅ Crear reserva exitosamente
- ✅ Crear reserva con solapamiento (409 Conflict)
- ✅ Crear reserva fuera de horario permitido (400)
- ✅ Crear reserva excediendo máximo de reservas activas (400)
- ✅ Crear reserva excediendo máximo de horas por día (400)
- ✅ Cancelar reserva exitosamente
- ✅ Cancelar reserva con menos de 30 minutos (400)
- ✅ Cancelar reserva de otro usuario (403 Forbidden)

## Casos de Prueba Manuales

### Autenticación
1. **Registro de nuevo usuario**
   - Ir a `/register.html`
   - Completar formulario con datos válidos
   - Verificar redirección a login
   - Verificar que el usuario puede hacer login

2. **Login con credenciales inválidas**
   - Ir a `/login.html`
   - Ingresar email/contraseña incorrectos
   - Verificar mensaje de error visible

3. **Acceso a rutas protegidas sin autenticación**
   - Intentar acceder a `/rooms.html` sin login
   - Verificar redirección a `/login.html`

### Gestión de Salas (ADMIN)
1. **Crear sala como ADMIN**
   - Login como admin@example.com
   - Ir a `/admin/rooms.html`
   - Crear nueva sala con recursos
   - Verificar que aparece en el listado

2. **Acceso denegado para USER**
   - Login como user@example.com
   - Intentar acceder a `/admin/rooms.html`
   - Verificar mensaje de acceso denegado

3. **Editar sala existente**
   - Hacer clic en "Editar" en una sala
   - Modificar nombre y capacidad
   - Verificar actualización exitosa

4. **Eliminar sala**
   - Hacer clic en "Eliminar"
   - Confirmar eliminación
   - Verificar que desaparece del listado

### Búsqueda y Filtros
1. **Filtrar por nombre**
   - En `/rooms.html`, ingresar "Conferencias" en búsqueda
   - Hacer clic en "Filtrar"
   - Verificar que solo muestra salas con ese nombre

2. **Filtrar por capacidad mínima**
   - Ingresar "10" en capacidad mínima
   - Verificar que solo muestra salas con capacidad >= 10

3. **Filtrar por recurso**
   - Ingresar "WiFi" en filtro de recurso
   - Verificar que solo muestra salas con ese recurso

4. **Paginación**
   - Si hay más de 9 salas, verificar botones de paginación
   - Navegar entre páginas

### Disponibilidad
1. **Ver disponibilidad de sala**
   - Ir a detalle de sala
   - Seleccionar fecha actual
   - Hacer clic en "Ver Disponibilidad"
   - Verificar que muestra slots libres/ocupados

2. **Disponibilidad con reservas existentes**
   - Verificar que slots ocupados muestran color rojo
   - Verificar que slots libres muestran color verde

### Crear Reservas
1. **Reserva exitosa en horario permitido**
   - Seleccionar fecha y hora de inicio: hoy a las 14:00 UTC
   - Seleccionar hora de fin: hoy a las 15:00 UTC
   - Hacer clic en "Crear Reserva"
   - Verificar mensaje de éxito
   - Verificar redirección a "Mis Reservas"

2. **Reserva fuera de horario (antes de 8:00)**
   - Intentar crear reserva a las 07:00 UTC
   - Verificar error: "solo entre 08:00 y 20:00"

3. **Reserva fuera de horario (después de 20:00)**
   - Intentar crear reserva a las 21:00 UTC
   - Verificar error: "solo entre 08:00 y 20:00"

4. **Reserva con solapamiento**
   - Crear reserva de 10:00 a 11:00
   - Intentar crear otra de 10:30 a 11:30 en la misma sala
   - Verificar error 409: "conflicto con reserva existente"

5. **Exceder máximo de reservas activas**
   - Crear 2 reservas futuras
   - Intentar crear una tercera
   - Verificar error: "máximo de 2 reservas activas"

6. **Exceder máximo de horas por día**
   - Crear reserva de 2 horas (10:00-12:00)
   - Intentar crear otra de 2 horas el mismo día
   - Verificar error: "máximo de 3 horas por día"

### Gestión de Reservas
1. **Ver mis reservas**
   - Ir a `/my-reservations.html`
   - Verificar que muestra todas las reservas del usuario
   - Verificar estados: CONFIRMED, CANCELLED

2. **Cancelar reserva con tiempo suficiente**
   - Crear reserva para dentro de 2 horas
   - Hacer clic en "Cancelar"
   - Confirmar cancelación
   - Verificar que estado cambia a CANCELLED

3. **Intentar cancelar con menos de 30 minutos**
   - Crear reserva para dentro de 20 minutos
   - Intentar cancelar
   - Verificar error: "no se puede cancelar con menos de 30 minutos"

4. **No poder cancelar reserva de otro usuario**
   - Login como user1
   - Intentar cancelar reserva de user2 (vía API)
   - Verificar error 403 Forbidden

## Pruebas de Integración

### Flujo completo de usuario
1. Registro → Login → Ver salas → Ver detalle → Crear reserva → Ver mis reservas → Cancelar
2. Login como ADMIN → Crear sala → Verificar que aparece en lista pública → Logout

### Validación de reglas temporales
1. Crear 3 reservas de 1 hora cada una el mismo día (debe funcionar)
2. Intentar crear 4ta reserva el mismo día (debe fallar)
3. Crear reservas en días diferentes (debe funcionar)

### Validación de solapamientos
1. Usuario A crea reserva 10:00-11:00 en Sala 1
2. Usuario B intenta crear reserva 10:30-11:30 en Sala 1 (debe fallar)
3. Usuario B crea reserva 10:00-11:00 en Sala 2 (debe funcionar)

## Comandos de Prueba

### Ejecutar todos los tests
```bash
mvn test
```

### Ejecutar tests de un servicio específico
```bash
mvn test -Dtest=ReservationServiceTest
mvn test -Dtest=AuthServiceTest
mvn test -Dtest=RoomServiceTest
```

### Ver reporte de cobertura (opcional)
```bash
mvn jacoco:report
```

## Pruebas con curl/Postman

### Registro
```bash
curl -X POST http://localhost:7000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

### Login
```bash
curl -X POST http://localhost:7000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}' \
  -c cookies.txt
```

### Crear Reserva
```bash
curl -X POST http://localhost:7000/api/reservations \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"roomId":1,"start":"2025-11-12T10:00:00Z","end":"2025-11-12T11:00:00Z"}'
```

### Ver Disponibilidad
```bash
curl "http://localhost:7000/api/rooms/1/availability?date=2025-11-12"
```

## Resultados Esperados

✅ Todos los tests unitarios pasan
✅ Validación de reglas de negocio funciona correctamente
✅ Manejo de errores es claro y visible
✅ Frontend responde correctamente a errores del backend
✅ Horarios se manejan correctamente en UTC
✅ Formatos ISO-8601 se usan consistentemente
