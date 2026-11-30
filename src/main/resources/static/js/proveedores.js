// =====================================================
//  Pantalla de Proveedores: ABM, busqueda y listado
// =====================================================

let codigoEnEdicion = null;

const CAMPOS = ["codigo", "cuit", "razon-social", "direccion", "telefono", "email"];

function mostrarProveedores(proveedores) {
    llenarTabla("tabla-proveedores", proveedores,
        function (p) {
            return [p.codigo, p.razonSocial, p.cuit, p.direccion, p.telefono, p.email];
        },
        function (p) {
            return [
                crearBoton("Editar", function () { editarProveedor(p); }),
                crearBoton("Eliminar", function () { eliminarProveedor(p); }, "peligro")
            ];
        });
}

function listarProveedores() {
    ejecutar(async function () {
        mostrarProveedores(await api("GET", "/api/proveedores"));
    });
}

function buscarProveedores() {
    ejecutar(async function () {
        const texto = valor("texto-busqueda");
        if (texto === "") {
            throw new Error("Ingrese un texto para buscar");
        }
        if (valor("tipo-busqueda") === "codigo") {
            const proveedor = await api("GET", "/api/proveedores/" + encodeURIComponent(texto));
            mostrarProveedores([proveedor]);
        } else {
            mostrarProveedores(await api("GET", "/api/proveedores?razonSocial=" + encodeURIComponent(texto)));
        }
    });
}

function guardarProveedor() {
    ejecutar(async function () {
        const proveedor = {
            codigo: valor("codigo"),
            cuit: valor("cuit"),
            razonSocial: valor("razon-social"),
            direccion: valor("direccion"),
            telefono: valor("telefono"),
            email: valor("email")
        };
        if (codigoEnEdicion === null) {
            const creado = await api("POST", "/api/proveedores", proveedor);
            mostrarMensaje("Proveedor " + creado.codigo + " creado.", "ok");
        } else {
            await api("PUT", "/api/proveedores/" + encodeURIComponent(codigoEnEdicion), proveedor);
            mostrarMensaje("Proveedor " + codigoEnEdicion + " modificado.", "ok");
        }
        limpiarFormulario();
        listarProveedores();
    });
}

function editarProveedor(p) {
    codigoEnEdicion = p.codigo;
    ponerValor("codigo", p.codigo);
    ponerValor("cuit", p.cuit);
    ponerValor("razon-social", p.razonSocial);
    ponerValor("direccion", p.direccion);
    ponerValor("telefono", p.telefono);
    ponerValor("email", p.email);
    document.getElementById("codigo").readOnly = true;
    document.getElementById("titulo-formulario").textContent = "Modificar proveedor " + p.codigo;
    ocultarMensaje();
    window.scrollTo(0, 0);
}

function eliminarProveedor(p) {
    if (!confirm("¿Eliminar el proveedor " + p.codigo + " - " + p.razonSocial + "?")) {
        return;
    }
    ejecutar(async function () {
        await api("DELETE", "/api/proveedores/" + encodeURIComponent(p.codigo));
        mostrarMensaje("Proveedor " + p.codigo + " eliminado.", "ok");
        listarProveedores();
    });
}

function limpiarFormulario() {
    codigoEnEdicion = null;
    CAMPOS.forEach(function (id) { ponerValor(id, ""); });
    document.getElementById("codigo").readOnly = false;
    document.getElementById("titulo-formulario").textContent = "Nuevo proveedor";
}

document.addEventListener("DOMContentLoaded", listarProveedores);
