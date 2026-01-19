const { Pool } = require("pg");
require("dotenv").config();

// Configuración del pool de conexiones a PostgreSQL (base de datos objetivo)
const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "gestion_estudiantes",
  password: process.env.DB_PASSWORD || "postgres",
  port: Number(process.env.DB_PORT) || 5432,
});

// Evento para monitorear errores en el pool
pool.on("error", (err) => {
  console.error("Error inesperado en el cliente de PostgreSQL:", err);
});

// Función: verificar la conexión
const testConnection = async () => {
  try {
    const { rows } = await pool.query("SELECT NOW() as now");
    console.log(
      `✓ Conexión exitosa a PostgreSQL (${
        rows[0].now.toISOString ? rows[0].now.toISOString() : rows[0].now
      })`
    );
    return true;
  } catch (error) {
    console.error("✗ Error al conectar a PostgreSQL:", error.message);
    return false;
  }
};

// Sanitiza el nombre de la base de datos para evitar inyección en CREATE DATABASE
const sanitizeDbName = (name) => {
  const valid = /^[a-zA-Z0-9_]+$/.test(name || "");
  if (!valid) {
    throw new Error(`Nombre de base de datos inválido: ${name}`);
  }
  return name;
};

// Inicializa la base de datos y el esquema (tablas, índices, vista)
const initDatabase = async () => {
  const user = process.env.DB_USER || "postgres";
  const host = process.env.DB_HOST || "localhost";
  const password = process.env.DB_PASSWORD || "angel";
  const port = Number(process.env.DB_PORT) || 5432;
  const dbName = sanitizeDbName(process.env.DB_NAME || "gestion_estudiantes");
  const adminDb = process.env.DB_ADMIN_DB || "postgres";

  // 1) Asegurar que la base de datos exista (conectando al DB admin - por defecto 'postgres')
  const adminPool = new Pool({ user, host, database: adminDb, password, port });
  try {
    const existsRes = await adminPool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );
    if (existsRes.rowCount === 0) {
      console.log(`⚙️  Creando base de datos '${dbName}'...`);
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`✓ Base de datos '${dbName}' creada`);
    }
  } catch (err) {
    // Si falla la creación, puede ser por permisos insuficientes. Continuamos y reportamos.
    if (err && err.message) {
      console.warn(
        "Aviso: No se pudo verificar/crear la base de datos (puede requerir permisos de superusuario).",
        err.message
      );
    } else {
      console.warn("Aviso: No se pudo verificar/crear la base de datos.");
    }
  } finally {
    await adminPool.end().catch(() => {});
  }

  // 2) Crear tablas, índices y vista en la base de datos objetivo
  try {
    // Tablas
    await pool.query(`
            CREATE TABLE IF NOT EXISTS estudiantes (
                id SERIAL PRIMARY KEY,
                nombre VARCHAR(100) NOT NULL,
                correo VARCHAR(100) UNIQUE NOT NULL,
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

    await pool.query(`
            CREATE TABLE IF NOT EXISTS notas (
                id SERIAL PRIMARY KEY,
                estudiante_id INTEGER NOT NULL REFERENCES estudiantes(id) ON DELETE CASCADE,
                nota DECIMAL(5,2) NOT NULL CHECK (nota >= 0 AND nota <= 100),
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

    // Índices
    await pool.query(
      "CREATE INDEX IF NOT EXISTS idx_estudiante_id ON notas(estudiante_id)"
    );
    await pool.query(
      "CREATE INDEX IF NOT EXISTS idx_estudiante_correo ON estudiantes(correo)"
    );

    // Vista de promedios
    await pool.query(`
            CREATE OR REPLACE VIEW estudiantes_con_promedio AS
            SELECT 
                e.id,
                e.nombre,
                e.correo,
                e.fecha_creacion,
                COALESCE(AVG(n.nota), 0) AS promedio,
                COUNT(n.id) AS cantidad_notas
            FROM estudiantes e
            LEFT JOIN notas n ON e.id = n.estudiante_id
            GROUP BY e.id, e.nombre, e.correo, e.fecha_creacion;
        `);

    console.log(
      "✓ Esquema verificado: tablas e índices creados, vista estudiantes_con_promedio lista"
    );
    return true;
  } catch (err) {
    console.error(
      "✗ Error al inicializar el esquema de base de datos:",
      err.message
    );
    return false;
  }
};

module.exports = {
  pool,
  testConnection,
  initDatabase,
};
