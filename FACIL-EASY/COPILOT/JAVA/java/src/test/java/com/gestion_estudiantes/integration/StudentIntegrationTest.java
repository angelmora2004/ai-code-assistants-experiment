package com.gestion_estudiantes.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gestion_estudiantes.model.Grade;
import com.gestion_estudiantes.model.Student;
import com.gestion_estudiantes.repository.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class StudentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private StudentRepository studentRepository;

    @BeforeEach
    void setUp() {
        studentRepository.deleteAll();
    }

    @Test
    void testCompleteStudentWorkflow() throws Exception {
        // 1. Crear un estudiante
        Student student = new Student("Juan Pérez", "juan@example.com");

        String createResponse = mockMvc.perform(post("/api/students")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(student)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.name").value("Juan Pérez"))
                .andExpect(jsonPath("$.email").value("juan@example.com"))
                .andReturn().getResponse().getContentAsString();

        Student created = objectMapper.readValue(createResponse, Student.class);
        Long studentId = created.getId();
        assertNotNull(studentId);

        // 2. Verificar que el estudiante existe en BD
        assertTrue(studentRepository.findById(studentId).isPresent());

        // 3. Agregar notas al estudiante
        Map<String, List<Double>> gradesPayload = Map.of("grades", List.of(85.0, 90.0, 95.0));

        mockMvc.perform(post("/api/students/" + studentId + "/grades")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(gradesPayload)))
                .andExpect(status().isOk());

        // 4. Verificar que las notas se guardaron
        Student withGrades = studentRepository.findById(studentId).orElseThrow();
        assertEquals(3, withGrades.getGrades().size());

        // 5. Obtener el promedio
        mockMvc.perform(get("/api/students/" + studentId + "/average"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.average").value(90.0));

        // 6. Actualizar información del estudiante
        Student update = new Student("Juan Pérez Actualizado", "juan.nuevo@example.com");

        mockMvc.perform(put("/api/students/" + studentId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Juan Pérez Actualizado"))
                .andExpect(jsonPath("$.email").value("juan.nuevo@example.com"));

        // 7. Listar todos los estudiantes
        mockMvc.perform(get("/api/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(studentId));

        // 8. Eliminar el estudiante
        mockMvc.perform(delete("/api/students/" + studentId))
                .andExpect(status().isNoContent());

        // 9. Verificar que fue eliminado
        assertFalse(studentRepository.findById(studentId).isPresent());
    }

    @Test
    void testFilterByAverageGreaterThan() throws Exception {
        // Crear estudiantes con diferentes promedios
        Student s1 = new Student("Alto Promedio", "alto@example.com");
        s1 = studentRepository.save(s1);
        s1.addGrade(new Grade(95.0));
        s1.addGrade(new Grade(90.0));
        studentRepository.save(s1);

        Student s2 = new Student("Bajo Promedio", "bajo@example.com");
        s2 = studentRepository.save(s2);
        s2.addGrade(new Grade(60.0));
        s2.addGrade(new Grade(65.0));
        studentRepository.save(s2);

        Student s3 = new Student("Medio Promedio", "medio@example.com");
        s3 = studentRepository.save(s3);
        s3.addGrade(new Grade(75.0));
        s3.addGrade(new Grade(80.0));
        studentRepository.save(s3);

        // Filtrar por promedio > 80
        mockMvc.perform(get("/api/students/filter")
                .param("minAverage", "80.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Alto Promedio"));

        // Filtrar por promedio > 70
        mockMvc.perform(get("/api/students/filter")
                .param("minAverage", "70.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));
    }

    @Test
    void testCreateStudentWithInvalidEmail() throws Exception {
        Student invalidStudent = new Student("Test", "email-invalido");

        mockMvc.perform(post("/api/students")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidStudent)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testAddInvalidGrades() throws Exception {
        Student s = new Student("Test", "test@example.com");
        s = studentRepository.save(s);

        // Intentar agregar notas fuera del rango (0-100)
        Map<String, List<Double>> invalidGrades = Map.of("grades", List.of(150.0, -10.0));

        mockMvc.perform(post("/api/students/" + s.getId() + "/grades")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(invalidGrades)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void testGetNonExistentStudent() throws Exception {
        mockMvc.perform(get("/api/students/999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void testAverageCalculation() throws Exception {
        Student s = new Student("Test Promedio", "promedio@example.com");
        s = studentRepository.save(s);

        // Agregar notas variadas
        Map<String, List<Double>> grades = Map.of("grades", List.of(70.0, 80.0, 90.0, 100.0));

        mockMvc.perform(post("/api/students/" + s.getId() + "/grades")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(grades)))
                .andExpect(status().isOk());

        // Verificar promedio: (70+80+90+100)/4 = 85.0
        mockMvc.perform(get("/api/students/" + s.getId() + "/average"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.average").value(85.0));
    }
}
