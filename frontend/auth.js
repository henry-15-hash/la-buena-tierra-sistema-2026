
/* LA BUENA TIERRA - AUTENTICACION */

const API = "https://backend-la-buena-tierra.onrender.com/api";

const login = document.getElementById("pantallaLogin");
const registro = document.getElementById("pantallaRegistro");
const mensaje = document.getElementById("mensajeSistema");

function mostrarMensaje(texto, esError = false) {
    mensaje.textContent = texto;
    mensaje.className = esError ? "error" : "";
    mensaje.hidden = false;
}

function limpiarMensaje() {
    mensaje.textContent = "";
    mensaje.hidden = true;
}

function cambiarPantalla(mostrarRegistro) {
    login.hidden = mostrarRegistro;
    registro.hidden = !mostrarRegistro;
    limpiarMensaje();
}

document.getElementById("mostrarRegistro")
    .addEventListener("click", () => cambiarPantalla(true));

document.getElementById("mostrarLogin")
    .addEventListener("click", () => cambiarPantalla(false));

async function enviarAPI(ruta, datos) {
    let respuesta;

    try {
        respuesta = await fetch(API + ruta, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(datos)
        });
    } catch (error) {
        console.error("Error de conexion:", error);

        throw new Error(
            "No se pudo conectar con el backend. Revisa la configuracion CORS y que Quarkus este ejecutandose."
        );
    }

    const resultado = await respuesta.json()
        .catch(() => ({}));

    if (!respuesta.ok) {
        throw new Error(
            resultado.mensaje ||
            "No se pudo completar la operacion. HTTP " +
            respuesta.status
        );
    }

    return resultado;
}

/* ==========================================
   REGISTRAR CLIENTE
========================================== */

document.getElementById("formRegistro")
    .addEventListener("submit", async (evento) => {

        evento.preventDefault();
        limpiarMensaje();

        const datos = {
            nombres: document.getElementById("nombres").value.trim(),
            apellidos: document.getElementById("apellidos").value.trim(),
            correo: document.getElementById("correo").value.trim().toLowerCase(),
            telefono: document.getElementById("telefono").value.trim(),
            password: document.getElementById("password").value
        };

        const confirmar = document.getElementById("confirmarPassword").value;

        if (datos.password !== confirmar) {
            mostrarMensaje("Las contraseñas no coinciden.", true);
            return;
        }

        const boton = document.getElementById("botonRegistro");
        boton.disabled = true;

        try {

            await enviarAPI("/clientes/registro", datos);

            document.getElementById("formRegistro").reset();

            cambiarPantalla(false);

            document.getElementById("loginCorreo").value = datos.correo;

            mostrarMensaje(
                "Registro exitoso. Ahora puedes iniciar sesion."
            );

        } catch (error) {

            mostrarMensaje(error.message, true);

        } finally {

            boton.disabled = false;
        }
    });

/* ==========================================
   INICIAR SESION
========================================== */

document.getElementById("formLogin")
    .addEventListener("submit", async (evento) => {

        evento.preventDefault();
        limpiarMensaje();

        const boton = document.getElementById("botonLogin");
        boton.disabled = true;

        try {

            const resultado = await enviarAPI("/clientes/login", {
                correo: document.getElementById("loginCorreo")
                    .value.trim().toLowerCase(),
                password: document.getElementById("loginPassword").value
            });

            if (!resultado.token) {
                throw new Error(
                    "El servidor no devolvio un token de autenticacion."
                );
            }

            sessionStorage.setItem(
                "tokenCliente",
                resultado.token
            );

            sessionStorage.setItem(
                "usuario",
                JSON.stringify({
                    id: resultado.id,
                    nombres: resultado.nombres,
                    apellidos: resultado.apellidos,
                    correo: resultado.correo,
                    rol: resultado.rol
                })
            );

            if (resultado.rol === "ADMINISTRADOR") {
                window.location.replace("admin.html");
            } else {
                window.location.replace("catalogo.html");
            }

        } catch (error) {

            mostrarMensaje(error.message, true);

        } finally {

            boton.disabled = false;
        }
    });
