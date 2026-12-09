
/* ==========================================
   LA BUENA TIERRA - CARRITO DE COMPRAS
========================================== */

const API_CARRITO = "https://backend-la-buena-tierra.onrender.com/api";

document.addEventListener("DOMContentLoaded", async () => {

    const $ = id => document.getElementById(id);

    const listaCarrito = $("listaCarrito");
    const carritoVacio = $("carritoVacio");
    const seleccionarTodos = $("seleccionarTodos");
    const cantidadSeleccionada = $("cantidadSeleccionada");
    const totalCompra = $("totalCompra");
    const continuarCompra = $("continuarCompra");
    const contadorCarrito = $("contadorCarrito");

    let carrito = obtenerCarrito();
    let inventarioDisponible = false;
    let procesando = false;

    // ======================================
    // RECUPERAR CARRITO
    // ======================================

    function obtenerCarrito() {

        try {

            const datos = JSON.parse(
                localStorage.getItem("carritoLBT") || "[]"
            );

            if (!Array.isArray(datos)) {
                return [];
            }

            const productos = new Map();

            datos.forEach(item => {

                if (!item || item.id == null) {
                    return;
                }

                const id = String(item.id);

                const cantidad = Math.max(
                    1,
                    Math.floor(Number(item.cantidad) || 1)
                );

                if (productos.has(id)) {

                    productos.get(id).cantidad += cantidad;

                } else {

                    productos.set(id, {

                        ...item,

                        precio: Math.max(
                            0,
                            Number(item.precio) || 0
                        ),

                        cantidad: cantidad,

                        stock: Math.max(
                            0,
                            Math.floor(Number(item.stock) || 0)
                        ),

                        seleccionado: item.seleccionado !== false

                    });
                }
            });

            return Array.from(productos.values());

        } catch (error) {

            console.error("Error recuperando carrito:", error);

            return [];
        }
    }

    function guardarCarrito() {

        localStorage.setItem(
            "carritoLBT",
            JSON.stringify(carrito)
        );
    }

    // ======================================
    // FORMATO DE PRECIOS
    // ======================================

    function soles(valor) {

        return new Intl.NumberFormat("es-PE", {
            style: "currency",
            currency: "PEN"
        }).format(Number(valor) || 0);
    }

    function calcularTotal(productos) {

        const centimos = productos.reduce(
            (total, producto) =>
                total +
                Math.round(producto.precio * 100) *
                producto.cantidad,
            0
        );

        return centimos / 100;
    }

    // ======================================
    // PROCESAR IMAGENES DE GOOGLE DRIVE
    // ======================================

    function enlaceImagen(enlace) {

        if (typeof enlace !== "string" || !enlace.trim()) {
            return "";
        }

        const valor = enlace.trim();

        try {

            const url = new URL(valor, window.location.href);

            if (!["http:", "https:"].includes(url.protocol)) {
                return "";
            }

            if (url.hostname === "drive.google.com") {

                const archivo = url.pathname.match(
                    /\/file\/d\/([^/?#]+)/
                );

                const id = archivo?.[1] ||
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
    // CONSULTAR PRODUCTOS EN NEON
    // ======================================

    async function actualizarDesdeBackend() {

        inventarioDisponible = false;

        try {

            const token = sessionStorage.getItem("tokenCliente");

            const headers = {
                Accept: "application/json"
            };

            if (token) {

                headers.Authorization = `Bearer ${token}`;
            }

            const respuesta = await fetch(
                `${API_CARRITO}/productos`,
                {
                    method: "GET",
                    headers,
                    cache: "no-store"
                }
            );

            if (!respuesta.ok) {

                throw new Error(`HTTP ${respuesta.status}`);
            }

            const productos = await respuesta.json();

            if (!Array.isArray(productos)) {

                throw new Error("Respuesta de productos inválida");
            }

            const mapaProductos = new Map(
                productos.map(producto => [
                    String(producto.id),
                    producto
                ])
            );

            carrito = carrito.map(item => {

                const producto = mapaProductos.get(
                    String(item.id)
                );

                if (!producto || producto.activo === false) {

                    return {
                        ...item,
                        stock: 0,
                        seleccionado: false
                    };
                }

                const stock = Math.max(
                    0,
                    Math.floor(Number(producto.stock) || 0)
                );

                return {

                    ...item,

                    nombre: producto.nombre,

                    precio: Math.max(
                        0,
                        Number(producto.precio) || 0
                    ),

                    presentacion: producto.presentacion || "",

                    categoria: producto.categoria || "",

                    stock: stock,

                    cantidad: stock > 0
                        ? Math.min(item.cantidad, stock)
                        : item.cantidad,

                    seleccionado:
                        stock > 0 && item.seleccionado,

                    imagen: enlaceImagen(
                        item.imagen ||
                        producto.imagenUrl ||
                        producto.imagen ||
                        producto.urlImagen ||
                        ""
                    )
                };
            });

            inventarioDisponible = true;

            guardarCarrito();

            console.log(
                "Carrito sincronizado con Neon:",
                carrito
            );

        } catch (error) {

            inventarioDisponible = false;

            console.error(
                "No se pudo consultar el inventario:",
                error
            );
        }
    }

    // ======================================
    // CREAR ELEMENTOS HTML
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

    function crearIcono(clase) {

        const icono = document.createElement("i");

        icono.className = clase;

        return icono;
    }

    // ======================================
    // MOSTRAR IMAGEN DEL PRODUCTO
    // ======================================

    function crearImagenProducto(producto) {

        const contenedor = crearElemento(
            "div",
            "imagen-producto-carrito"
        );

        const url = enlaceImagen(producto.imagen);

        if (!url) {

            contenedor.appendChild(
                crearIcono("fa-solid fa-box")
            );

            return contenedor;
        }

        const imagen = document.createElement("img");

        imagen.alt = producto.nombre;

        imagen.loading = "lazy";

        imagen.onerror = () => {

            console.warn(
                "No se pudo cargar la imagen:",
                producto.nombre,
                url
            );

            contenedor.replaceChildren(
                crearIcono("fa-solid fa-box")
            );
        };

        imagen.src = url;

        contenedor.appendChild(imagen);

        return contenedor;
    }

    // ======================================
    // MOSTRAR PRODUCTOS DEL CARRITO
    // ======================================

    function mostrarCarrito() {

        listaCarrito.replaceChildren();

        carritoVacio.hidden = carrito.length !== 0;

        seleccionarTodos.disabled = carrito.length === 0;

        carrito.forEach(producto => {

            const tarjeta = crearElemento(
                "article",
                "producto-carrito"
            );

            const disponible =
                inventarioDisponible &&
                Number(producto.stock) > 0;

            // SELECCIONAR PRODUCTO

            const checkbox = document.createElement("input");

            checkbox.type = "checkbox";

            checkbox.checked =
                disponible && producto.seleccionado;

            checkbox.disabled =
                !disponible || procesando;

            checkbox.setAttribute(
                "aria-label",
                `Seleccionar ${producto.nombre}`
            );

            checkbox.addEventListener("change", () => {

                producto.seleccionado = checkbox.checked;

                guardarCarrito();

                actualizarResumen();
            });

            // IMAGEN DEL PRODUCTO

            const imagenContenedor =
                crearImagenProducto(producto);

            // DATOS DEL PRODUCTO

            const datos = crearElemento(
                "div",
                "datos-producto"
            );

            const nombre = crearElemento(
                "h3",
                "",
                producto.nombre
            );

            const presentacion = crearElemento(
                "p",
                "presentacion",
                producto.presentacion || "Producto agrícola"
            );

            const precioUnitario = crearElemento(
                "p",
                "precio-unitario",
                `${soles(producto.precio)} por unidad`
            );

            const disponibilidad = crearElemento(
                "p",
                "presentacion",
                !inventarioDisponible
                    ? "Stock pendiente de verificar"
                    : disponible
                        ? `Stock disponible: ${producto.stock}`
                        : "Sin stock disponible"
            );

            // CONTROL DE CANTIDADES

            const control = crearElemento(
                "div",
                "control-cantidad"
            );

            const disminuir = crearElemento(
                "button",
                "",
                "−"
            );

            disminuir.type = "button";

            disminuir.disabled =
                procesando ||
                !disponible ||
                producto.cantidad <= 1;

            disminuir.setAttribute(
                "aria-label",
                "Disminuir cantidad"
            );

            const cantidad = document.createElement("input");

            cantidad.type = "number";

            cantidad.min = 1;

            cantidad.max = producto.stock || 1;

            cantidad.step = 1;

            cantidad.value = producto.cantidad;

            cantidad.disabled =
                !disponible || procesando;

            cantidad.setAttribute(
                "aria-label",
                "Cantidad del producto"
            );

            const aumentar = crearElemento(
                "button",
                "",
                "+"
            );

            aumentar.type = "button";

            aumentar.disabled =
                procesando ||
                !disponible ||
                producto.cantidad >= producto.stock;

            aumentar.setAttribute(
                "aria-label",
                "Aumentar cantidad"
            );

            disminuir.addEventListener("click", () => {

                cambiarCantidad(
                    producto.id,
                    producto.cantidad - 1
                );
            });

            aumentar.addEventListener("click", () => {

                cambiarCantidad(
                    producto.id,
                    producto.cantidad + 1
                );
            });

            cantidad.addEventListener("change", () => {

                cambiarCantidad(
                    producto.id,
                    cantidad.value
                );
            });

            cantidad.addEventListener("keydown", evento => {

                if (evento.key === "Enter") {

                    evento.preventDefault();

                    cantidad.blur();
                }
            });

            control.append(
                disminuir,
                cantidad,
                aumentar
            );

            datos.append(
                nombre,
                presentacion,
                precioUnitario,
                disponibilidad,
                control
            );

            // ELIMINAR PRODUCTO Y SUBTOTAL

            const acciones = crearElemento(
                "div",
                "acciones-producto"
            );

            const eliminar = crearElemento(
                "button",
                "eliminar-producto"
            );

            eliminar.type = "button";

            eliminar.disabled = procesando;

            eliminar.title = "Eliminar producto";

            eliminar.setAttribute(
                "aria-label",
                `Eliminar ${producto.nombre}`
            );

            eliminar.appendChild(
                crearIcono("fa-regular fa-trash-can")
            );

            eliminar.addEventListener("click", () => {

                eliminarProducto(producto.id);
            });

            const subtotal = crearElemento(
                "strong",
                "subtotal-producto",
                soles(calcularTotal([producto]))
            );

            acciones.append(
                eliminar,
                subtotal
            );

            tarjeta.append(
                checkbox,
                imagenContenedor,
                datos,
                acciones
            );

            listaCarrito.appendChild(tarjeta);

        });

        actualizarResumen();
    }

    // ======================================
    // MODIFICAR CANTIDADES
    // ======================================

    function cambiarCantidad(id, nuevaCantidad) {

        if (procesando || !inventarioDisponible) {

            return;
        }

        const producto = carrito.find(
            item => String(item.id) === String(id)
        );

        if (!producto) {

            return;
        }

        const stock = Number(producto.stock) || 0;

        if (stock <= 0) {

            alert("Este producto no tiene stock disponible.");

            return;
        }

        let cantidad = Math.floor(
            Number(nuevaCantidad)
        );

        if (!Number.isFinite(cantidad) || cantidad < 1) {

            cantidad = 1;
        }

        if (cantidad > stock) {

            cantidad = stock;

            alert(
                `Solo hay ${stock} unidades disponibles.`
            );
        }

        producto.cantidad = cantidad;

        guardarCarrito();

        mostrarCarrito();
    }

    // ======================================
    // ELIMINAR PRODUCTO
    // ======================================

    function eliminarProducto(id) {

        if (procesando) {

            return;
        }

        carrito = carrito.filter(
            producto => String(producto.id) !== String(id)
        );

        guardarCarrito();

        mostrarCarrito();
    }

    // ======================================
    // SELECCIONAR TODOS LOS PRODUCTOS
    // ======================================

    seleccionarTodos.addEventListener("change", () => {

        if (procesando || !inventarioDisponible) {

            return;
        }

        carrito.forEach(producto => {

            producto.seleccionado =
                seleccionarTodos.checked &&
                Number(producto.stock) > 0;
        });

        guardarCarrito();

        mostrarCarrito();
    });

    // ======================================
    // OBTENER PRODUCTOS SELECCIONADOS
    // ======================================

    function obtenerSeleccionados() {

        return carrito.filter(
            producto =>
                producto.seleccionado &&
                Number(producto.stock) > 0 &&
                producto.cantidad <= producto.stock
        );
    }

    // ======================================
    // ACTUALIZAR RESUMEN DE COMPRA
    // ======================================

    function actualizarResumen() {

        const seleccionados = obtenerSeleccionados();

        const cantidad = seleccionados.reduce(
            (total, producto) =>
                total + Number(producto.cantidad),
            0
        );

        const total = calcularTotal(seleccionados);

        const cantidadTotal = carrito.reduce(
            (suma, producto) =>
                suma + Number(producto.cantidad),
            0
        );

        cantidadSeleccionada.textContent = cantidad;

        totalCompra.textContent = soles(total);

        contadorCarrito.textContent = cantidadTotal;

        continuarCompra.textContent = procesando
            ? "Verificando pedido..."
            : `Continuar compra (${cantidad})`;

        continuarCompra.disabled =
            cantidad === 0 ||
            !inventarioDisponible ||
            procesando;

        const disponibles = carrito.filter(
            producto => Number(producto.stock) > 0
        );

        seleccionarTodos.checked =
            inventarioDisponible &&
            disponibles.length > 0 &&
            disponibles.every(
                producto => producto.seleccionado
            );

        seleccionarTodos.indeterminate =
            inventarioDisponible &&
            seleccionados.length > 0 &&
            seleccionados.length < disponibles.length;

        seleccionarTodos.disabled =
            disponibles.length === 0 ||
            !inventarioDisponible ||
            procesando;
    }

    // ======================================
    // CONTINUAR A METODOS DE PAGO
    // ======================================

    continuarCompra.addEventListener("click", async () => {

        if (procesando) {

            return;
        }

        if (!sessionStorage.getItem("tokenCliente")) {

            alert("Debes iniciar sesión para continuar.");

            window.location.href = "acceso.html";

            return;
        }

        if (obtenerSeleccionados().length === 0) {

            alert("Selecciona los productos que deseas comprar.");

            return;
        }

        procesando = true;

        mostrarCarrito();

        try {

            const estadoAnterior = JSON.stringify(
                obtenerSeleccionados().map(p => ({
                    id: p.id,
                    precio: p.precio,
                    cantidad: p.cantidad
                }))
            );

            await actualizarDesdeBackend();

            if (!inventarioDisponible) {

                alert("No se pudo verificar el inventario.");

                return;
            }

            const seleccionados = obtenerSeleccionados();

            if (seleccionados.length === 0) {

                alert("Los productos seleccionados no están disponibles.");

                return;
            }

            const estadoActual = JSON.stringify(
                seleccionados.map(p => ({
                    id: p.id,
                    precio: p.precio,
                    cantidad: p.cantidad
                }))
            );

            if (estadoAnterior !== estadoActual) {

                alert(
                    "El precio o stock cambió. Revisa nuevamente tu pedido."
                );

                return;
            }

            const pedido = {

                productos: seleccionados.map(producto => ({

                    id: producto.id,

                    nombre: producto.nombre,

                    presentacion: producto.presentacion,

                    precio: producto.precio,

                    cantidad: producto.cantidad,

                    imagen: producto.imagen,

                    subtotal: calcularTotal([producto])

                })),

                cantidad: seleccionados.reduce(
                    (total, producto) =>
                        total + producto.cantidad,
                    0
                ),

                subtotal: calcularTotal(seleccionados),

                envio: 0,

                total: calcularTotal(seleccionados),

                moneda: "PEN",

                estado: "PENDIENTE",

                fecha: new Date().toISOString()
            };

            sessionStorage.setItem(
                "pedidoLBT",
                JSON.stringify(pedido)
            );

            window.location.href = "metodo-pago.html";

        } catch (error) {

            console.error(
                "Error preparando pedido:",
                error
            );

            alert("No se pudo preparar el pedido.");

        } finally {

            procesando = false;

            mostrarCarrito();
        }
    });

    // ======================================
    // SINCRONIZAR CARRITO ENTRE PESTAÑAS
    // ======================================

    window.addEventListener("storage", async evento => {

        if (
            evento.key === "carritoLBT" &&
            !procesando
        ) {

            carrito = obtenerCarrito();

            await actualizarDesdeBackend();

            mostrarCarrito();
        }
    });

    // ======================================
    // INICIALIZAR CARRITO
    // ======================================

    continuarCompra.disabled = true;

    await actualizarDesdeBackend();

    mostrarCarrito();

    if (!inventarioDisponible && carrito.length > 0) {

        alert(
            "No se pudo consultar el stock. " +
            "Verifica que el backend esté ejecutándose."
        );
    }

});
