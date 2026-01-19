
package com.example.student_manager.controller;

import com.example.student_manager.model.Grade;
import com.example.student_manager.model.Student;
import com.example.student_manager.service.StudentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "*") // Permite peticiones desde cualquier origen (para desarrollo)
public class StudentController {

    @Autowired
    private StudentService studentService;

    @GetMapping
    public List<Student> getAllStudents() {
        return studentService.getAllStudents();
    }

    @PostMapping
    public Student createStudent(@RequestBody Student student) {
        return studentService.createStudent(student);
    }

    @PostMapping("/{studentId}/grades")
    public Grade addGrade(@PathVariable Long studentId, @RequestBody Map<String, Double> payload) {
        Double score = payload.get("score");
        if (score == null) {
            throw new IllegalArgumentException("Score cannot be null");
        }
        Grade grade = new Grade();
        grade.setScore(score);
        return studentService.addGradeToStudent(studentId, grade);
    }

    @GetMapping("/filter")
    public List<Student> filterStudentsByAverage(@RequestParam double average) {
        return studentService.findStudentsWithAverageGreaterThan(average);
    }
    
    @DeleteMapping("/{studentId}")
    public ResponseEntity<Void> deleteStudent(@PathVariable Long studentId) {
        studentService.deleteStudent(studentId);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }
}
