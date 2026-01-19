package com.example.student_manager;

import org.junit.jupiter.api.Test;

import com.example.student_manager.model.Grade;
import com.example.student_manager.model.Student;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayList;
import java.util.List;

public class StudentTest {
    @Test
    void getAverageGrade_ShouldReturnZero_WhenGradesAreNull() {
        Student student = new Student();
        student.setGrades(null);
        assertEquals(0.0, student.getAverageGrade(), "El promedio debe ser 0.0 si la lista de notas es nula.");
    }

    @Test
    void getAverageGrade_ShouldReturnZero_WhenGradesAreEmpty() {
        Student student = new Student();
        student.setGrades(new ArrayList<>());
        assertEquals(0.0, student.getAverageGrade(), "El promedio debe ser 0.0 si la lista de notas está vacía.");
    }

    @Test
    void getAverageGrade_ShouldCalculateAverageCorrectly() {
        Student student = new Student();
        List<Grade> grades = new ArrayList<>();

        Grade grade1 = new Grade();
        grade1.setScore(10.0);
        grades.add(grade1);

        Grade grade2 = new Grade();
        grade2.setScore(5.0);
        grades.add(grade2);

        Grade grade3 = new Grade();
        grade3.setScore(9.0);
        grades.add(grade3);

        student.setGrades(grades);

        // (10.0 + 5.0 + 9.0) / 3 = 8.0
        assertEquals(8.0, student.getAverageGrade(), "El promedio debe ser calculado correctamente.");
    }
}
