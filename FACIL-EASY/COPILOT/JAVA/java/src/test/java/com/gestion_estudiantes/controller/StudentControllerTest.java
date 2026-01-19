package com.gestion_estudiantes.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gestion_estudiantes.model.Student;
import com.gestion_estudiantes.service.StudentService;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(StudentController.class)
class StudentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private StudentService studentService;

    @Test
    void testGetAllStudents() throws Exception {
        Student s1 = new Student("Juan", "juan@mail.com");
        s1.setId(1L);
        Student s2 = new Student("Ana", "ana@mail.com");
        s2.setId(2L);

        when(studentService.findAll()).thenReturn(Arrays.asList(s1, s2));

        mockMvc.perform(get("/api/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Juan"))
                .andExpect(jsonPath("$[1].name").value("Ana"));
    }

    @Test
    void testGetStudentById() throws Exception {
        Student s = new Student("Pedro", "pedro@mail.com");
        s.setId(1L);

        when(studentService.findById(1L)).thenReturn(Optional.of(s));

        mockMvc.perform(get("/api/students/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Pedro"))
                .andExpect(jsonPath("$.email").value("pedro@mail.com"));
    }

    @Test
    void testGetStudentById_NotFound() throws Exception {
        when(studentService.findById(999L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/students/999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void testCreateStudent() throws Exception {
        Student s = new Student("Maria", "maria@mail.com");
        Student created = new Student("Maria", "maria@mail.com");
        created.setId(1L);

        when(studentService.create(any(Student.class))).thenReturn(created);

        mockMvc.perform(post("/api/students")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(s)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Maria"));
    }

    @Test
    void testUpdateStudent() throws Exception {
        Student update = new Student("Juan Actualizado", "juan.new@mail.com");
        Student updated = new Student("Juan Actualizado", "juan.new@mail.com");
        updated.setId(1L);

        when(studentService.update(eq(1L), any(Student.class))).thenReturn(updated);

        mockMvc.perform(put("/api/students/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Juan Actualizado"))
                .andExpect(jsonPath("$.email").value("juan.new@mail.com"));
    }

    @Test
    void testDeleteStudent() throws Exception {
        doNothing().when(studentService).delete(1L);

        mockMvc.perform(delete("/api/students/1"))
                .andExpect(status().isNoContent());

        verify(studentService, times(1)).delete(1L);
    }

    @Test
    void testAddGrades() throws Exception {
        Student s = new Student("Carlos", "carlos@mail.com");
        s.setId(1L);

        when(studentService.addGrades(eq(1L), anyList())).thenReturn(s);

        Map<String, List<Double>> payload = Map.of("grades", List.of(85.0, 90.0, 95.0));

        mockMvc.perform(post("/api/students/1/grades")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void testGetAverage() throws Exception {
        when(studentService.average(1L)).thenReturn(88.5);

        mockMvc.perform(get("/api/students/1/average"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.average").value(88.5));
    }

    @Test
    void testFilterByAverageGreaterThan() throws Exception {
        Student s1 = new Student("High", "high@mail.com");
        s1.setId(1L);

        when(studentService.filterByAverageGreaterThan(80.0)).thenReturn(List.of(s1));

        mockMvc.perform(get("/api/students/filter")
                .param("minAverage", "80.0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("High"));
    }

    @Test
    void testUpdateStudent_NotFound() throws Exception {
        Student update = new Student("No existe", "noexiste@mail.com");

        when(studentService.update(eq(999L), any(Student.class)))
                .thenThrow(new EntityNotFoundException("Estudiante no encontrado"));

        mockMvc.perform(put("/api/students/999")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(update)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Estudiante no encontrado"));
    }
}
