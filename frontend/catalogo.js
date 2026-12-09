
/* ==========================================
   LA BUENA TIERRA
   CATALOGO DE PRODUCTOS
   CONEXION NEON + IMAGENES GOOGLE DRIVE
========================================== */

const API_CATALOGO = "https://backend-la-buena-tierra.onrender.com/api";

document.addEventListener("DOMContentLoaded", async () => {

    // ======================================
    // ELEMENTOS DEL HTML
    // ======================================

    const $ = id => document.getElementById(id);

    const contenido = $("contenido");
    const saludo = $("saludoCliente");

    const buscador = $("buscarProducto");
    const filtroPresentacion = $("filtroPresentacion");
    const aplicarFiltros = $("aplicarFiltros");

    const listaProductos = $("listaProductos");
    const totalProductos = $("totalProductos");
    const mensajeCatalogo = $("mensajeCatalogo");

    const modal = $("modalProducto");
    const cerrarModal = $("cerrarModal");
    const imagenModal = $("imagenModal");

    const tituloModal = $("tituloModal");
    const categoriaModal = $("categoriaModal");
    const presentacionModal = $("presentacionModal");
    const descripcionModal = $("descripcionModal");
    const precioModal = $("precioModal");
    const stockModal = $("stockModal");

    const ampliarImagen = $("ampliarImagen");
    const visorImagen = $("visorImagen");
    const imagenAmpliada = $("imagenAmpliada");
    const cerrarVisor = $("cerrarVisor");

    const agregarCarrito = $("agregarCarrito");
    const contadorCarrito = $("contadorCarrito");

    let productos = [];
    let productoSeleccionado = null;

    // ======================================
    // FUNCIONES AUXILIARES
    // ======================================

    function texto(valor, defecto = "") {
        return valor == null ? defecto : String(valor);
    }

    function normalizar(valor) {
        return texto(valor)
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    }

    function precioSoles(valor) {
        const numero = Number(valor);

        return Number.isFinite(numero)
            ? new Intl.NumberFormat("es-PE", {
                style: "currency",
                currency: "PEN"
            }).format(numero)
            : "Precio no disponible";
    }

    function crearElemento(etiqueta, clase, contenidoTexto) {
        const elemento = document.createElement(etiqueta);

        if (clase) {
            elemento.className = clase;
        }

        if (contenidoTexto !== undefined) {
            elemento.textContent = contenidoTexto;
        }

        return elemento;
    }

    function mostrarMensaje(mensaje) {
        if (mensajeCatalogo) {
            mensajeCatalogo.textContent = mensaje;
        }
    }

    // ======================================
    // CONVERTIR ENLACES GOOGLE DRIVE
    // ======================================

    function enlaceImagen(enlace) {

        if (typeof enlace !== "string" || !enlace.trim()) {
            return "";
        }

        const valor = enlace.trim();

        const archivo = valor.match(
            /\/file\/d\/([^/?#]+)/
        );

        const alternativo = valor.match(
            /[?&]id=([^&#]+)/
        );

        const id = archivo?.[1] || alternativo?.[1];

        if (id) {
            return (
                "https://drive.google.com/thumbnail?id=" +
                encodeURIComponent(id) +
                "&sz=w1600"
            );
        }

        try {
            const url = new URL(valor);

            return ["http:", "https:"].includes(url.protocol)
                ? url.href
                : "";
        } catch {
            return "";
        }
    }

    // ======================================
    // NOMBRES ALTERNATIVOS DE PRODUCTOS
    // ======================================

    const aliasProductos = {
        "glofijmax": "glofixmax",
        "glofixmax": "glofijmax"
    };

    function nombresEquivalentes(nombre1, nombre2) {

        const a = normalizar(nombre1);
        const b = normalizar(nombre2);

        if (!a || !b) {
            return false;
        }

        if (a === b) {
            return true;
        }

        return aliasProductos[a] === b ||
               aliasProductos[b] === a;
    }

    // ======================================
    // LEER IMAGENES DESDE CATALOGO.HTML
    // ======================================

    function obtenerImagenesHTML() {

        const porId = new Map();
        const porNombre = new Map();

        const elementos = document.querySelectorAll(
            "#imagenesProductos img"
        );

        elementos.forEach(elemento => {

            const id = texto(elemento.dataset.id).trim();

            const nombre = normalizar(
                elemento.dataset.producto
            );

            const enlace = elemento.dataset.drive || "";

            const url = enlaceImagen(enlace);

            if (!url) {
                return;
            }

            if (id) {
                porId.set(id, url);
            }

            if (nombre) {
                porNombre.set(nombre, url);
            }
        });

        return { porId, porNombre };
    }

    const imagenesHTML = obtenerImagenesHTML();

    console.log(
        "Imagenes por ID:",
        imagenesHTML.porId.size
    );

    console.log(
        "Imagenes por nombre:",
        imagenesHTML.porNombre.size
    );

    // ======================================
    // BUSCAR IMAGEN DE CADA PRODUCTO
    // ======================================

    function imagenDelProducto(producto) {

        const id = texto(producto.id).trim();
        const nombre = normalizar(producto.nombre);

        // PRIORIDAD 1: ID DEL PRODUCTO

        if (id && imagenesHTML.porId.has(id)) {
            return imagenesHTML.porId.get(id);
        }

        // PRIORIDAD 2: NOMBRE EXACTO NORMALIZADO

        if (imagenesHTML.porNombre.has(nombre)) {
            return imagenesHTML.porNombre.get(nombre);
        }

        // PRIORIDAD 3: NOMBRES ALTERNATIVOS

        for (const [nombreHTML, url] of
            imagenesHTML.porNombre.entries()) {

            if (nombresEquivalentes(nombre, nombreHTML)) {
                return url;
            }
        }

        // PRIORIDAD 4: IMAGEN DESDE LA API

        const imagenAPI =
            producto.imagenUrl ||
            producto.imagen ||
            producto.urlImagen ||
            "";

        return enlaceImagen(imagenAPI);
    }

    // ======================================
    // CREAR IMAGEN DEL PRODUCTO
    // ======================================

    function imagenProducto(producto, clase) {

        const contenedor = crearElemento("div", clase);

        const url = imagenDelProducto(producto);

        if (!url) {

            contenedor.appendChild(
                crearElemento(
                    "span",
                    "sin-imagen",
                    "Imagen próximamente"
                )
            );

            return contenedor;
        }

        const img = document.createElement("img");

        img.src = url;

        img.alt = texto(
            producto.nombre,
            "Producto agrícola"
        );

        img.loading = "lazy";

        img.onerror = () => {

            console.warn(
                "No se pudo cargar la imagen:",
                producto.nombre,
                url
            );

            contenedor.replaceChildren(
                crearElemento(
                    "span",
                    "sin-imagen",
                    "Imagen próximamente"
                )
            );
        };

        contenedor.appendChild(img);

        return contenedor;
    }

    // ======================================
    // SESION DEL CLIENTE
    // ======================================

    const token = sessionStorage.getItem("tokenCliente");

    let usuario = {};

    try {
        usuario = JSON.parse(
            sessionStorage.getItem("usuario") || "{}"
        );
    } catch {
        usuario = {};
    }

    // El catálogo puede consultarse sin iniciar sesión.

    if (contenido) {
        contenido.hidden = false;
    }

    if (saludo) {

        saludo.textContent = token
            ? "Bienvenido, " +
              texto(usuario.nombres, "Cliente")
            : "Explora nuestros productos agrícolas";
    }

    if (token) {

        try {

            const respuesta = await fetch(
                `${API_CATALOGO}/clientes/perfil`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (respuesta.ok) {

                const cliente = await respuesta.json();

                if (saludo) {
                    saludo.textContent =
                        "Bienvenido, " +
                        texto(cliente.nombres, "Cliente");
                }

            } else if (
                respuesta.status === 401 ||
                respuesta.status === 403
            ) {

                sessionStorage.removeItem("tokenCliente");
                sessionStorage.removeItem("usuario");

                if (saludo) {
                    saludo.textContent =
                        "Explora nuestros productos agrícolas";
                }
            }

        } catch (error) {

            console.warn(
                "No se pudo consultar el perfil:",
                error
            );
        }
    }

    // ======================================
    // FILTRO DE PRESENTACION
    // ======================================

    function cargarOpcionesFiltros() {

        if (!filtroPresentacion) {
            return;
        }

        const presentaciones = [
            ...new Set(
                productos
                    .map(p => texto(p.presentacion).trim())
                    .filter(Boolean)
            )
        ].sort((a, b) => a.localeCompare(b, "es"));

        filtroPresentacion.replaceChildren(
            new Option("Todas", "")
        );

        presentaciones.forEach(valor => {
            filtroPresentacion.add(
                new Option(valor, valor)
            );
        });
    }

    // ======================================
    // MOSTRAR PRODUCTOS
    // ======================================

    function mostrarProductos(lista) {

        if (!listaProductos || !totalProductos) {
            return;
        }

        listaProductos.replaceChildren();

        totalProductos.textContent =
            `${lista.length} productos encontrados`;

        if (!lista.length) {

            mostrarMensaje(
                "No se encontraron productos con esos filtros."
            );

            return;
        }

        mostrarMensaje("");

        lista.forEach(producto => {

            const tarjeta = crearElemento(
                "article",
                "tarjeta-producto"
            );

            const imagen = imagenProducto(
                producto,
                "imagen-producto"
            );

            const nombre = crearElemento(
                "h3",
                "nombre-producto",
                texto(producto.nombre, "Sin nombre")
            );

            const presentacion = crearElemento(
                "p",
                "presentacion-producto",
                "Presentación: " +
                texto(
                    producto.presentacion,
                    "No especificada"
                )
            );

            const precio = crearElemento(
                "p",
                "precio-producto",
                precioSoles(producto.precio)
            );

            const acciones = crearElemento(
                "div",
                "acciones-producto"
            );

            const boton = crearElemento(
    "button",
    "boton-informacion",
    "Comprar"
);

            boton.type = "button";

            boton.addEventListener("click", () => {
    productoSeleccionado = producto;
    agregarCarrito.click();
});

            acciones.appendChild(boton);

            tarjeta.append(
                imagen,
                nombre,
                presentacion,
                precio,
                acciones
            );

            listaProductos.appendChild(tarjeta);
        });
    }

    // ======================================
    // BUSCAR Y FILTRAR PRODUCTOS
    // ======================================

    function filtrarProductos() {

        const busqueda = normalizar(
            buscador?.value || ""
        );

        const presentacion = normalizar(
            filtroPresentacion?.value || ""
        );

        const filtrados = productos.filter(producto => {

            const coincideBusqueda = [
                producto.nombre,
                producto.categoria,
                producto.descripcion
            ].some(valor =>
                normalizar(valor).includes(busqueda)
            );

            const coincidePresentacion =
                !presentacion ||
                normalizar(producto.presentacion) ===
                presentacion;

            return coincideBusqueda &&
                   coincidePresentacion;
        });

        mostrarProductos(filtrados);
    }

    aplicarFiltros?.addEventListener(
        "click",
        filtrarProductos
    );

    buscador?.addEventListener(
        "input",
        filtrarProductos
    );

    // ======================================
    // INFORMACION DEL PRODUCTO
    // ======================================

    function abrirInformacion(producto) {

        if (!modal) {
            return;
        }

        productoSeleccionado = producto;

        if (tituloModal) {
            tituloModal.textContent = texto(
                producto.nombre,
                "Producto"
            );
        }

        if (categoriaModal) {
            categoriaModal.textContent =
                "Categoría: " +
                texto(
                    producto.categoria,
                    "No especificada"
                );
        }

        if (presentacionModal) {
            presentacionModal.textContent =
                "Presentación: " +
                texto(
                    producto.presentacion,
                    "No especificada"
                );
        }

        if (descripcionModal) {
            descripcionModal.textContent =
                "Descripción: " +
                texto(
                    producto.descripcion,
                    "No disponible"
                );
        }

        if (precioModal) {
            precioModal.textContent =
                "Precio: " +
                precioSoles(producto.precio);
        }

        const stock = Number(producto.stock || 0);

        if (stockModal) {
            stockModal.textContent = stock > 0
                ? `Disponibles: ${stock}`
                : "Sin stock disponible";
        }

        const url = imagenDelProducto(producto);

        if (imagenModal) {

            imagenModal.onerror = null;

            if (url) {

                imagenModal.src = url;
                imagenModal.hidden = false;

                if (ampliarImagen) {
                    ampliarImagen.hidden = false;
                }

                imagenModal.onerror = () => {

                    imagenModal.hidden = true;

                    if (ampliarImagen) {
                        ampliarImagen.hidden = true;
                    }
                };

            } else {

                imagenModal.removeAttribute("src");
                imagenModal.hidden = true;

                if (ampliarImagen) {
                    ampliarImagen.hidden = true;
                }
            }
        }

        if (agregarCarrito) {
            agregarCarrito.disabled = stock <= 0;
        }

        modal.hidden = false;

        document.body.style.overflow = "hidden";
    }

    function ocultarInformacion() {

        if (modal) {
            modal.hidden = true;
        }

        document.body.style.overflow = "";
    }

    cerrarModal?.addEventListener(
        "click",
        ocultarInformacion
    );

    modal?.addEventListener("click", evento => {

        if (evento.target === modal) {
            ocultarInformacion();
        }
    });

    // ======================================
    // AMPLIAR IMAGEN
    // ======================================

    ampliarImagen?.addEventListener("click", () => {

        if (!productoSeleccionado || !visorImagen ||
            !imagenAmpliada) {
            return;
        }

        const url = imagenDelProducto(
            productoSeleccionado
        );

        if (!url) {
            return;
        }

        imagenAmpliada.src = url;

        imagenAmpliada.alt = texto(
            productoSeleccionado.nombre,
            "Imagen del producto"
        );

        visorImagen.hidden = false;
    });

    cerrarVisor?.addEventListener("click", () => {

        if (visorImagen) {
            visorImagen.hidden = true;
        }
    });

    visorImagen?.addEventListener("click", evento => {

        if (evento.target === visorImagen) {
            visorImagen.hidden = true;
        }
    });

    document.addEventListener("keydown", evento => {

        if (evento.key !== "Escape") {
            return;
        }

        if (visorImagen && !visorImagen.hidden) {
            visorImagen.hidden = true;

        } else if (modal && !modal.hidden) {
            ocultarInformacion();
        }
    });

    // ======================================
    // CARRITO DE COMPRAS
    // ======================================

    function obtenerCarrito() {

        try {

            const datos = JSON.parse(
                localStorage.getItem("carritoLBT") || "[]"
            );

            return Array.isArray(datos) ? datos : [];

        } catch {
            return [];
        }
    }

    function actualizarContador() {

        const cantidad = obtenerCarrito().reduce(
            (total, item) =>
                total + Number(item.cantidad || 0),
            0
        );

        if (contadorCarrito) {
            contadorCarrito.textContent = cantidad;
        }
    }

    agregarCarrito?.addEventListener("click", () => {

        if (!productoSeleccionado) {
            return;
        }

        if (!sessionStorage.getItem("tokenCliente")) {

            alert(
                "Inicia sesión para agregar productos."
            );

            window.location.href = "acceso.html";

            return;
        }

        const stock = Number(
            productoSeleccionado.stock || 0
        );

        if (stock <= 0) {

            alert(
                "Este producto no tiene stock disponible."
            );

            return;
        }

        const carrito = obtenerCarrito();

        const existente = carrito.find(
            item =>
                Number(item.id) ===
                Number(productoSeleccionado.id)
        );

        if (existente) {

            if (existente.cantidad >= stock) {

                alert(
                    "No puedes agregar más unidades que el stock disponible."
                );

                return;
            }

            existente.cantidad++;

        } else {

            carrito.push({

                id: productoSeleccionado.id,

                nombre: productoSeleccionado.nombre,

                precio: Number(
                    productoSeleccionado.precio
                ),

                cantidad: 1,

                imagen: imagenDelProducto(
                    productoSeleccionado
                )
            });
        }

        localStorage.setItem(
            "carritoLBT",
            JSON.stringify(carrito)
        );

        actualizarContador();

        ocultarInformacion();

        window.location.href = "carrito.html";
    });

    // ======================================
    // CARGAR PRODUCTOS DESDE NEON
    // ======================================

    async function cargarProductos() {

        if (totalProductos) {
            totalProductos.textContent =
                "Cargando productos...";
        }

        mostrarMensaje("");

        try {

            const tokenActual = sessionStorage.getItem(
                "tokenCliente"
            );

            const headers = {
                Accept: "application/json"
            };

            if (tokenActual) {

                headers.Authorization =
                    `Bearer ${tokenActual}`;
            }

            const respuesta = await fetch(
                `${API_CATALOGO}/productos`,
                {
                    method: "GET",
                    headers
                }
            );

            if (!respuesta.ok) {

                throw new Error(
                    `HTTP ${respuesta.status}`
                );
            }

            const datos = await respuesta.json();

            if (!Array.isArray(datos)) {

                throw new Error(
                    "La respuesta no es una lista de productos."
                );
            }

            productos = datos.filter(
                producto => producto.activo !== false
            );

            console.log(
                "Productos recibidos de Neon:",
                productos.length
            );

            // DIAGNOSTICO DE IMAGENES

            productos.forEach(producto => {

                const url = imagenDelProducto(producto);

                if (!url) {

                    console.warn(
                        "Producto sin imagen configurada:",
                        producto.id,
                        producto.nombre
                    );
                }
            });

            cargarOpcionesFiltros();

            mostrarProductos(productos);

        } catch (error) {

            console.error(
                "Error cargando productos:",
                error
            );

            if (totalProductos) {
                totalProductos.textContent =
                    "No se pudieron cargar los productos";
            }

            listaProductos?.replaceChildren();

            mostrarMensaje(
                "No se pudo conectar con el catálogo. " +
                "Verifica Quarkus, la API y CORS."
            );
        }
    }

    // ======================================
    // INICIALIZAR CATALOGO
    // ======================================

    actualizarContador();

    await cargarProductos();

});
