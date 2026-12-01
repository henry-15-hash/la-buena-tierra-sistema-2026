
/* ==========================================
   LA BUENA TIERRA - CONSULTAS
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const NUMERO_GERENTE = "51978576940";

    const formulario = document.getElementById(
        "formularioConsultas"
    );

    const estadoMensaje = document.getElementById(
        "estadoMensaje"
    );

    const campoTelefono = document.getElementById(
        "telefono"
    );

    // ======================================
    // VALIDAR NUMERO DE TELEFONO
    // ======================================

    campoTelefono.addEventListener("input", () => {

        campoTelefono.value = campoTelefono.value

            .replace(/\D/g, "")

            .slice(0, 9);

    });

    // ======================================
    // MOSTRAR MENSAJES
    // ======================================

    function mostrarMensaje(texto, error = false) {

        estadoMensaje.textContent = texto;

        estadoMensaje.classList.toggle("error", error);

    }

    // ======================================
    // ENVIAR CONSULTA POR WHATSAPP
    // ======================================

    formulario.addEventListener("submit", evento => {

        evento.preventDefault();

        const nombres = document.getElementById(
            "nombres"
        ).value.trim();

        const apellidos = document.getElementById(
            "apellidos"
        ).value.trim();

        const telefono = campoTelefono.value.trim();

        const motivo = document.getElementById(
            "motivo"
        ).value;

        const mensaje = document.getElementById(
            "mensaje"
        ).value.trim();

        // VALIDAR CAMPOS

        if (

            !nombres ||

            !apellidos ||

            !telefono ||

            !motivo ||

            !mensaje

        ) {

            mostrarMensaje(

                "Por favor, complete todos los campos.",

                true

            );

            return;

        }

        // VALIDAR CELULAR PERUANO

        if (!/^9\d{8}$/.test(telefono)) {

            mostrarMensaje(

                "Ingrese un número de celular válido de 9 dígitos.",

                true

            );

            campoTelefono.focus();

            return;

        }

        // FECHA DE LA CONSULTA

        const fecha = new Date().toLocaleString(

            "es-PE",

            {

                timeZone: "America/Lima"

            }

        );

        // CONSTRUIR MENSAJE DE WHATSAPP

        const textoWhatsApp =

            "*CORPORACIÓN AGRÍCOLA LA BUENA TIERRA*\n\n" +

            "*NUEVA CONSULTA DE CLIENTE*\n\n" +

            "Buenos días/tardes, deseo realizar una consulta " +

            "a través de su plataforma web.\n\n" +

            "*DATOS DEL CLIENTE*\n\n" +

            "*Nombres:* " + nombres + "\n" +

            "*Apellidos:* " + apellidos + "\n" +

            "*Teléfono:* " + telefono + "\n" +

            "*Motivo:* " + motivo + "\n\n" +

            "*DETALLE DE LA SOLICITUD*\n\n" +

            mensaje + "\n\n" +

            "*Fecha:* " + fecha + "\n\n" +

            "Quedo atento(a) a su respuesta. Muchas gracias.";

        // GENERAR ENLACE

        const enlaceWhatsApp =

            "https://wa.me/" +

            NUMERO_GERENTE +

            "?text=" +

            encodeURIComponent(textoWhatsApp);

        // ABRIR WHATSAPP

        const enlace = document.createElement("a");

        enlace.href = enlaceWhatsApp;

        enlace.target = "_blank";

        enlace.rel = "noopener noreferrer";

        document.body.appendChild(enlace);

        enlace.click();

        enlace.remove();

        mostrarMensaje(

            "Tu consulta está preparada. " +

            "Presiona Enviar en WhatsApp para comunicarte " +

            "con nuestro gerente."

        );

    });

    // ======================================
    // ACTUALIZAR CONTADOR DEL CARRITO
    // ======================================

    function actualizarContadorCarrito() {

        const contador = document.getElementById(
            "contadorCarrito"
        );

        try {

            const carrito = JSON.parse(

                localStorage.getItem("carritoLBT") || "[]"

            );

            const cantidad = Array.isArray(carrito)

                ? carrito.reduce(

                    (total, producto) =>

                        total + (Number(producto.cantidad) || 0),

                    0

                )

                : 0;

            contador.textContent = cantidad;

        } catch (error) {

            contador.textContent = "0";

            console.error(

                "Error al recuperar el carrito:",

                error

            );

        }

    }

    actualizarContadorCarrito();

    window.addEventListener(

        "storage",

        actualizarContadorCarrito

    );

    window.addEventListener(

        "pageshow",

        actualizarContadorCarrito

    );

});
