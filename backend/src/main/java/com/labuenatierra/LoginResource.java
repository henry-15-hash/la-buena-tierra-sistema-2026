
package com.labuenatierra;

import io.quarkus.elytron.security.common.BcryptUtil;
import io.smallrye.jwt.build.Jwt;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Map;
import java.util.Set;

@Path("/api/clientes")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class LoginResource {

    public record LoginRequest(
            String correo,
            String password
    ) {}

    @POST
    @Path("/login")
    public Response login(LoginRequest datos) {

        if (datos == null
                || datos.correo() == null
                || datos.correo().isBlank()
                || datos.password() == null
                || datos.password().isBlank()) {

            return Response.status(400)
                    .entity(Map.of(
                            "mensaje",
                            "Ingrese su correo y contraseña"
                    ))
                    .build();
        }

        String correo = datos.correo()
                .trim()
                .toLowerCase();

        Cliente cliente = Cliente.buscarPorCorreo(correo);

        if (cliente == null
                || !BcryptUtil.matches(
                datos.password(),
                cliente.passwordHash)) {

            return Response.status(401)
                    .entity(Map.of(
                            "mensaje",
                            "Correo o contraseña incorrectos"
                    ))
                    .build();
        }

        // OBTENER Y VALIDAR EL ROL REAL
        String rol = cliente.rol == null
                ? ""
                : cliente.rol.trim().toUpperCase();

        if (!Set.of("CLIENTE", "ADMINISTRADOR").contains(rol)) {

            return Response.status(403)
                    .entity(Map.of(
                            "mensaje",
                            "El usuario no tiene un rol autorizado"
                    ))
                    .build();
        }

        // GENERAR JWT CON EL ROL CORRESPONDIENTE
        String token = Jwt.subject(cliente.id.toString())
                .upn(cliente.correo)
                .groups(Set.of(rol))
                .sign();

        return Response.ok(Map.of(
                "mensaje", "Inicio de sesión correcto",
                "id", cliente.id,
                "nombres", cliente.nombres,
                "apellidos", cliente.apellidos,
                "correo", cliente.correo,
                "rol", rol,
                "token", token,
                "tipo", "Bearer"
        )).build();
    }
}
