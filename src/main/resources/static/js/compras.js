// =====================================================
//  Pantalla de Compras: registro con varios renglones,
//  listado general y filtro por rango de fechas
// =====================================================

// Renglones de la compra que se esta armando (todavia no se mandaron al servidor)
let renglones = [];
let articulos = [];

// ----------------- Armado de la compra -----------------

function mostrarRenglones() {
    llenarTabla("tabla-renglones", renglones,
        function (r) {
            return [r.codigo, r.descripcion, r.cantidad, formatoPesos(r.costoUnitario),
                formatoPesos(r.cantidad * r.costoUnitario)];
        },
        function (r) {
            return [crearBoton("Quitar", function () { quitarRenglon(r.codigo); }, "peligro")];
        });

    let total = 0;
    renglones.forEach(function (r) { total += r.cantidad * r.costoUnitario; });
    document.getElementById("total-compra").textContent = formatoPesos(total);
}

function agregarRenglon() {
    ocultarMensaje();
    const codigo = valor("renglon-articulo");
    const cantidad = entero("renglon-cantidad");
    const costo = importe("renglon-costo");

    if (cantidad <= 0 || costo === null || costo <= 0) {
        mostrarMensaje("La cantidad y el costo deben ser mayores a cero.", "error");
        return;
    }
    const yaCargado = renglones.some(function (r) { return r.codigo === codigo; });
    if (yaCargado) {
        mostrarMensaje("Ese artículo ya está en la compra. Quítelo para cambiar la cantidad.", "error");
        return;
    }

    const articulo = articulos.find(function (a) { return a.codigo === codigo; });
    renglones.push({
        codigo: codigo,
        descripcion: articulo.descripcion,
        cantidad: cantidad,
        costoUnitario: costo
    });
    ponerValor("renglon-cantidad", "");
    ponerValor("renglon-costo", "");
    mostrarRenglones();
}

function quitarRenglon(codigo) {
    renglones = renglones.filter(function (r) { return r.codigo !== codigo; });
    mostrarRenglones();
}

function registrarCompra() {
    ejecutar(async function () {
        if (renglones.length === 0) {
            throw new Error("Cargue al menos un artículo.");
        }
        if (!confirm("¿Confirma la compra por " + document.getElementById("total-compra").textContent + "?")) {
            return;
        }
        // Misma forma que la entidad CompraProveedor; el articulo va solo con su codigo
        const compra = {
            codigo: valor("codigo"),
            proveedor: { codigo: valor("proveedor") },
            fechaCompra: valor("fecha"),
            detalles: renglones.map(function (r) {
                return { articulo: { codigo: r.codigo }, cantidad: r.cantidad, costoUnitario: r.costoUnitario };
            })
        };
        const registrada = await api("POST", "/api/compras", compra);
        mostrarMensaje("Compra " + registrada.codigo + " registrada por " + formatoPesos(registrada.total)
            + ". Stock actualizado.", "ok");
        limpiarCompra();
        await cargarArticulos();
        listarCompras();
    });
}

function limpiarCompra() {
    renglones = [];
    ponerValor("codigo", "");
    ponerValor("fecha", hoy());
    mostrarRenglones();
}

// ----------------- Listado -----------------

// Cada compra se muestra con su cabecera y una tabla con sus renglones
function mostrarCompras(compras) {
    const contenedor = document.getElementById("listado-compras");
    contenedor.innerHTML = "";

    if (compras.length === 0) {
        contenedor.textContent = "No hay compras para mostrar.";
        return;
    }

    let totalGeneral = 0;
    compras.forEach(function (compra, indice) {
        totalGeneral += Number(compra.total);

        const titulo = document.createElement("h4");
        titulo.textContent = "Compra " + compra.codigo + " - " + compra.fechaCompra
            + " - " + compra.proveedor.razonSocial + " - Total " + formatoPesos(compra.total);
        contenedor.appendChild(titulo);

        const tabla = document.createElement("table");
        tabla.innerHTML = "<thead><tr><th>Código</th><th>Descripción</th><th class='numero'>Cantidad</th>"
            + "<th class='numero'>Costo unitario</th><th class='numero'>Subtotal</th></tr></thead>";
        const cuerpo = document.createElement("tbody");
        cuerpo.id = "renglones-compra-" + indice;
        tabla.appendChild(cuerpo);
        contenedor.appendChild(tabla);

        llenarTabla(cuerpo.id, compra.detalles, function (d) {
            return [d.articulo.codigo, d.articulo.descripcion, d.cantidad,
                formatoPesos(d.costoUnitario), formatoPesos(d.subtotal)];
        });
    });

    const resumen = document.createElement("p");
    resumen.className = "total";
    resumen.textContent = "Compras: " + compras.length + " - Importe total: " + formatoPesos(totalGeneral);
    contenedor.appendChild(resumen);
}

function listarCompras() {
    ejecutar(async function () {
        mostrarCompras(await api("GET", "/api/compras"));
    });
}

function filtrarPorFechas() {
    ejecutar(async function () {
        const desde = valor("fecha-desde");
        const hasta = valor("fecha-hasta");
        if (desde === "" || hasta === "") {
            throw new Error("Complete las dos fechas del rango.");
        }
        mostrarCompras(await api("GET", "/api/compras?desde=" + desde + "&hasta=" + hasta));
    });
}

// ----------------- Carga inicial -----------------

async function cargarArticulos() {
    articulos = await api("GET", "/api/articulos");
    llenarSelect("renglon-articulo", articulos, function (a) {
        return a.codigo + " - " + a.descripcion + " (stock " + a.stockActual + ")";
    });
}

document.addEventListener("DOMContentLoaded", function () {
    ponerValor("fecha", hoy());
    mostrarRenglones();
    ejecutar(async function () {
        const proveedores = await api("GET", "/api/proveedores");
        llenarSelect("proveedor", proveedores, function (p) { return p.codigo + " - " + p.razonSocial; });
        await cargarArticulos();
        listarCompras();
    });
});
