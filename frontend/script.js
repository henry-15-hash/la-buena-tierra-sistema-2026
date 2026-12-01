
// AGRÍCOLA LA BUENA TIERRA
// FRONTEND - PÁGINA PRINCIPAL

document.addEventListener("DOMContentLoaded", () => {

  // =====================================
  // 1. IMÁGENES DESDE GOOGLE DRIVE
  // =====================================

  function obtenerEnlaceImagen(enlace) {
    if (!enlace || !enlace.trim()) return "";

    enlace = enlace.trim();

    let coincidencia = enlace.match(/\/file\/d\/([^/?#]+)/);

    if (!coincidencia) {
      coincidencia = enlace.match(/[?&]id=([^&#]+)/);
    }

    if (coincidencia) {
      const id = coincidencia[1];

      return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`;
    }

    return enlace;
  }

  const imagenes = document.querySelectorAll(".imagen-drive");

  imagenes.forEach(imagen => {

    const enlaceDrive = imagen.dataset.drive;

    if (!enlaceDrive) {
      imagen.removeAttribute("src");
      return;
    }

    imagen.src = obtenerEnlaceImagen(enlaceDrive);

    imagen.loading = imagen.classList.contains("imagen-hero")
      ? "eager"
      : "lazy";

    imagen.addEventListener("error", () => {
      console.warn("No se pudo cargar la imagen:", enlaceDrive);
      imagen.removeAttribute("src");
    });

  });

  document.querySelectorAll(".marca, .footer-marca")
    .forEach(contenedor => {

      const logo = contenedor.querySelector("img");
      const texto = contenedor.querySelector(".logo-alternativo");

      if (logo && texto) {

        const enlace = logo.dataset.drive;

        if (enlace) {

          texto.hidden = true;

          logo.addEventListener("error", () => {
            texto.hidden = false;
          });

        } else {

          logo.style.display = "none";
          texto.hidden = false;

        }
      }
    });


  // =====================================
  // 2. MENÚ Y NAVEGACIÓN PRINCIPAL
  // =====================================

  const botonMenu = document.getElementById("menuMovil");
  const navegacion = document.getElementById("navegacion");

  const destinos = {
    "inicio": "index.html",
    "promociones": "promociones.html",
    "consultas": "consultas.html",
    "ver productos": "catalogo.html"
  };

  if (botonMenu && navegacion) {

    botonMenu.addEventListener("click", () => {

      const abierto = navegacion.classList.toggle("abierta");

      botonMenu.setAttribute("aria-expanded", String(abierto));

      botonMenu.textContent = abierto ? "✕" : "☰";

    });

    navegacion.querySelectorAll("a").forEach(enlace => {

      const nombre = enlace.textContent.trim().toLowerCase();

      const destino = destinos[nombre];

      if (destino) {
        enlace.setAttribute("href", destino);
      }

      enlace.addEventListener("click", evento => {

        navegacion.classList.remove("abierta");

        botonMenu.setAttribute("aria-expanded", "false");

        botonMenu.textContent = "☰";

        if (destino) {

          evento.preventDefault();

          evento.stopImmediatePropagation();

          window.location.href = destino;

        }

      }, true);

    });

  }


  // =====================================
  // BOTÓN COMPRAR AHORA
  // =====================================

  document.querySelectorAll(".boton-principal")
    .forEach(boton => {

      boton.setAttribute("href", "catalogo.html");

      boton.addEventListener("click", evento => {

        evento.preventDefault();

        evento.stopImmediatePropagation();

        window.location.href = "catalogo.html";

      }, true);

    });


  // =====================================
  // 3. FILTRAR REGALOS
  // =====================================

  const pestanas = document.querySelectorAll(".pestana");

  const regalos = document.querySelectorAll(
    "#listaRegalos .producto-card"
  );

  const mensaje = document.getElementById("mensajeRegalos");

  pestanas.forEach(pestana => {

    pestana.addEventListener("click", () => {

      const filtro = pestana.dataset.filtro;

      let visibles = 0;

      pestanas.forEach(boton => {
        boton.classList.remove("activa");
      });

      pestana.classList.add("activa");

      regalos.forEach(regalo => {

        const mostrar = filtro === "todos" ||
                        regalo.dataset.estado === filtro;

        regalo.hidden = !mostrar;

        if (mostrar) visibles++;

      });

      if (mensaje) {
        mensaje.hidden = visibles > 0;
      }

    });

  });


  // =====================================
  // 4. PANEL DEL CARRITO
  // =====================================

  const abrirCarrito = document.getElementById("abrirCarrito");

  const carritoFlotante = document.getElementById("carritoFlotante");

  const panelCarrito = document.getElementById("panelCarrito");

  const cerrarCarrito = document.getElementById("cerrarCarrito");

  const fondoModal = document.getElementById("fondoModal");

  const continuar = document.getElementById("continuarComprando");


  function mostrarCarrito() {

    if (!fondoModal || !panelCarrito) return;

    fondoModal.hidden = false;

    panelCarrito.classList.add("abierto");

    panelCarrito.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

  }


  function ocultarCarrito() {

    if (!fondoModal || !panelCarrito) return;

    fondoModal.hidden = true;

    panelCarrito.classList.remove("abierto");

    panelCarrito.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

  }


  if (abrirCarrito) {

    abrirCarrito.addEventListener("click", mostrarCarrito);

  }


  if (carritoFlotante) {

    carritoFlotante.addEventListener("click", mostrarCarrito);

  }


  if (cerrarCarrito) {

    cerrarCarrito.addEventListener("click", ocultarCarrito);

  }


  if (fondoModal) {

    fondoModal.addEventListener("click", ocultarCarrito);

  }


  if (continuar) {

    continuar.addEventListener("click", () => {

      ocultarCarrito();

      window.location.href = "catalogo.html";

    });

  }


  document.addEventListener("keydown", evento => {

    if (evento.key === "Escape") {

      ocultarCarrito();

    }

  });


  // =====================================
  // 5. CUENTA DE USUARIO
  // =====================================

  const botonUsuario = document.getElementById("abrirUsuario");

  if (botonUsuario) {

    botonUsuario.addEventListener("click", () => {

      window.location.href = "perfil.html";

    });

  }


  console.log("La Buena Tierra - Frontend inicializado correctamente");

});




// =====================================
// 6. FUNCIONALIDAD VER MÁS - EMPRESAS
// =====================================

document.addEventListener("DOMContentLoaded", function () {

  const empresas = {

    coragro: {

      nombre: "Corporación Agrícola Coragro",

      descripcion: "Empresa dedicada a la formulación y elaboración de productos Agrícolas ubicada en la cuidad de Chiclayo. ",

      imagen: ""

    },

    campesino: {

      nombre: "El Buen Campesino",

      descripcion: "Empresa comercializadora y distribuidora ubicada en el distrito de Tucume.",

      imagen: ""

    },

    sembrador: {

      nombre: "El Buen Sembrador",

      descripcion: "Empresa distribuidora en productos agrícolas ubicada en la Cuidad de Jaen.",

      imagen: ""

    }

  };


  const detalle = document.getElementById("detalleEmpresa");

  const titulo = document.getElementById("tituloEmpresa");

  const descripcion = document.getElementById("descripcionEmpresa");

  const imagen = document.getElementById("imagenEmpresa");

  const cerrar = document.getElementById("cerrarEmpresa");


  if (!detalle || !titulo || !descripcion || !imagen || !cerrar) {

    console.error("Faltan elementos HTML de la sección empresas.");

    return;

  }


  document.querySelectorAll(".ver-mas-empresa")
    .forEach(boton => {

      boton.addEventListener("click", function () {

        const empresa = empresas[this.dataset.empresa];

        if (!empresa) return;

        titulo.textContent = empresa.nombre;

        descripcion.textContent = empresa.descripcion;

        if (empresa.imagen) {

          const match = empresa.imagen.match(/\/file\/d\/([^/?#]+)/);

          imagen.src = match
            ? `https://drive.google.com/thumbnail?id=${match[1]}&sz=w1000`
            : empresa.imagen;

          imagen.style.display = "block";

        } else {

          imagen.removeAttribute("src");

          imagen.style.display = "none";

        }

        detalle.hidden = false;

        detalle.scrollIntoView({

          behavior: "smooth",

          block: "nearest"

        });

      });

    });


  cerrar.addEventListener("click", function () {

    detalle.hidden = true;

  });

});
