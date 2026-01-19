package com.gestion_estudiantes.controller;

import com.gestion_estudiantes.model.Student;
import com.gestion_estudiantes.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/students")
@CrossOrigin
public class StudentController {
    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping
    public List<Student> all() {
        return studentService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Student> get(@PathVariable Long id) {
        return studentService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Student> create(@Valid @RequestBody Student student) {
        Student created = studentService.create(student);
        return ResponseEntity.created(URI.create("/api/students/" + created.getId())).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Student> update(@PathVariable Long id, @Valid @RequestBody Student student) {
        return ResponseEntity.ok(studentService.update(id, student));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        studentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/grades")
    public ResponseEntity<Student> addGrades(@PathVariable Long id, @RequestBody Map<String, List<Double>> payload) {
        List<Double> grades = payload.getOrDefault("grades", List.of());
        return ResponseEntity.ok(studentService.addGrades(id, grades));
    }

    @GetMapping("/{id}/average")
    public Map<String, Double> average(@PathVariable Long id) {
        return Map.of("average", studentService.average(id));
    }

    @GetMapping("/filter")
    public List<Student> filterByAverageGreaterThan(@RequestParam("minAverage") double minAverage) {
        return studentService.filterByAverageGreaterThan(minAverage);
    }
}
