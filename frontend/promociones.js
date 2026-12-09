
/* LA BUENA TIERRA - PROMOCIONES */

const API = "https://backend-la-buena-tierra.onrender.com/api";

const CLAVE_CARRITO = "carritoLBT";

let productos = [];

/* LEER CARRITO */

function obtenerCarrito() {

    try {

        const datos = JSON.parse(
            localStorage.getItem(CLAVE_CARRITO) || "[]"
        );

        return Array.isArray(datos) ? datos : [];

    } catch {

        return [];

    }

}

/* ACTUALIZAR CONTADOR */

function actualizarContador() {

    const carrito = obtenerCarrito();

    const total = carrito.reduce(
        (suma, producto) =>
            suma + (Number(producto.cantidad) || 0),
        0
    );

    document.getElementById("contadorCarrito")
        .textContent = total;

    document.getElementById("contadorFlotante")
        .textContent = total;

}

/* FORMATO MONEDA */

function moneda(valor) {

    return "S/ " + Number(valor).toFixed(2);

}

/* MENSAJES */

function mostrarMensaje(texto) {

    document.getElementById("mensajePromociones")
        .textContent = texto;

}

/* CARGAR PRODUCTOS DESDE JAVA */

async function cargarPromociones() {

    const botones = document.querySelectorAll(".comprar");

    botones.forEach(boton => boton.disabled = true);

    try {

        const token = sessionStorage.getItem("tokenCliente");

        const headers = {};

        if (token) {

            headers.Authorization = "Bearer " + token;

        }

        const respuesta = await fetch(
            API + "/productos",
            { headers }
        );

        if (respuesta.status === 401 ||
            respuesta.status === 403) {

            mostrarMensaje(
                "Inicia sesión para consultar las promociones."
            );

            botones.forEach(boton => {

                boton.disabled = false;

                boton.addEventListener("click", () => {

                    window.location.href = "acceso.html";

                }, { once: true });

            });

            return;

        }

        if (!respuesta.ok) {

            throw new Error("No se pudieron cargar los productos.");

        }

        const resultado = await respuesta.json();

        productos = Array.isArray(resultado)
            ? resultado
            : resultado.productos || [];

        document.querySelectorAll(".producto")
            .forEach(tarjeta => {

                const id = Number(tarjeta.dataset.id);

                const producto = productos.find(
                    item => Number(item.id) === id
                );

                const boton = tarjeta.querySelector(".comprar");

                if (!producto || producto.activo === false) {

                    boton.disabled = true;

                    return;

                }

                const precio = Number(producto.precio);

                const descuento = Number(
                    tarjeta.dataset.descuento
                );

                if (!Number.isFinite(precio) || precio <= 0) {

                    boton.disabled = true;

                    return;

                }

                const precioAnterior =
                    precio / (1 - descuento / 100);

                tarjeta.querySelector(".precio-anterior")
                    .textContent = moneda(precioAnterior);

                tarjeta.querySelector(".precio-actual")
                    .textContent = moneda(precio);

                boton.disabled = Number(producto.stock) <= 0;

                if (boton.disabled) {

                    boton.title = "Producto agotado";

                }

                boton.addEventListener("click", () => {

                    agregarAlCarrito(producto, tarjeta);

                });

            });

    } catch (error) {

        console.error(error);

        mostrarMensaje(
            "No se pudieron cargar las promociones. Verifica que el backend esté ejecutándose."
        );

    }

}

/* OBTENER IMAGEN */

function obtenerImagen(tarjeta) {

    const imagen = tarjeta.querySelector(".imagen-producto img");

    const enlace = imagen.dataset.drive || "";

    const coincidencia = enlace.match(
        /\/file\/d\/([^/?#]+)/
    );

    if (coincidencia) {

        return "https://drive.google.com/thumbnail?id=" +
            encodeURIComponent(coincidencia[1]) +
            "&sz=w1600";

    }

    return imagen.getAttribute("src") || enlace || "";

}

/* AGREGAR AL CARRITO */

function agregarAlCarrito(producto, tarjeta) {

    const token = sessionStorage.getItem("tokenCliente");

    if (!token) {

        alert("Debes iniciar sesión para realizar una compra.");

        window.location.href = "acceso.html";

        return;

    }

    const carrito = obtenerCarrito();

    const existente = carrito.find(
        item => Number(item.id) === Number(producto.id)
    );

    const cantidadActual = existente
        ? Number(existente.cantidad) || 0
        : 0;

    const stock = Number(producto.stock);

    if (cantidadActual + 1 > stock) {

        alert("No hay suficiente stock disponible.");

        return;

    }

    const imagen = obtenerImagen(tarjeta);

    if (existente) {

        existente.cantidad = cantidadActual + 1;

        existente.precio = Number(producto.precio);

        existente.stock = stock;

        existente.imagen = imagen || existente.imagen;

        existente.selected = true;

        existente.seleccionado = true;

    } else {

        carrito.push({

            id: producto.id,

            nombre: producto.nombre,

            presentacion: producto.presentacion,

            precio: Number(producto.precio),

            stock: stock,

            cantidad: 1,

            imagen: imagen,

            selected: true,

            seleccionado: true

        });

    }

    try {

        localStorage.setItem(
            CLAVE_CARRITO,
            JSON.stringify(carrito)
        );

        actualizarContador();

        window.location.href = "carrito.html";

    } catch (error) {

        console.error(error);

        alert("No se pudo guardar el producto en el carrito.");

    }

}

/* INICIAR */

document.addEventListener("DOMContentLoaded", () => {

    actualizarContador();

    cargarPromociones();

});

window.addEventListener("storage", actualizarContador);
