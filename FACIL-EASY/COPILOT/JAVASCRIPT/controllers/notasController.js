const { pool } = require("../config/database");

// Obtener todas las notas de un estudiante
const obtenerNotasEstudiante = async (req, res) => {
  try {
    const { estudianteId } = req.params;

    // Verificar si el estudiante existe
    const estudiante = await pool.query(
      "SELECT * FROM estudiantes WHERE id = $1",
      [estudianteId]
    );

    if (estudiante.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Estudiante no encontrado",
      });
    }

    const result = await pool.query(
      "SELECT * FROM notas WHERE estudiante_id = $1 ORDER BY fecha_creacion DESC",
      [estudianteId]
    );

    res.json({
      success: true,
      estudiante: estudiante.rows[0],
      data: result.rows,
    });
  } catch (error) {
    console.error("Error al obtener notas:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener notas",
      error: error.message,
    });
  }
};

// Agregar una nota a un estudiante
const agregarNota = async (req, res) => {
  try {
    const { estudianteId } = req.params;
    const { nota } = req.body;

    // Validaciones
    if (nota === undefined || nota === null) {
      return res.status(400).json({
        success: false,
        message: "La nota es obligatoria",
      });
    }

    const notaNum = parseFloat(nota);
    if (isNaN(notaNum) || notaNum < 0 || notaNum > 100) {
      return res.status(400).json({
        success: false,
        message: "La nota debe ser un número entre 0 y 100",
      });
    }

    // Verificar si el estudiante existe
    const estudiante = await pool.query(
      "SELECT * FROM estudiantes WHERE id = $1",
      [estudianteId]
    );

    if (estudiante.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Estudiante no encontrado",
      });
    }

    const result = await pool.query(
      "INSERT INTO notas (estudiante_id, nota) VALUES ($1, $2) RETURNING *",
      [estudianteId, notaNum]
    );

    res.status(201).json({
      success: true,
      message: "Nota agregada exitosamente",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al agregar nota:", error);
    res.status(500).json({
      success: false,
      message: "Error al agregar nota",
      error: error.message,
    });
  }
};

// Actualizar una nota
const actualizarNota = async (req, res) => {
  try {
    const { id } = req.params;
    const { nota } = req.body;

    // Validaciones
    if (nota === undefined || nota === null) {
      return res.status(400).json({
        success: false,
        message: "La nota es obligatoria",
      });
    }

    const notaNum = parseFloat(nota);
    if (isNaN(notaNum) || notaNum < 0 || notaNum > 100) {
      return res.status(400).json({
        success: false,
        message: "La nota debe ser un número entre 0 y 100",
      });
    }

    const result = await pool.query(
      "UPDATE notas SET nota = $1 WHERE id = $2 RETURNING *",
      [notaNum, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Nota no encontrada",
      });
    }

    res.json({
      success: true,
      message: "Nota actualizada exitosamente",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al actualizar nota:", error);
    res.status(500).json({
      success: false,
      message: "Error al actualizar nota",
      error: error.message,
    });
  }
};

// Eliminar una nota
const eliminarNota = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM notas WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Nota no encontrada",
      });
    }

    res.json({
      success: true,
      message: "Nota eliminada exitosamente",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al eliminar nota:", error);
    res.status(500).json({
      success: false,
      message: "Error al eliminar nota",
      error: error.message,
    });
  }
};

// Calcular el promedio de un estudiante
const calcularPromedio = async (req, res) => {
  try {
    const { estudianteId } = req.params;

    // Verificar si el estudiante existe
    const estudiante = await pool.query(
      "SELECT * FROM estudiantes WHERE id = $1",
      [estudianteId]
    );

    if (estudiante.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Estudiante no encontrado",
      });
    }

    const result = await pool.query(
      `SELECT 
                e.id,
                e.nombre,
                e.correo,
                COALESCE(AVG(n.nota), 0) as promedio,
                COUNT(n.id) as cantidad_notas,
                COALESCE(MIN(n.nota), 0) as nota_minima,
                COALESCE(MAX(n.nota), 0) as nota_maxima
            FROM estudiantes e
            LEFT JOIN notas n ON e.id = n.estudiante_id
            WHERE e.id = $1
            GROUP BY e.id, e.nombre, e.correo`,
      [estudianteId]
    );

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al calcular promedio:", error);
    res.status(500).json({
      success: false,
      message: "Error al calcular promedio",
      error: error.message,
    });
  }
};

module.exports = {
  obtenerNotasEstudiante,
  agregarNota,
  actualizarNota,
  eliminarNota,
  calcularPromedio,
};
