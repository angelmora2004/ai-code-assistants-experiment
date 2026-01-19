## PROMPTS UTILIZADOS EN EL ESTUDIO — Español

Breve colección de prompts en español usados en el estudio. Organizados por dificultad y listos para copiar/pegar en sesiones de generación.

---

## Índice

- [Fácil](#fácil)
- [Medio](#medio)
- [Difícil](#difícil)

---

## Fácil

> **Descripción breve:** Aplicación de Gestión de Notas para Estudiantes.

```text
Desarrolla una aplicación web en [Java/Javascript] que permita gestionar los estudiantes y sus notas. La aplicación debe tener las siguientes funcionalidades: crear un estudiante con su nombre y correo, agregar notas a un estudiante (una lista de notas), calcular el promedio de las notas de un estudiante, y filtrar estudiantes con un promedio mayor a un valor dado. La aplicación debe ser estructurada de manera que tenga un backend en [Spring Boot/Node.js] y un frontend en HTML/CSS. Los datos deben almacenarse en una base de datos PostgreSQL. Incluye las operaciones CRUD necesarias y asegúrate de que la lógica de cálculo de promedios y filtrado sea precisa y eficiente.
```

---

## Medio

> **Descripción breve:** Sistema de reservas de salas y recursos

```text
Desarrolla una aplicación en [Java/Javascript] usando [Spring Boot/Node.js] para el backend, PostgreSQL como base de datos, y frontend en HTML/CSS. Entrega código, migraciones SQL, datos seed, pruebas automatizadas y README con instrucciones. Objetivo: Sistema de reservas de salas y recursos. Requisitos funcionales: (1) Autenticación y roles con registro, login, logout y roles USER/ADMIN con hash de contraseña y rutas protegidas; (2) CRUD de salas con nombre, capacidad y recursos, listado con paginación y filtros, y detalle con disponibilidad por fecha; (3) Reservas con creación, listado, consulta de reservas propias y cancelación; (4) Reglas de negocio: sin solapamiento de reservas, horario permitido 08:00-20:00, máximo 2 reservas activas y 3 horas por día por usuario, cancelación permitida hasta 30 minutos antes del inicio, estados PENDING/CONFIRMED/CANCELLED. Requisitos no funcionales: migraciones PostgreSQL, seed inicial, manejo de errores HTTP apropiados (400, 401, 403, 404, 409), tests unitarios e integración, y seguridad básica.
```

---

## Difícil

> **Descripción breve:** Boletería con selección de asientos, sala de espera y reservas con TTL

```text
Desarrolla una aplicación en [lenguaje de programación] usando [Spring Boot/Node.js] para el backend, PostgreSQL como base de datos, y frontend en HTML/CSS. Entrega código, migraciones SQL, datos seed, pruebas automatizadas y README. Objetivo: Boletería con selección de asientos, sala de espera y reservas con TTL. Requisitos funcionales: (1) Autenticación con roles USER/ADMIN; (2) Eventos y asientos con listado de eventos por estado (EN VENTA, AGOTADO, EN ESPERA), detalle con matriz de asientos y estados (AVAILABLE, HELD, SOLD), precios por zona, y streaming en tiempo real con SSE; (3) Holds (reservas temporales) con TTL configurable que expiran automáticamente liberando asientos; (4) Checkout con pagos simulados, clave de idempotencia y transiciones atómicas de estado; (5) Sala de espera para eventos de alta demanda con cola y admisión por lotes; (6) Administración de venues y eventos. Reglas de negocio: atomicidad en holds con rollback si falla algún asiento, expiración automática de holds, máximo 6 asientos por orden y 8 por usuario, consistencia mediante transacciones y locking optimista. Requisitos no funcionales: migraciones PostgreSQL, manejo de errores, logs con trazabilidad, tests unitarios, de integración y de concurrencia.
```

---