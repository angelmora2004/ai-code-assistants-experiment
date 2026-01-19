package com.qodo.gestionnotas.web;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.qodo.gestionnotas.model.Estudiante;
import com.qodo.gestionnotas.service.EstudianteService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = EstudianteController.class)
class EstudianteControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private EstudianteService service;

    @Test
    void crear_retorna201() throws Exception {
        Estudiante in = new Estudiante("Ana", "ana@correo.com");
        Estudiante out = new Estudiante("Ana", "ana@correo.com");
        // Simulamos id asignado
        var idField = Estudiante.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(out, 1L);

        when(service.crearEstudiante(org.mockito.ArgumentMatchers.any(Estudiante.class))).thenReturn(out);

        mockMvc.perform(post("/api/estudiantes")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(in)))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/estudiantes/1")))
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.nombre", is("Ana")));
    }

    @Test
    void listar_ok() throws Exception {
        Estudiante e = new Estudiante("Juan", "j@c.com");
        var idField = Estudiante.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(e, 2L);

        when(service.listar()).thenReturn(List.of(e));

        mockMvc.perform(get("/api/estudiantes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id", is(2)))
                .andExpect(jsonPath("$[0].nombre", is("Juan")));
    }

    @Test
    void agregarNotas_ok() throws Exception {
        Estudiante e = new Estudiante("Luis", "l@c.com");
        var idField = Estudiante.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(e, 3L);
        when(service.agregarNotas(eq(3L), anyList())).thenReturn(e);

        mockMvc.perform(post("/api/estudiantes/3/notas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(List.of(10.0, 20.0))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(3)))
                .andExpect(jsonPath("$.nombre", is("Luis")));
    }

    @Test
    void promedio_ok() throws Exception {
        when(service.promedio(5L)).thenReturn(14.5);
        mockMvc.perform(get("/api/estudiantes/5/promedio"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estudianteId", is(5)))
                .andExpect(jsonPath("$.promedio", is(14.5)));
    }

    @Test
    void filtrar_ok() throws Exception {
        Estudiante e = new Estudiante("Ana", "a@c.com");
        var idField = Estudiante.class.getDeclaredField("id");
        idField.setAccessible(true);
        idField.set(e, 6L);
        when(service.filtrarPorPromedioMayorA(12.0)).thenReturn(List.of(e));

        mockMvc.perform(get("/api/estudiantes/filtrar").param("min", "12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id", is(6)))
                .andExpect(jsonPath("$[0].nombre", is("Ana")));
    }

    @Test
    void eliminar_noContent() throws Exception {
        mockMvc.perform(delete("/api/estudiantes/7"))
                .andExpect(status().isNoContent());
        verify(service).eliminar(7L);
    }
}
