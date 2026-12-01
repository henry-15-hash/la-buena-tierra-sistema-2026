
/* ==========================================
   LA BUENA TIERRA - METODOS DE PAGO
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const $ = id => document.getElementById(id);

    let pedido = null;

    let comprobanteImagen = "";

    let comprobanteNombre = "";

    let lecturaComprobante = 0;

    let procesando = false;

    let finalizado = false;

    // ======================================
    // RECUPERAR PEDIDO DEL CARRITO
    // ======================================

    try {

        pedido = JSON.parse(
            sessionStorage.getItem("pedidoLBT") || "null"
        );

    } catch (error) {

        console.error("Error recuperando pedido:", error);
    }

    // ======================================
    // FORMATO DE MONEDA
    // ======================================

    function soles(valor) {

        return new Intl.NumberFormat("es-PE", {

            style: "currency",

            currency: "PEN"

        }).format(Number(valor) || 0);
    }

    // ======================================
    // VALIDAR PEDIDO
    // ======================================

    function pedidoValido() {

        return Boolean(

            pedido &&

            Array.isArray(pedido.productos) &&

            pedido.productos.length > 0 &&

            pedido.productos.every(producto =>

                producto &&

                producto.id != null &&

                Number.isFinite(Number(producto.precio)) &&

                Number(producto.precio) > 0 &&

                Number.isSafeInteger(Number(producto.cantidad)) &&

                Number(producto.cantidad) > 0

            )

        );
    }

    // ======================================
    // CALCULAR TOTAL
    // ======================================

    function calcularTotal() {

        if (!pedidoValido()) {

            return 0;
        }

        return pedido.productos.reduce(

            (total, producto) =>

                total +

                Math.round(Number(producto.precio) * 100) *

                Number(producto.cantidad),

            0

        ) / 100;
    }

    // ======================================
    // MOSTRAR MENSAJES
    // ======================================

    function mostrarMensaje(texto, error = false) {

        $("mensajePago").textContent = texto;

        $("mensajePago").classList.toggle("error", error);
    }

    // ======================================
    // CREAR ELEMENTOS
    // ======================================

    function crearElemento(etiqueta, clase, texto) {

        const elemento = document.createElement(etiqueta);

        if (clase) {

            elemento.className = clase;
        }

        if (texto !== undefined) {

            elemento.textContent = texto;
        }

        return elemento;
    }

    // ======================================
    // PROCESAR IMAGENES DRIVE
    // ======================================

    function obtenerImagen(enlace) {

        if (typeof enlace !== "string" || !enlace.trim()) {

            return "";
        }

        try {

            const url = new URL(
                enlace,
                window.location.href
            );

            if (!["http:", "https:"].includes(url.protocol)) {

                return "";
            }

            if (url.hostname === "drive.google.com") {

                const coincidencia = url.pathname.match(
                    /\/file\/d\/([^/?#]+)/
                );

                const id = coincidencia?.[1] ||
                    url.searchParams.get("id");

                if (id) {

                    return "https://drive.google.com/thumbnail?id=" +

                        encodeURIComponent(id) +

                        "&sz=w1600";
                }
            }

            return url.href;

        } catch {

            return "";
        }
    }

    // ======================================
    // MOSTRAR RESUMEN DEL PEDIDO
    // ======================================

    function mostrarPedido() {

        $("listaPedido").replaceChildren();

        if (!pedidoValido()) {

            $("listaPedido").textContent =
                "No tienes productos seleccionados.";

            mostrarMensaje(

                "Regresa al carrito y selecciona tus productos.",

                true
            );

            actualizarBoton();

            return;
        }

        pedido.productos.forEach(producto => {

            const fila = crearElemento(

                "div",

                "producto-resumen"

            );

            const urlImagen = obtenerImagen(
                producto.imagen
            );

            if (urlImagen) {

                const imagen = document.createElement("img");

                imagen.src = urlImagen;

                imagen.alt = producto.nombre;

                imagen.onerror = () => imagen.remove();

                fila.appendChild(imagen);
            }

            const informacion = crearElemento(

                "div",

                "info-producto"

            );

            informacion.append(

                crearElemento(
                    "h4",
                    "",
                    producto.nombre
                ),

                crearElemento(
                    "p",
                    "",
                    "Cantidad: " + producto.cantidad
                ),

                crearElemento(
                    "p",
                    "",
                    producto.presentacion || ""
                )

            );

            const precio = crearElemento(

                "strong",

                "precio-producto",

                soles(

                    Math.round(Number(producto.precio) * 100) *

                    Number(producto.cantidad) / 100

                )

            );

            fila.append(informacion, precio);

            $("listaPedido").appendChild(fila);

        });

        const total = calcularTotal();

        $("subtotal").textContent = soles(total);

        $("totalPagar").textContent = soles(total);

        $("montoPago").textContent = soles(total);

        actualizarBoton();
    }

    // ======================================
    // CONTADOR DEL CARRITO
    // ======================================

    function actualizarContador() {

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

            $("contadorCarrito").textContent = cantidad;

        } catch {

            $("contadorCarrito").textContent = "0";
        }
    }

    // ======================================
    // OBTENER METODO SELECCIONADO
    // ======================================

    function metodoSeleccionado() {

        return document.querySelector(

            'input[name="metodo"]:checked'

        )?.value || "Yape";
    }

    // ======================================
    // SELECCIONAR METODOS DE PAGO
    // ======================================

    function actualizarMetodo() {

        document.querySelectorAll(".metodo")

            .forEach(contenedor => {

                const radio = contenedor.querySelector(

                    'input[name="metodo"]'

                );

                const contenido = contenedor.querySelector(

                    ".contenido-metodo"

                );

                contenedor.classList.toggle(

                    "activo",

                    radio.checked

                );

                contenido.hidden = !radio.checked;

            });

        $("textoComprobante").textContent =

            "Adjunta tu comprobante de " +

            metodoSeleccionado() + ".";

        actualizarBoton();
    }

    document.querySelectorAll('input[name="metodo"]')

        .forEach(radio => {

            radio.addEventListener("change", () => {

                limpiarComprobante();

                actualizarMetodo();

                mostrarMensaje(

                    "Adjunta el comprobante del método seleccionado."

                );

            });

        });

    // ======================================
    // CONFIGURAR QR
    // ======================================

    document.querySelectorAll(".qr img")

        .forEach(imagen => {

            function mostrarPendiente() {

                if (!imagen.isConnected) {

                    return;
                }

                const aviso = crearElemento(

                    "p",

                    "qr-pendiente",

                    "QR original pendiente de configurar"

                );

                imagen.replaceWith(aviso);
            }

            if (!imagen.dataset.drive?.trim()) {

                mostrarPendiente();

            } else {

                imagen.addEventListener(

                    "error",

                    mostrarPendiente,

                    { once: true }

                );

                if (

                    imagen.complete &&

                    imagen.getAttribute("src") &&

                    !imagen.naturalWidth

                ) {

                    mostrarPendiente();
                }
            }
        });

    // ======================================
    // COPIAR NUMERO O CUENTA
    // ======================================

    document.querySelectorAll("[data-copiar]")

        .forEach(boton => {

            boton.addEventListener("click", async () => {

                try {

                    await navigator.clipboard.writeText(

                        boton.dataset.copiar

                    );

                    const original = boton.innerHTML;

                    boton.textContent = "Copiado correctamente";

                    boton.disabled = true;

                    setTimeout(() => {

                        boton.innerHTML = original;

                        boton.disabled = false;

                    }, 1800);

                } catch {

                    alert(

                        "Copia manualmente: " +

                        boton.dataset.copiar

                    );
                }

            });

        });

    // ======================================
    // LIMPIAR COMPROBANTE
    // ======================================

    function limpiarComprobante() {

        lecturaComprobante++;

        comprobanteImagen = "";

        comprobanteNombre = "";

        $("comprobante").value = "";

        $("nombreComprobante").textContent = "";

        $("vistaComprobante").removeAttribute("src");

        $("vistaComprobante").hidden = true;

        $("eliminarComprobante").hidden = true;

        actualizarBoton();
    }

    // ======================================
    // SUBIR COMPROBANTE
    // ======================================

    $("comprobante").addEventListener("change", evento => {

        const archivo = evento.target.files[0];

        const lecturaActual = ++lecturaComprobante;

        comprobanteImagen = "";

        comprobanteNombre = "";

        $("nombreComprobante").textContent = "";

        $("vistaComprobante").hidden = true;

        $("vistaComprobante").removeAttribute("src");

        $("eliminarComprobante").hidden = true;

        actualizarBoton();

        if (!archivo) {

            return;
        }

        const tiposPermitidos = [

            "image/jpeg",

            "image/png"

        ];

        if (!tiposPermitidos.includes(archivo.type)) {

            limpiarComprobante();

            mostrarMensaje(

                "Selecciona una imagen JPG, JPEG o PNG.",

                true

            );

            return;
        }

        if (archivo.size > 5 * 1024 * 1024) {

            limpiarComprobante();

            mostrarMensaje(

                "La imagen no puede superar los 5 MB.",

                true

            );

            return;
        }

        const lector = new FileReader();

        lector.onload = () => {

            if (lecturaActual !== lecturaComprobante) {

                return;
            }

            const pruebaImagen = new Image();

            pruebaImagen.onload = () => {

                if (lecturaActual !== lecturaComprobante) {

                    return;
                }

                comprobanteImagen = String(lector.result);

                comprobanteNombre = archivo.name;

                $("vistaComprobante").src = comprobanteImagen;

                $("vistaComprobante").hidden = false;

                $("nombreComprobante").textContent =

                    "Archivo seleccionado: " + archivo.name;

                $("eliminarComprobante").hidden = false;

                mostrarMensaje(

                    "Comprobante adjuntado correctamente."

                );

                actualizarBoton();

            };

            pruebaImagen.onerror = () => {

                if (lecturaActual !== lecturaComprobante) {

                    return;
                }

                limpiarComprobante();

                mostrarMensaje(

                    "El archivo no contiene una imagen válida.",

                    true

                );

            };

            pruebaImagen.src = String(lector.result);

        };

        lector.onerror = () => {

            if (lecturaActual !== lecturaComprobante) {

                return;
            }

            limpiarComprobante();

            mostrarMensaje(

                "No se pudo leer el comprobante.",

                true

            );
        };

        lector.readAsDataURL(archivo);

    });

    // ======================================
    // ELIMINAR COMPROBANTE
    // ======================================

    $("eliminarComprobante").addEventListener("click", () => {

        limpiarComprobante();

        mostrarMensaje("Comprobante eliminado.");

    });

    // ======================================
    // MODALIDAD DE ENTREGA
    // ======================================

    function entregaSeleccionada() {

        return document.querySelector(

            'input[name="entrega"]:checked'

        )?.value || "tienda";
    }

    function actualizarEntrega() {

        const encomienda =

            entregaSeleccionada() === "encomienda";

        $("datosEncomienda").hidden = !encomienda;

        $("costoEnvio").textContent = encomienda

            ? "Por coordinar"

            : "Recojo en tienda";

        actualizarBoton();
    }

    document.querySelectorAll('input[name="entrega"]')

        .forEach(radio => {

            radio.addEventListener(

                "change",

                actualizarEntrega

            );

        });

    $("ciudadDestino").addEventListener(

        "input",

        actualizarBoton

    );

    $("telefonoDestino").addEventListener(

        "input",

        actualizarBoton

    );

    // ======================================
    // VALIDAR ENTREGA
    // ======================================

    function entregaValida() {

        if (entregaSeleccionada() === "tienda") {

            return true;
        }

        return (

            $("ciudadDestino").value.trim().length >= 2 &&

            /^9\d{8}$/.test(

                $("telefonoDestino").value.trim()

            )

        );
    }

    // ======================================
    // HABILITAR BOTON
    // ======================================

    function actualizarBoton() {

        $("confirmarPago").disabled =

            !pedidoValido() ||

            !comprobanteImagen ||

            !entregaValida() ||

            procesando ||

            finalizado;
    }

    // ======================================
    // GENERAR CONSTANCIA
    // ======================================

    function generarBoleta() {

        const metodo = metodoSeleccionado();

        const entrega = entregaSeleccionada();

        const codigo = "DEMO-" + Date.now();

        const fecha = new Date().toLocaleString("es-PE");

        const total = calcularTotal();

        $("numeroBoleta").textContent =

            "N.º " + codigo;

        $("fechaBoleta").textContent = fecha;

        $("metodoBoleta").textContent = metodo;

        $("entregaBoleta").textContent =

            entrega === "tienda"

                ? "Recojo en tienda"

                : "Envío por encomienda";

        $("productosBoleta").replaceChildren();

        pedido.productos.forEach(producto => {

            const fila = document.createElement("tr");

            const nombre = producto.nombre +

                (producto.presentacion

                    ? " - " + producto.presentacion

                    : "");

            const importe =

                Math.round(Number(producto.precio) * 100) *

                Number(producto.cantidad) / 100;

            fila.append(

                crearElemento("td", "", nombre),

                crearElemento("td", "", producto.cantidad),

                crearElemento("td", "", soles(producto.precio)),

                crearElemento("td", "", soles(importe))

            );

            $("productosBoleta").appendChild(fila);

        });

        $("totalBoleta").textContent = soles(total);

        $("archivoBoleta").textContent = comprobanteNombre;

        $("imagenBoleta").src = comprobanteImagen;

        // LOGO DE LA EMPRESA

        const logo = document.querySelector(".logo img");

        if (logo && logo.naturalWidth > 0) {

            $("logoBoleta").src = logo.currentSrc || logo.src;

            $("logoBoleta").hidden = false;
        }

        // MENSAJE SEGUN ENTREGA

        if (entrega === "tienda") {

            $("mensajeEntrega").textContent =

                "Acérquese a nuestra tienda para recoger su " +

                "pedido una vez verificado el pago. " +

                "Presente su constancia de compra.";

            $("destinoBoleta").hidden = true;

            $("contactoBoleta").hidden = true;

        } else {

            $("destinoBoleta").textContent =

                "Destino: " + $("ciudadDestino").value.trim();

            $("contactoBoleta").textContent =

                "Contacto: " + $("telefonoDestino").value.trim();

            $("destinoBoleta").hidden = false;

            $("contactoBoleta").hidden = false;

            $("mensajeEntrega").textContent =

                "Una vez verificado el pago, coordinaremos " +

                "el envío de su pedido por encomienda. " +

                "Conserve su constancia de compra.";
        }

        // REGISTRO LOCAL DE DEMOSTRACION

        const registro = {

            codigo: codigo,

            fecha: fecha,

            productos: pedido.productos,

            metodoPago: metodo,

            modalidadEntrega: entrega,

            destino: entrega === "encomienda"

                ? $("ciudadDestino").value.trim()

                : "",

            contacto: entrega === "encomienda"

                ? $("telefonoDestino").value.trim()

                : "",

            total: total,

            archivoComprobante: comprobanteNombre,

            estado: "SIMULADO_PENDIENTE_VERIFICACION"

        };

        try {

            sessionStorage.setItem(

                "pedidoDemoLBT",

                JSON.stringify(registro)

            );

        } catch (error) {

            console.warn(

                "No se pudo conservar el registro temporal:",

                error

            );
        }

        finalizado = true;

        $("pantallaPago").hidden = true;

        $("pantallaBoleta").hidden = false;

        window.scrollTo({

            top: 0,

            behavior: "smooth"

        });

    }

    // ======================================
    // CONFIRMAR PEDIDO DE DEMOSTRACION
    // ======================================

    $("confirmarPago").addEventListener("click", () => {

        if (procesando || finalizado) {

            return;
        }

        if (!pedidoValido()) {

            mostrarMensaje(

                "No tienes productos seleccionados.",

                true

            );

            return;
        }

        if (!sessionStorage.getItem("tokenCliente")) {

            alert("Debes iniciar sesión para continuar.");

            window.location.href = "acceso.html";

            return;
        }

        if (!comprobanteImagen) {

            mostrarMensaje(

                "Debes adjuntar tu comprobante de pago.",

                true

            );

            return;
        }

        if (!entregaValida()) {

            mostrarMensaje(

                "Completa el destino y un celular válido.",

                true

            );

            return;
        }

        const confirmado = confirm(

            "¿Deseas generar tu constancia de compra?\n\n" +

            "Método: " + metodoSeleccionado() + "\n" +

            "Total: " + soles(calcularTotal()) + "\n\n" +

            "Demostración académica. No se realizará " +

            "ningún cobro real."

        );

        if (!confirmado) {

            return;
        }

        procesando = true;

        actualizarBoton();

        try {

            generarBoleta();

        } catch (error) {

            console.error(error);

            mostrarMensaje(

                "No se pudo generar la constancia.",

                true

            );

        } finally {

            procesando = false;

            actualizarBoton();
        }

    });

    // ======================================
    // IMPRIMIR O GUARDAR PDF
    // ======================================

    $("imprimirBoleta").addEventListener("click", () => {

        if (!$("pantallaBoleta").hidden) {

            window.print();
        }

    });

    // ======================================
    // INICIALIZAR
    // ======================================

    mostrarPedido();

    actualizarContador();

    actualizarMetodo();

    actualizarEntrega();

    actualizarBoton();

});
