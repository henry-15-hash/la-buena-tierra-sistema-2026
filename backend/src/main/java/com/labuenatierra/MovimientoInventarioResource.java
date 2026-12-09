
package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

@Path("/api/inventario")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMINISTRADOR")
public class MovimientoInventarioResource {

    @Inject
    EntityManager entityManager;

    public record MovimientoRequest(
            Long productoId,
            String tipo,
            Integer cantidad,
            String motivo
    ) {}

    public record MovimientoResponse(
            Long id,
            Long productoId,
            String producto,
            String tipo,
            Integer cantidad,
            Integer stockAnterior,
            Integer stockNuevo,
            String motivo,
            LocalDateTime fechaMovimiento,
            String usuarioCorreo
    ) {}

    // REGISTRAR ENTRADAS Y SALIDAS
    // SOLO ADMINISTRADOR
    @POST
    @Path("/movimientos")
    @Transactional
    public Response registrar(
            MovimientoRequest datos,
            @Context SecurityContext seguridad) {

        if (datos == null ||
                datos.productoId() == null ||
                datos.tipo() == null ||
                datos.cantidad() == null ||
                datos.cantidad() <= 0) {

            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "Datos del movimiento invalidos"
                    ))
                    .build();
        }

        String tipo = datos.tipo().trim().toUpperCase();

        if (!tipo.equals("ENTRADA") && !tipo.equals("SALIDA")) {
            return Response.status(400)
                    .entity(Map.of(
                            "mensaje", "El tipo debe ser ENTRADA o SALIDA"
                    ))
                    .build();
        }

        // BLOQUEO PARA EVITAR MODIFICACIONES SIMULTANEAS
        Producto producto = entityManager.find(
                Producto.class,
                datos.productoId(),
                LockModeType.PESSIMISTIC_WRITE
        );

        if (producto == null) {
            return Response.status(404)
                    .entity(Map.of(
                            "mensaje", "Producto no encontrado"
                    ))
                    .build();
        }

        if (!Boolean.TRUE.equals(producto.activo)) {
            return Response.status(409)
                    .entity(Map.of(
                            "mensaje", "El producto esta desactivado"
                    ))
                    .build();
        }

        int stockAnterior = producto.stock;
        int stockNuevo;

        // ENTRADA DE INVENTARIO
        if (tipo.equals("ENTRADA")) {
            try {
                stockNuevo = Math.addExact(
                        stockAnterior,
                        datos.cantidad()
                );
            } catch (ArithmeticException e) {
                return Response.status(400)
                        .entity(Map.of(
                                "mensaje", "La cantidad supera el limite permitido"
                        ))
                        .build();
            }

        } else {

            // SALIDA DE INVENTARIO
            if (datos.cantidad() > stockAnterior) {
                return Response.status(409)
                        .entity(Map.of(
                                "mensaje", "Stock insuficiente",
                                "stockDisponible", stockAnterior
                        ))
                        .build();
            }

            stockNuevo = stockAnterior - datos.cantidad();
        }

        // ACTUALIZAR STOCK
        producto.stock = stockNuevo;

        // REGISTRAR MOVIMIENTO
        MovimientoInventario movimiento = new MovimientoInventario();

        movimiento.producto = producto;
        movimiento.tipo = tipo;
        movimiento.cantidad = datos.cantidad();
        movimiento.stockAnterior = stockAnterior;
        movimiento.stockNuevo = stockNuevo;
        movimiento.motivo = datos.motivo() == null
                ? null
                : datos.motivo().trim();

        movimiento.fechaMovimiento =
                LocalDateTime.now(ZoneOffset.UTC);

        movimiento.usuarioCorreo =
                seguridad.getUserPrincipal().getName();

        movimiento.persistAndFlush();

        return Response.status(201)
                .entity(Map.of(
                        "mensaje", "Movimiento registrado correctamente",
                        "movimientoId", movimiento.id,
                        "productoId", producto.id,
                        "tipo", tipo,
                        "stockAnterior", stockAnterior,
                        "stockNuevo", stockNuevo
                ))
                .build();
    }

    // CONSULTAR HISTORIAL DE MOVIMIENTOS
    // SOLO ADMINISTRADOR
    @GET
    @Path("/movimientos")
    @Transactional
    public List<MovimientoResponse> listar() {

        return MovimientoInventario
                .<MovimientoInventario>list(
                        "order by fechaMovimiento desc"
                )
                .stream()
                .map(m -> new MovimientoResponse(
                        m.id,
                        m.producto.id,
                        m.producto.nombre,
                        m.tipo,
                        m.cantidad,
                        m.stockAnterior,
                        m.stockNuevo,
                        m.motivo,
                        m.fechaMovimiento,
                        m.usuarioCorreo
                ))
                .toList();
    }
}
