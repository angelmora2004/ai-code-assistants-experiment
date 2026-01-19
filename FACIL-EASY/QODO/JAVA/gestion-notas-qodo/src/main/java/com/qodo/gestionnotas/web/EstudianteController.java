package com.qodo.gestionnotas.web;

import com.qodo.gestionnotas.model.Estudiante;
import com.qodo.gestionnotas.service.EstudianteService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/estudiantes")
public class EstudianteController {

    private final EstudianteService service;

    public EstudianteController(EstudianteService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<Estudiante> crear(@Valid @RequestBody Estudiante e) {
        Estudiante creado = service.crearEstudiante(e);
        return ResponseEntity.created(URI.create("/api/estudiantes/" + creado.getId())).body(creado);
    }

    @GetMapping
    public List<Estudiante> listar() {
        return service.listar();
    }

    @PutMapping("/{id}")
    public Estudiante actualizar(@PathVariable("id") Long id, @Valid @RequestBody Estudiante e) {
        return service.actualizar(id, e);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable("id") Long id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/notas")
    public Estudiante agregarNotas(@PathVariable("id") Long id, @RequestBody List<Double> valores) {
        return service.agregarNotas(id, valores);
    }

    @GetMapping("/{id}/promedio")
    public Map<String, Object> promedio(@PathVariable("id") Long id) {
        double p = service.promedio(id);
        return Map.of("estudianteId", id, "promedio", p);
    }

    @GetMapping("/filtrar")
    public List<Estudiante> filtrar(@RequestParam(name = "min") double min) {
        return service.filtrarPorPromedioMayorA(min);
    }
}
