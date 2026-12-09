/* LA BUENA TIERRA - PERFIL DEL CLIENTE */

document.addEventListener("DOMContentLoaded", () => {

    const API = "https://backend-la-buena-tierra.onrender.com/api";

    const PAGINA_LOGIN = "acceso.html";

    const token = sessionStorage.getItem("tokenCliente");

    // VERIFICAR SESION ACTIVA

    if (!token) {

        window.location.replace(PAGINA_LOGIN);

        return;
    }

    // MOSTRAR DATOS DEL CLIENTE

    function mostrarDatos(cliente) {

        const nombres = cliente.nombres || "";

        const apellidos = cliente.apellidos || "";

        document.getElementById("nombreCompleto").textContent =
            `${nombres} ${apellidos}`.trim() || "Cliente";

        document.getElementById("perfilNombres").textContent =
            nombres || "No registrado";

        document.getElementById("perfilApellidos").textContent =
            apellidos || "No registrado";

        document.getElementById("perfilCorreo").textContent =
            cliente.correo || "No registrado";

        document.getElementById("perfilTelefono").textContent =
            cliente.telefono || "No disponible";

        document.getElementById("perfilRol").textContent =
            cliente.rol === "ADMINISTRADOR"
                ? "Administrador"
                : "Cliente";

        document.getElementById("tipoCuenta").textContent =
            cliente.rol === "ADMINISTRADOR"
                ? "Administrador"
                : "Cliente registrado";
    }

    // RECUPERAR PERFIL DESDE JAVA Y NEON

    async function cargarPerfil() {

        try {

            const respuesta = await fetch(
                API + "/clientes/perfil",
                {
                    method: "GET",
                    headers: {
                        "Authorization": "Bearer " + token,
                        "Accept": "application/json"
                    },
                    cache: "no-store"
                }
            );

            if (
                respuesta.status === 401 ||
                respuesta.status === 403
            ) {

                eliminarSesion();

                window.location.replace(PAGINA_LOGIN);

                return;
            }

            if (!respuesta.ok) {

                throw new Error(
                    "No se pudo recuperar el perfil."
                );
            }

            const resultado = await respuesta.json();

            const cliente =
                resultado.cliente ||
                resultado.usuario ||
                resultado;

            mostrarDatos(cliente);

            sessionStorage.setItem(
                "usuario",
                JSON.stringify({
                    id: cliente.id,
                    nombres: cliente.nombres,
                    apellidos: cliente.apellidos,
                    correo: cliente.correo,
                    telefono: cliente.telefono,
                    rol: cliente.rol
                })
            );

        } catch (error) {

            console.error("Error del perfil:", error);

            document.getElementById("mensajePerfil").textContent =
                "No se pudo conectar con el servidor. Verifica que el backend esté ejecutándose.";

            try {

                const usuario = JSON.parse(
                    sessionStorage.getItem("usuario") || "{}"
                );

                mostrarDatos(usuario);

            } catch {

                document.getElementById("nombreCompleto").textContent =
                    "Perfil no disponible";
            }
        }
    }

    // ELIMINAR SESION LOCAL

    function eliminarSesion() {

        sessionStorage.removeItem("tokenCliente");

        sessionStorage.removeItem("usuario");

        sessionStorage.removeItem("compraPendiente");

        localStorage.removeItem("carritoLBT");

        sessionStorage.removeItem("carritoLBT");
    }

    // CERRAR SESION

    document.getElementById("cerrarSesion")
        .addEventListener("click", () => {

            const confirmar = window.confirm(
                "¿Estás seguro de que deseas cerrar sesión?"
            );

            if (!confirmar) return;

            eliminarSesion();

            window.location.replace(PAGINA_LOGIN);
        });

    // CONTADOR DEL CARRITO

    function actualizarContadorCarrito() {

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

            document.getElementById(
                "contadorCarrito"
            ).textContent = cantidad;

        } catch {

            document.getElementById(
                "contadorCarrito"
            ).textContent = "0";
        }
    }

    // EVITAR REGRESAR AL PERFIL SIN SESION

    window.addEventListener("pageshow", () => {

        if (!sessionStorage.getItem("tokenCliente")) {

            window.location.replace(PAGINA_LOGIN);
        }
    });

    actualizarContadorCarrito();

    cargarPerfil();

});