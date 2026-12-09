
package com.labuenatierra;

import io.quarkus.hibernate.orm.panache.PanacheEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "clientes")
public class Cliente extends PanacheEntity {

    @Column(nullable = false, length = 120)
    public String nombres;

    @Column(nullable = false, length = 120)
    public String apellidos;

    @Column(nullable = false, unique = true, length = 254)
    public String correo;

    @Column(length = 25)
    public String telefono;

    @Column(name = "password_hash", nullable = false)
    public String passwordHash;

    @Column(nullable = false, length = 30)
    public String rol = "CLIENTE";

    public static Cliente buscarPorCorreo(String correo) {
        return find("correo", correo).firstResult();
    }
}
