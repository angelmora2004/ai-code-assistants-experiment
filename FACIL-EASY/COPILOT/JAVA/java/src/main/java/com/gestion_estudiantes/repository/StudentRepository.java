package com.gestion_estudiantes.repository;

import com.gestion_estudiantes.model.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByEmail(String email);

    @Query("select s from Student s join s.grades g group by s.id, s.name, s.email having avg(g.value) > :minAverage")
    List<Student> findStudentsWithAverageGreaterThan(@Param("minAverage") double minAverage);
}
