
package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.jwt.JsonWebToken;

import java.util.Map;

@Path("/api/clientes/perfil")
@Produces(MediaType.APPLICATION_JSON)
public class PerfilResource {

    @Inject
    JsonWebToken jwt;

    @GET
    @RolesAllowed("CLIENTE")
    public Response obtenerPerfil() {

        String correo = jwt.getName();
        String id = jwt.getSubject();

        return Response.ok(Map.of(
                "mensaje", "Acceso autorizado",
                "id", id,
                "correo", correo,
                "rol", "CLIENTE"
        )).build();
    }
}
