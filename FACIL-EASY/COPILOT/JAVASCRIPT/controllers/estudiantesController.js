const { pool } = require("../config/database");

// Obtener todos los estudiantes
const obtenerEstudiantes = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM estudiantes ORDER BY id ASC"
    );
    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Error al obtener estudiantes:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener estudiantes",
      error: error.message,
    });
  }
};

// Obtener un estudiante por ID
const obtenerEstudiantePorId = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query("SELECT * FROM estudiantes WHERE id = $1", [
      id,
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Estudiante no encontrado",
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al obtener estudiante:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener estudiante",
      error: error.message,
    });
  }
};

// Crear un nuevo estudiante
const crearEstudiante = async (req, res) => {
  try {
    const { nombre, correo } = req.body;

    // Validaciones
    if (!nombre || !correo) {
      return res.status(400).json({
        success: false,
        message: "El nombre y correo son obligatorios",
      });
    }

    // Validar formato de correo
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      return res.status(400).json({
        success: false,
        message: "Formato de correo inválido",
      });
    }

    const result = await pool.query(
      "INSERT INTO estudiantes (nombre, correo) VALUES ($1, $2) RETURNING *",
      [nombre, correo]
    );

    res.status(201).json({
      success: true,
      message: "Estudiante creado exitosamente",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al crear estudiante:", error);

    // Error de correo duplicado
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "El correo ya está registrado",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al crear estudiante",
      error: error.message,
    });
  }
};

// Actualizar un estudiante
const actualizarEstudiante = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, correo } = req.body;

    // Validaciones
    if (!nombre || !correo) {
      return res.status(400).json({
        success: false,
        message: "El nombre y correo son obligatorios",
      });
    }

    // Validar formato de correo
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correo)) {
      return res.status(400).json({
        success: false,
        message: "Formato de correo inválido",
      });
    }

    const result = await pool.query(
      "UPDATE estudiantes SET nombre = $1, correo = $2 WHERE id = $3 RETURNING *",
      [nombre, correo, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Estudiante no encontrado",
      });
    }

    res.json({
      success: true,
      message: "Estudiante actualizado exitosamente",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al actualizar estudiante:", error);

    // Error de correo duplicado
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "El correo ya está registrado",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error al actualizar estudiante",
      error: error.message,
    });
  }
};

// Eliminar un estudiante
const eliminarEstudiante = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM estudiantes WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Estudiante no encontrado",
      });
    }

    res.json({
      success: true,
      message: "Estudiante eliminado exitosamente",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Error al eliminar estudiante:", error);
    res.status(500).json({
      success: false,
      message: "Error al eliminar estudiante",
      error: error.message,
    });
  }
};

// Obtener estudiantes con sus promedios
const obtenerEstudiantesConPromedio = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM estudiantes_con_promedio ORDER BY id ASC"
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Error al obtener estudiantes con promedio:", error);
    res.status(500).json({
      success: false,
      message: "Error al obtener estudiantes con promedio",
      error: error.message,
    });
  }
};

// Filtrar estudiantes por promedio mínimo
const filtrarPorPromedio = async (req, res) => {
  try {
    const { minPromedio } = req.query;

    if (!minPromedio || isNaN(minPromedio)) {
      return res.status(400).json({
        success: false,
        message: "Debe proporcionar un promedio mínimo válido",
      });
    }

    const result = await pool.query(
      "SELECT * FROM estudiantes_con_promedio WHERE promedio >= $1 ORDER BY promedio DESC",
      [parseFloat(minPromedio)]
    );

    res.json({
      success: true,
      data: result.rows,
      filtro: {
        promedioMinimo: parseFloat(minPromedio),
        resultadosEncontrados: result.rows.length,
      },
    });
  } catch (error) {
    console.error("Error al filtrar estudiantes:", error);
    res.status(500).json({
      success: false,
      message: "Error al filtrar estudiantes",
      error: error.message,
    });
  }
};

module.exports = {
  obtenerEstudiantes,
  obtenerEstudiantePorId,
  crearEstudiante,
  actualizarEstudiante,
  eliminarEstudiante,
  obtenerEstudiantesConPromedio,
  filtrarPorPromedio,
};
