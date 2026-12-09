
package com.labuenatierra;

import jakarta.annotation.security.PermitAll;
import jakarta.annotation.security.RolesAllowed;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Path("/api/productos")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class ProductoResource {

    public record ProductoRequest(
            String nombre,
            String categoria,
            String presentacion,
            String descripcion,
            BigDecimal precio,
            Integer stock,
            String unidadMedida
    ) {}

    // ==========================================
    // LISTAR PRODUCTOS ACTIVOS
    // ACCESO PUBLICO
    // ==========================================
    @GET
    @PermitAll
    public List<Producto> listar() {

        return Producto.list(
                "activo = ?1",
                true
        );
    }

    // ==========================================
    // CONSULTAR PRODUCTO POR ID
    // ACCESO PUBLICO
    // ==========================================
    @GET
    @Path("/{id}")
    @PermitAll
    public Response buscar(@PathParam("id") Long id) {

        Producto producto = Producto.findById(id);

        if (producto == null ||
                !Boolean.TRUE.equals(producto.activo)) {

            return error(404, "Producto no encontrado");
        }

        return Response.ok(producto).build();
    }

    // ==========================================
    // REGISTRAR PRODUCTO
    // SOLO ADMINISTRADOR
    // ==========================================
    @POST
    @RolesAllowed("ADMINISTRADOR")
    @Transactional
    public Response registrar(ProductoRequest datos) {

        if (!datosValidos(datos)) {
            return error(400, "Datos del producto invalidos");
        }

        if (datos.stock() != null && datos.stock() != 0) {
            return error(
                    400,
                    "El stock inicial debe ser 0. Registre una ENTRADA de inventario"
            );
        }

        String nombre = datos.nombre().trim();
        String categoria = datos.categoria().trim();
        String presentacion = datos.presentacion().trim();

        Producto existente = Producto.find(
                "nombre = ?1 and categoria = ?2 and presentacion = ?3",
                nombre,
                categoria,
                presentacion
        ).firstResult();

        if (existente != null) {
            return error(409, "El producto ya esta registrado");
        }

        Producto producto = new Producto();

        producto.nombre = nombre;
        producto.categoria = categoria;
        producto.presentacion = presentacion;
        producto.descripcion = limpiar(datos.descripcion());
        producto.precio = datos.precio();
        producto.stock = 0;
        producto.unidadMedida = limpiar(datos.unidadMedida());
        producto.activo = true;

        producto.persistAndFlush();

        return Response.status(Response.Status.CREATED)
                .entity(Map.of(
                        "mensaje", "Producto registrado correctamente",
                        "id", producto.id,
                        "stock", producto.stock
                ))
                .build();
    }

    // ==========================================
    // ACTUALIZAR PRODUCTO
    // SOLO ADMINISTRADOR
    // ==========================================
    @PUT
    @Path("/{id}")
    @RolesAllowed("ADMINISTRADOR")
    @Transactional
    public Response actualizar(
            @PathParam("id") Long id,
            ProductoRequest datos) {

        Producto producto = Producto.findById(id);

        if (producto == null) {
            return error(404, "Producto no encontrado");
        }

        if (!Boolean.TRUE.equals(producto.activo)) {
            return error(
                    409,
                    "No se puede modificar un producto desactivado"
            );
        }

        if (!datosValidos(datos)) {
            return error(400, "Datos del producto invalidos");
        }

        if (datos.stock() != null
                && !datos.stock().equals(producto.stock)) {

            return error(
                    409,
                    "El stock solo puede modificarse mediante movimientos de inventario"
            );
        }

        String nombre = datos.nombre().trim();
        String categoria = datos.categoria().trim();
        String presentacion = datos.presentacion().trim();

        Producto duplicado = Producto.find(
                "nombre = ?1 and categoria = ?2 and presentacion = ?3 and id <> ?4",
                nombre,
                categoria,
                presentacion,
                id
        ).firstResult();

        if (duplicado != null) {
            return error(
                    409,
                    "Ya existe otro producto con esos datos"
            );
        }

        producto.nombre = nombre;
        producto.categoria = categoria;
        producto.presentacion = presentacion;
        producto.descripcion = limpiar(datos.descripcion());
        producto.precio = datos.precio();
        producto.unidadMedida = limpiar(datos.unidadMedida());

        // El stock solo se modifica desde inventario.

        return Response.ok(Map.of(
                "mensaje", "Producto actualizado correctamente",
                "id", producto.id,
                "stockActual", producto.stock
        )).build();
    }

    // ==========================================
    // DESACTIVAR PRODUCTO
    // SOLO ADMINISTRADOR
    // ==========================================
    @DELETE
    @Path("/{id}")
    @RolesAllowed("ADMINISTRADOR")
    @Transactional
    public Response desactivar(@PathParam("id") Long id) {

        Producto producto = Producto.findById(id);

        if (producto == null) {
            return error(404, "Producto no encontrado");
        }

        if (!Boolean.TRUE.equals(producto.activo)) {
            return error(409, "El producto ya esta desactivado");
        }

        producto.activo = false;

        return Response.ok(Map.of(
                "mensaje", "Producto desactivado correctamente",
                "id", producto.id
        )).build();
    }

    // ==========================================
    // VALIDACIONES GENERALES
    // ==========================================
    private boolean datosValidos(ProductoRequest datos) {

        return datos != null
                && datos.nombre() != null
                && !datos.nombre().isBlank()
                && datos.nombre().trim().length() <= 150
                && datos.categoria() != null
                && !datos.categoria().isBlank()
                && datos.categoria().trim().length() <= 50
                && datos.presentacion() != null
                && !datos.presentacion().isBlank()
                && datos.presentacion().trim().length() <= 50
                && (datos.descripcion() == null
                || datos.descripcion().trim().length() <= 500)
                && (datos.unidadMedida() == null
                || datos.unidadMedida().trim().length() <= 50)
                && datos.precio() != null
                && datos.precio().compareTo(BigDecimal.ZERO) >= 0
                && datos.precio().scale() <= 2
                && datos.precio().compareTo(
                new BigDecimal("9999999999.99")) <= 0
                && (datos.stock() == null || datos.stock() >= 0);
    }

    // ==========================================
    // LIMPIAR CAMPOS OPCIONALES
    // ==========================================
    private String limpiar(String valor) {

        if (valor == null || valor.isBlank()) {
            return null;
        }

        return valor.trim();
    }

    // ==========================================
    // RESPUESTA DE ERROR
    // ==========================================
    private Response error(int codigo, String mensaje) {

        return Response.status(codigo)
                .entity(Map.of("mensaje", mensaje))
                .build();
    }
}
