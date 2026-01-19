const express = require("express");
const router = express.Router();
const {
  obtenerNotasEstudiante,
  agregarNota,
  actualizarNota,
  eliminarNota,
  calcularPromedio,
} = require("../controllers/notasController");

// Rutas de notas
router.get("/estudiante/:estudianteId", obtenerNotasEstudiante);
router.get("/estudiante/:estudianteId/promedio", calcularPromedio);
router.post("/estudiante/:estudianteId", agregarNota);
router.put("/:id", actualizarNota);
router.delete("/:id", eliminarNota);

module.exports = router;
