package com.qodo.gestionnotas.repository;

import com.qodo.gestionnotas.model.Estudiante;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface EstudianteRepository extends JpaRepository<Estudiante, Long> {
    boolean existsByEmail(String email);

    @Query("select e from Estudiante e left join e.notas n group by e having coalesce(avg(n.valor),0) > :min")
    List<Estudiante> findWithAverageGreaterThan(@Param("min") double min);
}
