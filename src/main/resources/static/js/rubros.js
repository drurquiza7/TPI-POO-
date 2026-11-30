// =====================================================
//  Pantalla de Rubros: ABM, busqueda y listado
// =====================================================

// null = alta de un rubro nuevo; con valor = se esta modificando ese rubro
let codigoEnEdicion = null;

function mostrarRubros(rubros) {
    llenarTabla("tabla-rubros", rubros,
        function (r) {
            return [r.codigo, r.nombre, r.descripcion];
        },
        function (r) {
            return [
                crearBoton("Editar", function () { editarRubro(r); }),
                crearBoton("Eliminar", function () { eliminarRubro(r); }, "peligro")
            ];
        });
}

function listarRubros() {
    ejecutar(async function () {
        mostrarRubros(await api("GET", "/api/rubros"));
    });
}

function buscarRubros() {
    ejecutar(async function () {
        const texto = valor("texto-busqueda");
        if (texto === "") {
            throw new Error("Ingrese un texto para buscar");
        }
        if (valor("tipo-busqueda") === "codigo") {
            const rubro = await api("GET", "/api/rubros/" + encodeURIComponent(texto));
            mostrarRubros([rubro]);
        } else {
            mostrarRubros(await api("GET", "/api/rubros?nombre=" + encodeURIComponent(texto)));
        }
    });
}

function guardarRubro() {
    ejecutar(async function () {
        const rubro = {
            codigo: valor("codigo"),
            nombre: valor("nombre"),
            descripcion: valor("descripcion")
        };
        if (codigoEnEdicion === null) {
            const creado = await api("POST", "/api/rubros", rubro);
            mostrarMensaje("Rubro " + creado.codigo + " creado.", "ok");
        } else {
            await api("PUT", "/api/rubros/" + encodeURIComponent(codigoEnEdicion), rubro);
            mostrarMensaje("Rubro " + codigoEnEdicion + " modificado.", "ok");
        }
        limpiarFormulario();
        listarRubros();
    });
}

// Pasa los datos de la fila al formulario; el codigo no se puede cambiar
function editarRubro(r) {
    codigoEnEdicion = r.codigo;
    ponerValor("codigo", r.codigo);
    ponerValor("nombre", r.nombre);
    ponerValor("descripcion", r.descripcion);
    document.getElementById("codigo").readOnly = true;
    document.getElementById("titulo-formulario").textContent = "Modificar rubro " + r.codigo;
    ocultarMensaje();
    window.scrollTo(0, 0);
}

function eliminarRubro(r) {
    if (!confirm("¿Eliminar el rubro " + r.codigo + " - " + r.nombre + "?")) {
        return;
    }
    ejecutar(async function () {
        await api("DELETE", "/api/rubros/" + encodeURIComponent(r.codigo));
        mostrarMensaje("Rubro " + r.codigo + " eliminado.", "ok");
        listarRubros();
    });
}

function limpiarFormulario() {
    codigoEnEdicion = null;
    ["codigo", "nombre", "descripcion"].forEach(function (id) { ponerValor(id, ""); });
    document.getElementById("codigo").readOnly = false;
    document.getElementById("titulo-formulario").textContent = "Nuevo rubro";
}

document.addEventListener("DOMContentLoaded", listarRubros);
