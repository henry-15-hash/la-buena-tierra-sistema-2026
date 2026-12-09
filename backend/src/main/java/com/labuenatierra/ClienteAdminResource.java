
package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.List;
import java.util.Map;

@Path("/api/admin/clientes")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMINISTRADOR")
public class ClienteAdminResource {

    // ==========================================
    // RESPUESTA SEGURA DE DATOS DEL CLIENTE
    // ==========================================
    public record ClienteResponse(
            Long id,
            String nombres,
            String apellidos,
            String correo,
            String telefono,
            String rol
    ) {}

    // ==========================================
    // LISTAR TODOS LOS CLIENTES
    // ==========================================
    @GET
    @Transactional
    public Response listarClientes() {

        List<Cliente> clientes = Cliente.listAll();

        List<ClienteResponse> respuesta = clientes.stream()
                .map(this::convertirCliente)
                .toList();

        return Response.ok(respuesta).build();
    }

    // ==========================================
    // CONSULTAR CLIENTE POR ID
    // ==========================================
    @GET
    @Path("/{id}")
    @Transactional
    public Response buscarCliente(
            @PathParam("id") Long id) {

        Cliente cliente = Cliente.findById(id);

        if (cliente == null) {
            return Response.status(404)
                    .entity(Map.of(
                            "mensaje", "Cliente no encontrado"
                    ))
                    .build();
        }

        return Response.ok(
                convertirCliente(cliente)
        ).build();
    }

    // ==========================================
    // CONVERTIR CLIENTE SIN EXPONER CONTRASEÑA
    // ==========================================
    private ClienteResponse convertirCliente(
            Cliente cliente) {

        return new ClienteResponse(
                cliente.id,
                cliente.nombres,
                cliente.apellidos,
                cliente.correo,
                cliente.telefono,
                cliente.rol
        );
    }
}
