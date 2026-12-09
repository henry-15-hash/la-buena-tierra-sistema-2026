
package com.labuenatierra;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ventas")
public class Venta extends PanacheEntityBase {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    public Cliente cliente;

    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal total = BigDecimal.ZERO;

    @Column(nullable = false, length = 30)
    public String estado = "PENDIENTE";

    @Column(name = "fecha_venta", nullable = false)
    public LocalDateTime fechaVenta;

    @Column(name = "direccion_entrega", length = 500)
    public String direccionEntrega;

    @Column(name = "observaciones", length = 500)
    public String observaciones;

    @OneToMany(
            mappedBy = "venta",
            cascade = CascadeType.ALL,
            orphanRemoval = true
    )
    public List<DetalleVenta> detalles = new ArrayList<>();
}
