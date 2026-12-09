
package com.labuenatierra;

import io.quarkus.elytron.security.common.BcryptUtil;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Map;
import java.util.regex.Pattern;

@Path("/api/clientes")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class ClienteResource {

    private static final Pattern EMAIL = Pattern.compile(
            "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"
    );

    public record RegistroCliente(
            String nombres,
            String apellidos,
            String correo,
            String telefono,
            String password
    ) {}

    @POST
    @Path("/registro")
    @Transactional
    public Response registrar(RegistroCliente datos) {

        if (datos == null
                || vacio(datos.nombres())
                || vacio(datos.apellidos())
                || vacio(datos.correo())
                || vacio(datos.password())) {
            return Response.status(400)
                    .entity(Map.of("mensaje", "Completa los campos obligatorios"))
                    .build();
        }

        String correo = datos.correo().trim().toLowerCase();

        if (!EMAIL.matcher(correo).matches()) {
            return Response.status(400)
                    .entity(Map.of("mensaje", "Correo electrónico inválido"))
                    .build();
        }

        if (datos.password().length() < 8) {
            return Response.status(400)
                    .entity(Map.of("mensaje", "La contraseña debe tener al menos 8 caracteres"))
                    .build();
        }

        if (Cliente.buscarPorCorreo(correo) != null) {
            return Response.status(409)
                    .entity(Map.of("mensaje", "El correo ya está registrado"))
                    .build();
        }

        Cliente cliente = new Cliente();
        cliente.nombres = datos.nombres().trim();
        cliente.apellidos = datos.apellidos().trim();
        cliente.correo = correo;
        cliente.telefono = vacio(datos.telefono())
                ? null : datos.telefono().trim();

        cliente.passwordHash = BcryptUtil.bcryptHash(datos.password());

        cliente.persistAndFlush();

        return Response.status(201)
                .entity(Map.of(
                        "mensaje", "Cliente registrado correctamente",
                        "id", cliente.id
                ))
                .build();
    }

    private static boolean vacio(String valor) {
        return valor == null || valor.isBlank();
    }
}
