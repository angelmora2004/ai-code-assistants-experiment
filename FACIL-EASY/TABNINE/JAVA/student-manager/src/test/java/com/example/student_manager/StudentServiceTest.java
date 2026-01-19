
package com.example.student_manager;

import com.example.student_manager.model.Grade;
import com.example.student_manager.model.Student;
import com.example.student_manager.repository.GradeRepository;
import com.example.student_manager.repository.StudentRepository;
import com.example.student_manager.service.StudentService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;


import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private GradeRepository gradeRepository;

    @InjectMocks
    private StudentService studentService;

    private Student student1;
    private Student student2;

    @BeforeEach
    void setUp() {
        // Estudiante 1 con promedio 8.0
        student1 = new Student();
        student1.setId(1L);
        student1.setName("Juan Perez");
        student1.setEmail("juan.perez@example.com");
        Grade grade1 = new Grade();
        grade1.setScore(7.0);
        Grade grade2 = new Grade();
        grade2.setScore(9.0);
        student1.setGrades(Arrays.asList(grade1, grade2));

        // Estudiante 2 con promedio 5.0
        student2 = new Student();
        student2.setId(2L);
        student2.setName("Ana Gomez");
        student2.setEmail("ana.gomez@example.com");
        Grade grade3 = new Grade();
        grade3.setScore(5.0);
        student2.setGrades(List.of(grade3));
    }

    @Test
    void createStudent_ShouldSaveAndReturnStudent() {
        when(studentRepository.save(any(Student.class))).thenReturn(student1);

        Student created = studentService.createStudent(student1);

        assertNotNull(created);
        assertEquals("Juan Perez", created.getName());
        verify(studentRepository, times(1)).save(student1);
    }

    @Test
    void addGradeToStudent_ShouldAddGradeSuccessfully() {
        when(studentRepository.findById(1L)).thenReturn(Optional.of(student1));
        
        Grade newGrade = new Grade();
        newGrade.setScore(10.0);
        
        when(gradeRepository.save(any(Grade.class))).thenAnswer(invocation -> {
            Grade gradeToSave = invocation.getArgument(0);
            gradeToSave.setId(3L); // Simula que la BD asigna un ID
            return gradeToSave;
        });

        Grade addedGrade = studentService.addGradeToStudent(1L, newGrade);

        assertNotNull(addedGrade);
        assertEquals(10.0, addedGrade.getScore());
        assertEquals(student1, addedGrade.getStudent());
        verify(studentRepository, times(1)).findById(1L);
        verify(gradeRepository, times(1)).save(newGrade);
    }

    @Test
    void findStudentsWithAverageGreaterThan_ShouldReturnFilteredStudents() {
        when(studentRepository.findAll()).thenReturn(Arrays.asList(student1, student2));

        List<Student> filteredList = studentService.findStudentsWithAverageGreaterThan(7.5);

        assertEquals(1, filteredList.size());
        assertEquals("Juan Perez", filteredList.get(0).getName());
        verify(studentRepository, times(1)).findAll();
    }
    
    @Test
    void deleteStudent_ShouldCallDeleteById() {
        Long studentId = 1L;
        // doNothing() es útil para métodos void
        doNothing().when(studentRepository).deleteById(studentId);

        studentService.deleteStudent(studentId);

        // Verifica que el método deleteById fue llamado exactamente una vez con el ID correcto
        verify(studentRepository, times(1)).deleteById(studentId);
    }
}
