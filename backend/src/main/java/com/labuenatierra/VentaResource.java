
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

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Path("/api/ventas")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class VentaResource {

    @Inject
    EntityManager entityManager;

    public record ItemRequest(
            Long productoId,
            Integer cantidad
    ) {}

    public record VentaRequest(
            List<ItemRequest> productos,
            String direccionEntrega,
            String observaciones
    ) {}

    public record DetalleResponse(
            Long productoId,
            String producto,
            Integer cantidad,
            BigDecimal precioUnitario,
            BigDecimal subtotal
    ) {}

    public record VentaResponse(
            Long ventaId,
            String estado,
            BigDecimal total,
            List<DetalleResponse> detalles
    ) {}

    public record HistorialResponse(
            Long ventaId,
            String estado,
            BigDecimal total,
            LocalDateTime fechaVenta,
            String direccionEntrega,
            String observaciones,
            List<DetalleResponse> detalles
    ) {}

    public record VentaAdminResponse(
            Long ventaId,
            Long clienteId,
            String clienteNombres,
            String clienteApellidos,
            String clienteCorreo,
            String estado,
            BigDecimal total,
            LocalDateTime fechaVenta,
            String direccionEntrega,
            String observaciones,
            List<DetalleResponse> detalles
    ) {}

    public record EstadoRequest(
            String estado
    ) {}

    // ==========================================
    // REGISTRAR COMPRA - CLIENTE
    // ==========================================
    @POST
    @RolesAllowed("CLIENTE")
    @Transactional
    public Response registrar(
            VentaRequest datos,
            @Context SecurityContext seguridad) {

        if (datos == null
                || datos.productos() == null
                || datos.productos().isEmpty()
                || datos.direccionEntrega() == null
                || datos.direccionEntrega().isBlank()) {

            return error(400, "Datos de compra invalidos");
        }

        if (datos.direccionEntrega().trim().length() > 500
                || (datos.observaciones() != null
                && datos.observaciones().trim().length() > 500)) {

            return error(400,
                    "Direccion u observaciones demasiado largas");
        }

        Set<Long> ids = new HashSet<>();

        for (ItemRequest item : datos.productos()) {

            if (item == null
                    || item.productoId() == null
                    || item.cantidad() == null
                    || item.cantidad() <= 0) {

                return error(400, "Producto o cantidad invalida");
            }

            if (!ids.add(item.productoId())) {
                return error(400,
                        "Hay productos repetidos en el pedido");
            }
        }

        String correo = seguridad.getUserPrincipal().getName();

        Cliente cliente = Cliente.find(
                "correo", correo
        ).firstResult();

        if (cliente == null) {
            return error(404, "Cliente no encontrado");
        }

        List<ItemRequest> items =
                new ArrayList<>(datos.productos());

        items.sort(
                Comparator.comparing(ItemRequest::productoId)
        );

        Venta venta = new Venta();

        venta.cliente = cliente;
        venta.estado = "PENDIENTE";
        venta.fechaVenta = LocalDateTime.now(ZoneOffset.UTC);
        venta.direccionEntrega =
                datos.direccionEntrega().trim();

        venta.observaciones =
                datos.observaciones() == null
                        ? null
                        : datos.observaciones().trim();

        BigDecimal total = BigDecimal.ZERO;

        List<DetalleResponse> respuestaDetalles =
                new ArrayList<>();

        List<MovimientoInventario> movimientos =
                new ArrayList<>();

        for (ItemRequest item : items) {

            Producto producto = entityManager.find(
                    Producto.class,
                    item.productoId(),
                    LockModeType.PESSIMISTIC_WRITE
            );

            if (producto == null) {
                return error(404,
                        "Producto no encontrado: "
                                + item.productoId());
            }

            if (!Boolean.TRUE.equals(producto.activo)) {
                return error(409,
                        "Producto desactivado: "
                                + producto.nombre);
            }

            if (producto.precio == null
                    || producto.precio.compareTo(
                    BigDecimal.ZERO) <= 0) {

                return error(409,
                        "Producto sin precio de venta: "
                                + producto.nombre);
            }

            if (producto.stock == null
                    || producto.stock < item.cantidad()) {

                return error(409,
                        "Stock insuficiente: "
                                + producto.nombre);
            }

            BigDecimal subtotal =
                    producto.precio.multiply(
                            BigDecimal.valueOf(
                                    item.cantidad()
                            )
                    );

            int stockAnterior = producto.stock;
            int stockNuevo =
                    stockAnterior - item.cantidad();

            producto.stock = stockNuevo;

            DetalleVenta detalle = new DetalleVenta();

            detalle.venta = venta;
            detalle.producto = producto;
            detalle.cantidad = item.cantidad();
            detalle.precioUnitario = producto.precio;
            detalle.subtotal = subtotal;

            venta.detalles.add(detalle);

            MovimientoInventario movimiento =
                    new MovimientoInventario();

            movimiento.producto = producto;
            movimiento.tipo = "SALIDA";
            movimiento.cantidad = item.cantidad();
            movimiento.stockAnterior = stockAnterior;
            movimiento.stockNuevo = stockNuevo;
            movimiento.motivo = "Venta web";
            movimiento.fechaMovimiento =
                    venta.fechaVenta;
            movimiento.usuarioCorreo = correo;

            movimientos.add(movimiento);

            respuestaDetalles.add(
                    new DetalleResponse(
                            producto.id,
                            producto.nombre,
                            item.cantidad(),
                            producto.precio,
                            subtotal
                    )
            );

            total = total.add(subtotal);
        }

        venta.total = total;
        venta.persistAndFlush();

        for (MovimientoInventario movimiento : movimientos) {
            movimiento.motivo =
                    "Venta web #" + venta.id;
            movimiento.persist();
        }

        entityManager.flush();

        return Response.status(Response.Status.CREATED)
                .entity(
                        new VentaResponse(
                                venta.id,
                                venta.estado,
                                venta.total,
                                respuestaDetalles
                        )
                )
                .build();
    }

    // ==========================================
    // HISTORIAL - CLIENTE
    // ==========================================
    @GET
    @Path("/mis-compras")
    @RolesAllowed("CLIENTE")
    @Transactional
    public Response misCompras(
            @Context SecurityContext seguridad) {

        String correo =
                seguridad.getUserPrincipal().getName();

        Cliente cliente = Cliente.find(
                "correo", correo
        ).firstResult();

        if (cliente == null) {
            return error(404, "Cliente no encontrado");
        }

        List<Venta> ventas = Venta.list(
                "cliente.id = ?1 order by fechaVenta desc",
                cliente.id
        );

        List<HistorialResponse> historial =
                new ArrayList<>();

        for (Venta venta : ventas) {
            historial.add(convertirHistorial(venta));
        }

        return Response.ok(historial).build();
    }

    // ==========================================
    // CONSULTAR COMPRA - CLIENTE PROPIETARIO
    // ==========================================
    @GET
    @Path("/{id}")
    @RolesAllowed("CLIENTE")
    @Transactional
    public Response buscarCompra(
            @PathParam("id") Long id,
            @Context SecurityContext seguridad) {

        String correo =
                seguridad.getUserPrincipal().getName();

        Cliente cliente = Cliente.find(
                "correo", correo
        ).firstResult();

        if (cliente == null) {
            return error(404, "Cliente no encontrado");
        }

        Venta venta = Venta.find(
                "id = ?1 and cliente.id = ?2",
                id,
                cliente.id
        ).firstResult();

        if (venta == null) {
            return error(404, "Compra no encontrada");
        }

        return Response.ok(
                convertirHistorial(venta)
        ).build();
    }

    // ==========================================
    // LISTAR TODAS LAS VENTAS - ADMINISTRADOR
    // ==========================================
    @GET
    @Path("/admin/todas")
    @RolesAllowed("ADMINISTRADOR")
    @Transactional
    public Response listarTodasLasVentas() {

        List<Venta> ventas = Venta.list(
                "order by fechaVenta desc"
        );

        List<VentaAdminResponse> respuesta =
                new ArrayList<>();

        for (Venta venta : ventas) {
            respuesta.add(convertirAdmin(venta));
        }

        return Response.ok(respuesta).build();
    }

    // ==========================================
    // CONSULTAR VENTA - ADMINISTRADOR
    // ==========================================
    @GET
    @Path("/admin/{id}")
    @RolesAllowed("ADMINISTRADOR")
    @Transactional
    public Response buscarVentaAdmin(
            @PathParam("id") Long id) {

        Venta venta = Venta.findById(id);

        if (venta == null) {
            return error(404, "Venta no encontrada");
        }

        return Response.ok(
                convertirAdmin(venta)
        ).build();
    }

    // ==========================================
    // ACTUALIZAR ESTADO - ADMINISTRADOR
    // ==========================================
    @PUT
    @Path("/admin/{id}/estado")
    @RolesAllowed("ADMINISTRADOR")
    @Transactional
    public Response actualizarEstado(
            @PathParam("id") Long id,
            EstadoRequest datos,
            @Context SecurityContext seguridad) {

        if (datos == null
                || datos.estado() == null
                || datos.estado().isBlank()) {

            return error(400, "Debe indicar el nuevo estado");
        }

        String nuevoEstado =
                datos.estado().trim().toUpperCase();

        Set<String> estadosValidos = Set.of(
                "PENDIENTE",
                "CONFIRMADO",
                "ENTREGADO",
                "CANCELADO"
        );

        if (!estadosValidos.contains(nuevoEstado)) {
            return error(400, "Estado de pedido invalido");
        }

        Venta venta = entityManager.find(
                Venta.class,
                id,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (venta == null) {
            return error(404, "Venta no encontrada");
        }

        String estadoAnterior = venta.estado;

        if (estadoAnterior.equals(nuevoEstado)) {
            return error(409, "La venta ya tiene ese estado");
        }

        if (estadoAnterior.equals("ENTREGADO")
                || estadoAnterior.equals("CANCELADO")) {

            return error(409,
                    "No se puede modificar un pedido finalizado");
        }

        boolean transicionValida =
                (estadoAnterior.equals("PENDIENTE")
                        && (nuevoEstado.equals("CONFIRMADO")
                        || nuevoEstado.equals("CANCELADO")))
                        ||
                        (estadoAnterior.equals("CONFIRMADO")
                                && (nuevoEstado.equals("ENTREGADO")
                                || nuevoEstado.equals("CANCELADO")));

        if (!transicionValida) {
            return error(409,
                    "Transicion de estado no permitida");
        }

        // CANCELACION: RESTAURAR INVENTARIO
        if (nuevoEstado.equals("CANCELADO")) {

            List<DetalleVenta> detalles =
                    new ArrayList<>(venta.detalles);

            // ORDENAR PARA REDUCIR RIESGO DE BLOQUEOS
            detalles.sort(
                    Comparator.comparing(
                            detalle -> detalle.producto.id
                    )
            );

            for (DetalleVenta detalle : detalles) {

                Producto producto = entityManager.find(
                        Producto.class,
                        detalle.producto.id,
                        LockModeType.PESSIMISTIC_WRITE
                );

                if (producto == null) {
                    return error(409,
                            "No se puede restaurar un producto inexistente");
                }

                if (producto.stock == null
                        || detalle.cantidad == null
                        || detalle.cantidad <= 0) {

                    return error(409,
                            "Datos de inventario invalidos");
                }

                int stockAnterior = producto.stock;
                int stockNuevo;

                try {
                    stockNuevo = Math.addExact(
                            stockAnterior,
                            detalle.cantidad
                    );
                } catch (ArithmeticException e) {
                    return error(409,
                            "La devolucion supera el limite de stock");
                }

                producto.stock = stockNuevo;

                MovimientoInventario movimiento =
                        new MovimientoInventario();

                movimiento.producto = producto;
                movimiento.tipo = "ENTRADA";
                movimiento.cantidad = detalle.cantidad;
                movimiento.stockAnterior = stockAnterior;
                movimiento.stockNuevo = stockNuevo;
                movimiento.motivo =
                        "Cancelacion de venta #" + venta.id;
                movimiento.fechaMovimiento =
                        LocalDateTime.now(ZoneOffset.UTC);
                movimiento.usuarioCorreo =
                        seguridad.getUserPrincipal().getName();

                movimiento.persist();
            }
        }

        venta.estado = nuevoEstado;
        entityManager.flush();

        return Response.ok(
                Map.of(
                        "mensaje", "Estado actualizado correctamente",
                        "ventaId", venta.id,
                        "estadoAnterior", estadoAnterior,
                        "estadoNuevo", nuevoEstado
                )
        ).build();
    }

    // ==========================================
    // CONVERTIR DETALLES
    // ==========================================
    private List<DetalleResponse> convertirDetalles(
            Venta venta) {

        List<DetalleResponse> detalles =
                new ArrayList<>();

        for (DetalleVenta detalle : venta.detalles) {

            detalles.add(
                    new DetalleResponse(
                            detalle.producto.id,
                            detalle.producto.nombre,
                            detalle.cantidad,
                            detalle.precioUnitario,
                            detalle.subtotal
                    )
            );
        }

        return detalles;
    }

    // ==========================================
    // CONVERTIR HISTORIAL
    // ==========================================
    private HistorialResponse convertirHistorial(
            Venta venta) {

        return new HistorialResponse(
                venta.id,
                venta.estado,
                venta.total,
                venta.fechaVenta,
                venta.direccionEntrega,
                venta.observaciones,
                convertirDetalles(venta)
        );
    }

    // ==========================================
    // CONVERTIR VENTA ADMINISTRATIVA
    // ==========================================
    private VentaAdminResponse convertirAdmin(
            Venta venta) {

        return new VentaAdminResponse(
                venta.id,
                venta.cliente.id,
                venta.cliente.nombres,
                venta.cliente.apellidos,
                venta.cliente.correo,
                venta.estado,
                venta.total,
                venta.fechaVenta,
                venta.direccionEntrega,
                venta.observaciones,
                convertirDetalles(venta)
        );
    }

    // ==========================================
    // RESPUESTAS DE ERROR
    // ==========================================
    private Response error(
            int codigo,
            String mensaje) {

        return Response.status(codigo)
                .entity(Map.of("mensaje", mensaje))
                .build();
    }
}
