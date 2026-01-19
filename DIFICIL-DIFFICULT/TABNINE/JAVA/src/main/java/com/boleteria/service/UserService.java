
package com.boleteria.service;

import com.boleteria.dto.RegisterRequest;
import com.boleteria.entity.User;
import org.springframework.security.core.userdetails.UserDetailsService;

public interface UserService {
    /**
     * Registra un nuevo usuario en el sistema.
     * @param registerRequest DTO con la información de registro.
     * @return La entidad User creada y guardada.
     */
    User registerNewUser(RegisterRequest registerRequest);

    /**
     * Proporciona una implementación para que Spring Security pueda cargar los detalles del usuario.
     * @return Una implementación de UserDetailsService.
     */
    UserDetailsService userDetailsService();
}
