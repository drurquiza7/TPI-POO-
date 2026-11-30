// Pantalla de inicio: muestra cuantos articulos estan en stock minimo

document.addEventListener("DOMContentLoaded", function () {
    ejecutar(async function () {
        const articulos = await api("GET", "/api/articulos/stock-minimo");
        const parrafo = document.getElementById("resumen-stock");
        if (articulos.length === 0) {
            parrafo.textContent = "No hay artículos en stock mínimo.";
        } else {
            parrafo.textContent = "Hay " + articulos.length + " artículo(s) con stock menor o igual al mínimo. "
                + "Ver el reporte en la pantalla de Artículos.";
        }
    });
});
