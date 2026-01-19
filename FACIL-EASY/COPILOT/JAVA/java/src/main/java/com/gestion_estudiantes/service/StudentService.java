package com.gestion_estudiantes.service;

import com.gestion_estudiantes.model.Grade;
import com.gestion_estudiantes.model.Student;
import com.gestion_estudiantes.repository.GradeRepository;
import com.gestion_estudiantes.repository.StudentRepository;
import jakarta.persistence.EntityNotFoundException;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class StudentService {
    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository, GradeRepository gradeRepository) {
        this.studentRepository = studentRepository;
    }

    public List<Student> findAll() {
        return studentRepository.findAll();
    }

    public Optional<Student> findById(Long id) {
        return studentRepository.findById(id);
    }

    public Student create(Student s) {
        return studentRepository.save(s);
    }

    public Student update(Long id, Student update) {
        Student s = studentRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Estudiante no encontrado"));
        s.setName(update.getName());
        s.setEmail(update.getEmail());
        return studentRepository.save(s);
    }

    public void delete(Long id) {
        studentRepository.deleteById(id);
    }

    @Transactional
    public Student addGrades(Long studentId, List<Double> grades) {
        Student s = studentRepository.findById(studentId)
                .orElseThrow(() -> new EntityNotFoundException("Estudiante no encontrado"));
        for (Double v : grades) {
            if (v == null)
                continue;
            Grade g = new Grade(v);
            g.setStudent(s);
            s.getGrades().add(g);
        }
        return studentRepository.save(s);
    }

    public double average(Long studentId) {
        Student s = studentRepository.findById(studentId)
                .orElseThrow(() -> new EntityNotFoundException("Estudiante no encontrado"));
        return s.getGrades().stream().mapToDouble(Grade::getValue).average().orElse(0.0);
    }

    public List<Student> filterByAverageGreaterThan(double minAverage) {
        // Efficient enough with modest datasets; could be optimized with a view or
        // query if needed
        return studentRepository.findStudentsWithAverageGreaterThan(minAverage);
    }
}
