
package com.labuenatierra;

import jakarta.annotation.security.RolesAllowed;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.math.BigDecimal;
import java.util.List;

@Path("/api/admin/reportes")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMINISTRADOR")
public class ReporteAdminResource {

    // ==========================================
    // RESUMEN ADMINISTRATIVO
    // ==========================================
    @GET
    @Path("/resumen")
    @Transactional
    public Response obtenerResumen() {

        List<Venta> ventas = Venta.listAll();
        List<Producto> productos = Producto.listAll();

        // ESTADISTICAS DE VENTAS
        long totalVentas = ventas.size();

        long pendientes = ventas.stream()
                .filter(v -> "PENDIENTE".equals(v.estado))
                .count();

        long confirmadas = ventas.stream()
                .filter(v -> "CONFIRMADO".equals(v.estado))
                .count();

        long entregadas = ventas.stream()
                .filter(v -> "ENTREGADO".equals(v.estado))
                .count();

        long canceladas = ventas.stream()
                .filter(v -> "CANCELADO".equals(v.estado))
                .count();

        // IMPORTE DE VENTAS NO CANCELADAS
        BigDecimal importeVentas = ventas.stream()
                .filter(v -> !"CANCELADO".equals(v.estado))
                .map(v -> v.total == null
                        ? BigDecimal.ZERO
                        : v.total)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // ESTADISTICAS DE INVENTARIO
        long totalProductos = productos.size();

        long productosActivos = productos.stream()
                .filter(p -> Boolean.TRUE.equals(p.activo))
                .count();

        long productosAgotados = productos.stream()
                .filter(p -> Boolean.TRUE.equals(p.activo))
                .filter(p -> p.stock != null && p.stock == 0)
                .count();

        long productosStockBajo = productos.stream()
                .filter(p -> Boolean.TRUE.equals(p.activo))
                .filter(p -> p.stock != null
                        && p.stock > 0
                        && p.stock <= 10)
                .count();

        ResumenResponse resumen = new ResumenResponse(
                totalVentas,
                pendientes,
                confirmadas,
                entregadas,
                canceladas,
                importeVentas,
                totalProductos,
                productosActivos,
                productosAgotados,
                productosStockBajo
        );

        return Response.ok(resumen).build();
    }

    // ==========================================
    // RESPUESTA DEL REPORTE
    // ==========================================
    public record ResumenResponse(
            long totalVentas,
            long ventasPendientes,
            long ventasConfirmadas,
            long ventasEntregadas,
            long ventasCanceladas,
            BigDecimal importeVentas,
            long totalProductos,
            long productosActivos,
            long productosAgotados,
            long productosStockBajo
    ) {}
}
