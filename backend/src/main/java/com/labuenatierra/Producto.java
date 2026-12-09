
package com.labuenatierra;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "productos")
public class Producto extends PanacheEntityBase {

    @Id
    @GeneratedValue(
            strategy = GenerationType.SEQUENCE,
            generator = "productos_generator"
    )
    @jakarta.persistence.SequenceGenerator(
            name = "productos_generator",
            sequenceName = "productos_seq",
            allocationSize = 1
    )
    public Long id;

    @Column(nullable = false, length = 150)
    public String nombre;

    @Column(nullable = false, length = 50)
    public String categoria;

    @Column(nullable = false, length = 50)
    public String presentacion;

    @Column(length = 500)
    public String descripcion;

    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal precio = BigDecimal.ZERO;

    @Column(nullable = false)
    public Integer stock = 0;

    @Column(length = 50)
    public String unidadMedida;

    @Column(nullable = false)
    public Boolean activo = true;
}
