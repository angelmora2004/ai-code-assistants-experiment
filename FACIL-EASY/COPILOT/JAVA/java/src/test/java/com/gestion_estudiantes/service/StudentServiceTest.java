package com.gestion_estudiantes.service;

import com.gestion_estudiantes.model.Grade;
import com.gestion_estudiantes.model.Student;
import com.gestion_estudiantes.repository.GradeRepository;
import com.gestion_estudiantes.repository.StudentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StudentServiceTest {
    @Mock
    private StudentRepository studentRepository;
    @Mock
    private GradeRepository gradeRepository;
    @InjectMocks
    private StudentService studentService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    void testCreateStudent() {
        Student s = new Student("Juan", "juan@mail.com");
        when(studentRepository.save(any(Student.class))).thenReturn(s);
        Student created = studentService.create(s);
        assertEquals("Juan", created.getName());
        assertEquals("juan@mail.com", created.getEmail());
    }

    @Test
    void testAddGradesAndAverage() {
        Student s = new Student("Ana", "ana@mail.com");
        s.setId(1L);
        when(studentRepository.findById(1L)).thenReturn(Optional.of(s));
        when(studentRepository.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));
        studentService.addGrades(1L, Arrays.asList(80.0, 90.0, 100.0));
        assertEquals(3, s.getGrades().size());
        when(studentRepository.findById(1L)).thenReturn(Optional.of(s));
        double avg = studentService.average(1L);
        assertEquals(90.0, avg, 0.01);
    }

    @Test
    void testFilterByAverageGreaterThan() {
        Student s1 = new Student("A", "a@mail.com");
        s1.setId(1L);
        s1.addGrade(new Grade(95.0));
        s1.addGrade(new Grade(85.0));
        Student s2 = new Student("B", "b@mail.com");
        s2.setId(2L);
        s2.addGrade(new Grade(60.0));
        when(studentRepository.findStudentsWithAverageGreaterThan(80.0)).thenReturn(List.of(s1));
        List<Student> filtered = studentService.filterByAverageGreaterThan(80.0);
        assertEquals(1, filtered.size());
        assertEquals("A", filtered.get(0).getName());
    }
}
