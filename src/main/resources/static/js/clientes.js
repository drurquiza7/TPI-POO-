// =====================================================
//  Pantalla de Clientes: ABM, busqueda y listado
// =====================================================

let codigoEnEdicion = null;

const CAMPOS = ["codigo", "apellido", "nombre", "dni", "direccion", "telefono", "email"];

function mostrarClientes(clientes) {
    llenarTabla("tabla-clientes", clientes,
        function (c) {
            return [c.codigo, c.apellido + ", " + c.nombre, c.dni, c.direccion, c.telefono, c.email];
        },
        function (c) {
            return [
                crearBoton("Editar", function () { editarCliente(c); }),
                crearBoton("Eliminar", function () { eliminarCliente(c); }, "peligro")
            ];
        });
}

function listarClientes() {
    ejecutar(async function () {
        mostrarClientes(await api("GET", "/api/clientes"));
    });
}

function buscarClientes() {
    ejecutar(async function () {
        const texto = valor("texto-busqueda");
        if (texto === "") {
            throw new Error("Ingrese un texto para buscar");
        }
        const tipo = valor("tipo-busqueda");
        if (tipo === "codigo") {
            const cliente = await api("GET", "/api/clientes/" + encodeURIComponent(texto));
            mostrarClientes([cliente]);
        } else {
            // tipo es "apellido" o "dni", igual que el parametro que espera el servidor
            mostrarClientes(await api("GET", "/api/clientes?" + tipo + "=" + encodeURIComponent(texto)));
        }
    });
}

function guardarCliente() {
    ejecutar(async function () {
        const cliente = {
            codigo: valor("codigo"),
            apellido: valor("apellido"),
            nombre: valor("nombre"),
            dni: valor("dni"),
            direccion: valor("direccion"),
            telefono: valor("telefono"),
            email: valor("email")
        };
        if (codigoEnEdicion === null) {
            const creado = await api("POST", "/api/clientes", cliente);
            mostrarMensaje("Cliente " + creado.codigo + " creado.", "ok");
        } else {
            await api("PUT", "/api/clientes/" + encodeURIComponent(codigoEnEdicion), cliente);
            mostrarMensaje("Cliente " + codigoEnEdicion + " modificado.", "ok");
        }
        limpiarFormulario();
        listarClientes();
    });
}

function editarCliente(c) {
    codigoEnEdicion = c.codigo;
    CAMPOS.forEach(function (id) { ponerValor(id, c[id]); });
    document.getElementById("codigo").readOnly = true;
    document.getElementById("titulo-formulario").textContent = "Modificar cliente " + c.codigo;
    ocultarMensaje();
    window.scrollTo(0, 0);
}

function eliminarCliente(c) {
    if (!confirm("¿Eliminar el cliente " + c.codigo + " - " + c.apellido + ", " + c.nombre + "?")) {
        return;
    }
    ejecutar(async function () {
        await api("DELETE", "/api/clientes/" + encodeURIComponent(c.codigo));
        mostrarMensaje("Cliente " + c.codigo + " eliminado.", "ok");
        listarClientes();
    });
}

function limpiarFormulario() {
    codigoEnEdicion = null;
    CAMPOS.forEach(function (id) { ponerValor(id, ""); });
    document.getElementById("codigo").readOnly = false;
    document.getElementById("titulo-formulario").textContent = "Nuevo cliente";
}

document.addEventListener("DOMContentLoaded", listarClientes);
