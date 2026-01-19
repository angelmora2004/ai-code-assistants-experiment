package com.qodo.gestionnotas.service;

import com.qodo.gestionnotas.model.Estudiante;
import com.qodo.gestionnotas.model.Nota;
import com.qodo.gestionnotas.repository.EstudianteRepository;
import com.qodo.gestionnotas.repository.NotaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class EstudianteService {

    private final EstudianteRepository estudianteRepository;
    private final NotaRepository notaRepository;

    public EstudianteService(EstudianteRepository estudianteRepository, NotaRepository notaRepository) {
        this.estudianteRepository = estudianteRepository;
        this.notaRepository = notaRepository;
    }

    @Transactional
    public Estudiante crearEstudiante(Estudiante e) {
        if (estudianteRepository.existsByEmail(e.getEmail())) {
            throw new IllegalArgumentException("Email ya registrado");
        }
        return estudianteRepository.save(e);
    }

    @Transactional(readOnly = true)
    public List<Estudiante> listar() {
        return estudianteRepository.findAll();
    }

    @Transactional
    public Estudiante actualizar(Long id, Estudiante data) {
        Estudiante e = estudianteRepository.findById(id).orElseThrow(() -> new NoSuchElementException("No encontrado"));
        e.setNombre(data.getNombre());
        e.setEmail(data.getEmail());
        return estudianteRepository.save(e);
    }

    @Transactional
    public void eliminar(Long id) {
        estudianteRepository.deleteById(id);
    }

    @Transactional
    public Estudiante agregarNotas(Long estudianteId, List<Double> valores) {
        Estudiante e = estudianteRepository.findById(estudianteId).orElseThrow(() -> new NoSuchElementException("No encontrado"));
        for (Double v : valores) {
            if (v == null) continue;
            Nota n = new Nota(v);
            n.setEstudiante(e);
            e.getNotas().add(n);
        }
        return estudianteRepository.save(e);
    }

    @Transactional(readOnly = true)
    public double promedio(Long estudianteId) {
        Estudiante e = estudianteRepository.findById(estudianteId).orElseThrow(() -> new NoSuchElementException("No encontrado"));
        return e.getNotas().stream().map(Nota::getValor).mapToDouble(Double::doubleValue).average().orElse(0.0);
    }

    @Transactional(readOnly = true)
    public List<Estudiante> filtrarPorPromedioMayorA(double min) {
        return estudianteRepository.findWithAverageGreaterThan(min);
    }
}
