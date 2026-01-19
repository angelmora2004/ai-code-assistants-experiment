const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const { testConnection, initDatabase } = require("./config/database");
const estudiantesRoutes = require("./routes/estudiantes");
const notasRoutes = require("./routes/notas");

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, "public")));

// Rutas de la API
app.use("/api/estudiantes", estudiantesRoutes);
app.use("/api/notas", notasRoutes);

// Ruta raíz
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Ruta de prueba
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API funcionando correctamente",
    timestamp: new Date().toISOString(),
  });
});

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Ruta no encontrada",
  });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error("Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Error interno del servidor",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// Iniciar servidor
const iniciarServidor = async () => {
  try {
    // Verificar conexión e inicializar esquema (tablas y vista)
    const conexionExitosa = await testConnection();
    if (!conexionExitosa) {
      console.error(
        "No se pudo conectar a la base de datos. Verifica la configuración."
      );
      process.exit(1);
    }

    const esquemaOk = await initDatabase();
    if (!esquemaOk) {
      console.error("No se pudo inicializar el esquema de la base de datos.");
      process.exit(1);
    }

    app.listen(PORT, () => {
      console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
      console.log(`📊 API disponible en http://localhost:${PORT}/api`);
      console.log(`💻 Frontend disponible en http://localhost:${PORT}`);
      console.log(`\nPresiona CTRL+C para detener el servidor\n`);
    });
  } catch (error) {
    console.error("Error al iniciar el servidor:", error);
    process.exit(1);
  }
};

iniciarServidor();

module.exports = app;
