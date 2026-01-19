
package com.example.student_manager.service;

import com.example.student_manager.model.Grade;
import com.example.student_manager.model.Student;
import com.example.student_manager.repository.GradeRepository;
import com.example.student_manager.repository.StudentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class StudentService {

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private GradeRepository gradeRepository;

    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    public Student createStudent(Student student) {
        return studentRepository.save(student);
    }

    public Grade addGradeToStudent(Long studentId, Grade grade) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found with id: " + studentId));
        grade.setStudent(student);
        return gradeRepository.save(grade);
    }

    public List<Student> findStudentsWithAverageGreaterThan(double threshold) {
        return studentRepository.findAll().stream()
                .filter(student -> student.getAverageGrade() > threshold)
                .collect(Collectors.toList());
    }
    
    public void deleteStudent(Long studentId) {
        studentRepository.deleteById(studentId);
    }
}
