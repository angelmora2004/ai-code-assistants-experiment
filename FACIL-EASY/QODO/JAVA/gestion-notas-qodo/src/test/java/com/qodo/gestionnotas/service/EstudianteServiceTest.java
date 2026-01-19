package com.qodo.gestionnotas.service;

import com.qodo.gestionnotas.model.Estudiante;
import com.qodo.gestionnotas.repository.EstudianteRepository;
import com.qodo.gestionnotas.repository.NotaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Arrays;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class EstudianteServiceTest {

    @Mock
    private EstudianteRepository estudianteRepository;
    @Mock
    private NotaRepository notaRepository;

    private EstudianteService service;

    @BeforeEach
    void setup(){
        MockitoAnnotations.openMocks(this);
        service = new EstudianteService(estudianteRepository, notaRepository);
    }

    @Test
    void crearEstudiante_ok(){
        Estudiante e = new Estudiante("Ana", "ana@correo.com");
        when(estudianteRepository.existsByEmail(e.getEmail())).thenReturn(false);
        when(estudianteRepository.save(e)).thenReturn(e);

        Estudiante res = service.crearEstudiante(e);

        assertEquals("Ana", res.getNombre());
        verify(estudianteRepository).save(e);
    }

    @Test
    void crearEstudiante_emailDuplicado_lanzaExcepcion(){
        Estudiante e = new Estudiante("Ana", "ana@correo.com");
        when(estudianteRepository.existsByEmail(e.getEmail())).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> service.crearEstudiante(e));
        verify(estudianteRepository, never()).save(any());
    }

    @Test
    void agregarNotas_y_promedio(){
        Estudiante e = new Estudiante("Juan", "j@c.com");
        e = spy(e);
        when(estudianteRepository.findById(1L)).thenReturn(Optional.of(e));
        when(estudianteRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.agregarNotas(1L, Arrays.asList(10.0, 15.0, 20.0));
        double prom = service.promedio(1L);

        assertEquals(15.0, prom, 0.0001);
        verify(estudianteRepository, times(2)).findById(1L);
    }

    @Test
    void promedio_estudianteNoExiste(){
        when(estudianteRepository.findById(99L)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> service.promedio(99L));
    }

    @Test
    void filtrarPorPromedioMayorA_delegaRepositorio(){
        when(estudianteRepository.findWithAverageGreaterThan(14.0)).thenReturn(List.of());
        List<Estudiante> out = service.filtrarPorPromedioMayorA(14.0);
        assertNotNull(out);
        verify(estudianteRepository).findWithAverageGreaterThan(14.0);
    }
}
