package com.gestion_estudiantes.repository;

import com.gestion_estudiantes.model.Grade;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GradeRepository extends JpaRepository<Grade, Long> {
}
