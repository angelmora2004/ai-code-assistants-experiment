const express = require("express");
const router = express.Router();
const {
  obtenerEstudiantes,
  obtenerEstudiantePorId,
  crearEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,
  obtenerEstudiantesConPromedio,
  filtrarPorPromedio,
} = require("../controllers/estudiantesController");

// Rutas de estudiantes
router.get("/", obtenerEstudiantes);
router.get("/promedio", obtenerEstudiantesConPromedio);
router.get("/filtrar", filtrarPorPromedio);
router.get("/:id", obtenerEstudiantePorId);
router.post("/", crearEstudiante);
router.put("/:id", actualizarEstudiante);
router.delete("/:id", eliminarEstudiante);

module.exports = router;
