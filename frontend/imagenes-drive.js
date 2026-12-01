
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".imagen-drive").forEach(imagen => {
    const enlace = imagen.dataset.drive;

    if (!enlace) return;

    const coincidencia = enlace.match(/\/file\/d\/([^/?#]+)/);

    if (coincidencia) {
      const id = coincidencia[1];

      imagen.src =
        `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`;
    } else {
      imagen.src = enlace;
    }

    imagen.addEventListener("error", () => {
      console.error("No se pudo cargar el logotipo:", enlace);
    });
  });
});
