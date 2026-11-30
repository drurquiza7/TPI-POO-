// =====================================================
//  Pantalla de Articulos: ABM, busqueda, listado,
//  actualizacion de stock y reporte de stock minimo
// =====================================================

let codigoEnEdicion = null;

function nombreProveedor(a) {
    return a.proveedor ? a.proveedor.razonSocial : "(sin proveedor)";
}

function mostrarArticulos(articulos) {
    llenarTabla("tabla-articulos", articulos,
        function (a) {
            return [a.codigo, a.descripcion, a.rubro.nombre, nombreProveedor(a),
                a.stockActual, a.stockMinimo, formatoPesos(a.precioUnitario)];
        },
        function (a) {
            return [
                crearBoton("Editar", function () { editarArticulo(a); }),
                crearBoton("Stock", function () { elegirParaStock(a); }, "secundario"),
                crearBoton("Eliminar", function () { eliminarArticulo(a); }, "peligro")
            ];
        },
        // Resalta en rojo los que estan en stock minimo
        function (a) {
            return a.stockActual <= a.stockMinimo ? "en-minimo" : "";
        });
}

function listarArticulos() {
    ejecutar(async function () {
        mostrarArticulos(await api("GET", "/api/articulos"));
    });
}

function buscarArticulos() {
    ejecutar(async function () {
        const texto = valor("texto-busqueda");
        if (texto === "") {
            throw new Error("Ingrese un texto para buscar");
        }
        if (valor("tipo-busqueda") === "codigo") {
            const articulo = await api("GET", "/api/articulos/" + encodeURIComponent(texto));
            mostrarArticulos([articulo]);
        } else {
            mostrarArticulos(await api("GET", "/api/articulos?descripcion=" + encodeURIComponent(texto)));
        }
    });
}

function cargarReporte() {
    ejecutar(async function () {
        const articulos = await api("GET", "/api/articulos/stock-minimo");
        llenarTabla("tabla-reporte", articulos, function (a) {
            // Unidades que faltan para volver a superar el minimo
            const faltan = a.stockMinimo - a.stockActual + 1;
            return [a.codigo, a.descripcion, a.stockActual, a.stockMinimo, faltan, nombreProveedor(a)];
        });
    });
}

// Recarga la tabla, el reporte y el selector de stock despues de cada cambio
async function refrescarTodo() {
    const articulos = await api("GET", "/api/articulos");
    mostrarArticulos(articulos);
    llenarSelect("stock-articulo", articulos, function (a) {
        return a.codigo + " - " + a.descripcion + " (stock " + a.stockActual + ")";
    });
    cargarReporte();
}

// Carga los selects de rubros y proveedores del formulario
async function cargarCombos() {
    const rubros = await api("GET", "/api/rubros");
    llenarSelect("rubro", rubros, function (r) { return r.codigo + " - " + r.nombre; });
    const proveedores = await api("GET", "/api/proveedores");
    llenarSelect("proveedor", proveedores, function (p) { return p.codigo + " - " + p.razonSocial; }, "(sin proveedor)");
}

function guardarArticulo() {
    ejecutar(async function () {
        const codigoProveedor = valor("proveedor");
        const articulo = {
            codigo: valor("codigo"),
            descripcion: valor("descripcion"),
            rubro: { codigo: valor("rubro") },
            proveedor: codigoProveedor === "" ? null : { codigo: codigoProveedor },
            stockActual: entero("stock-actual"),
            stockMinimo: entero("stock-minimo"),
            precioUnitario: importe("precio")
        };
        if (codigoEnEdicion === null) {
            const creado = await api("POST", "/api/articulos", articulo);
            mostrarMensaje("Artículo " + creado.codigo + " creado.", "ok");
        } else {
            await api("PUT", "/api/articulos/" + encodeURIComponent(codigoEnEdicion), articulo);
            mostrarMensaje("Artículo " + codigoEnEdicion + " modificado.", "ok");
        }
        limpiarFormulario();
        await refrescarTodo();
    });
}

function editarArticulo(a) {
    codigoEnEdicion = a.codigo;
    ponerValor("codigo", a.codigo);
    ponerValor("descripcion", a.descripcion);
    ponerValor("rubro", a.rubro.codigo);
    ponerValor("proveedor", a.proveedor ? a.proveedor.codigo : "");
    ponerValor("stock-actual", a.stockActual);
    ponerValor("stock-minimo", a.stockMinimo);
    ponerValor("precio", a.precioUnitario);
    document.getElementById("codigo").readOnly = true;
    document.getElementById("stock-actual").readOnly = true;
    document.getElementById("aviso-stock").classList.remove("oculto");
    document.getElementById("titulo-formulario").textContent = "Modificar artículo " + a.codigo;
    ocultarMensaje();
    window.scrollTo(0, 0);
}

function eliminarArticulo(a) {
    if (!confirm("¿Eliminar el artículo " + a.codigo + " - " + a.descripcion + "?")) {
        return;
    }
    ejecutar(async function () {
        await api("DELETE", "/api/articulos/" + encodeURIComponent(a.codigo));
        mostrarMensaje("Artículo " + a.codigo + " eliminado.", "ok");
        await refrescarTodo();
    });
}

function limpiarFormulario() {
    codigoEnEdicion = null;
    ["codigo", "descripcion", "precio"].forEach(function (id) { ponerValor(id, ""); });
    ponerValor("stock-actual", 0);
    ponerValor("stock-minimo", 0);
    ponerValor("proveedor", "");
    document.getElementById("rubro").selectedIndex = 0;
    document.getElementById("codigo").readOnly = false;
    document.getElementById("stock-actual").readOnly = false;
    document.getElementById("aviso-stock").classList.add("oculto");
    document.getElementById("titulo-formulario").textContent = "Nuevo artículo";
}

// ----------------- Stock -----------------

// Boton "Stock" de la tabla: elige el articulo en el selector de stock
function elegirParaStock(a) {
    ponerValor("stock-articulo", a.codigo);
    document.getElementById("stock-cantidad").focus();
}

function actualizarStock() {
    ejecutar(async function () {
        const codigo = valor("stock-articulo");
        const tipo = valor("stock-tipo");
        const cantidad = valor("stock-cantidad");
        if (cantidad === "") {
            throw new Error("Ingrese la cantidad");
        }
        // Si el stock queda en el minimo, el observador web genera la alerta
        const articulo = await api("POST", "/api/articulos/" + encodeURIComponent(codigo)
            + "/stock?tipo=" + tipo + "&cantidad=" + encodeURIComponent(cantidad));
        mostrarMensaje("Stock actualizado. Nuevo stock de " + articulo.codigo + ": " + articulo.stockActual, "ok");
        ponerValor("stock-cantidad", "");
        await refrescarTodo();
    });
}

document.addEventListener("DOMContentLoaded", function () {
    ejecutar(async function () {
        await cargarCombos();
        await refrescarTodo();
    });
});
