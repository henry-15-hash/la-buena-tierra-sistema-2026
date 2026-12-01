
document.addEventListener("DOMContentLoaded", () => {
  const enlaces = document.querySelectorAll('a[href="#productos"]');

  const aviso = document.createElement("div");
  aviso.className = "aviso-acceso";
  aviso.setAttribute("role", "status");
  aviso.textContent =
    "Necesitas registrarte o iniciar sesión para ver los productos.";

  document.body.appendChild(aviso);

  let temporizador;

  enlaces.forEach(enlace => {
    enlace.addEventListener("click", evento => {
      evento.preventDefault();
      clearTimeout(temporizador);

      const token = sessionStorage.getItem("tokenCliente");

      if (token) {
        window.location.href = "catalogo.html";
        return;
      }

      aviso.classList.add("visible");

      temporizador = setTimeout(() => {
        window.location.href = "acceso.html";
      }, 1800);
    });
  });
});
