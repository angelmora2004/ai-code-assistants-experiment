package com.qodo.gestionnotas.model;

import com.fasterxml.jackson.annotation.JsonManagedReference;
import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "estudiantes", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
public class Estudiante {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    private String nombre;

    @NotBlank
    @Email
    private String email;

    @OneToMany(mappedBy = "estudiante", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonManagedReference
    private List<Nota> notas = new ArrayList<>();

    public Estudiante() {}

    public Estudiante(String nombre, String email) {
        this.nombre = nombre;
        this.email = email;
    }

    public Long getId() { return id; }

    public String getNombre() { return nombre; }

    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getEmail() { return email; }

    public void setEmail(String email) { this.email = email; }

    public List<Nota> getNotas() { return notas; }

    public void setNotas(List<Nota> notas) {
        this.notas.clear();
        if (notas != null) {
            notas.forEach(this::addNota);
        }
    }

    public void addNota(Nota nota) {
        nota.setEstudiante(this);
        this.notas.add(nota);
    }

    public void removeNota(Nota nota) {
        nota.setEstudiante(null);
        this.notas.remove(nota);
    }
}
