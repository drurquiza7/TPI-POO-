// =====================================================
//  Pantalla de Facturacion: alta con renglones que se
//  pueden agregar y quitar, modificacion, baja, listado
//  e impresion en papel
// =====================================================

// Renglones de la factura que se esta armando (todavia no se mandaron al servidor)
let renglones = [];
let articulos = [];

// null = factura nueva; con valor = se esta modificando esa factura
let codigoEnEdicion = null;

// Al modificar: cantidades que ya tenia la factura, para calcular el stock disponible
let cantidadesOriginales = {};

// ----------------- Armado de la factura -----------------

function mostrarRenglones() {
    llenarTabla("tabla-renglones", renglones,
        function (r) {
            return [r.codigo, r.descripcion, r.cantidad, formatoPesos(r.precio), formatoPesos(r.cantidad * r.precio)];
        },
        function (r) {
            return [crearBoton("Quitar", function () { quitarRenglon(r.codigo); }, "peligro")];
        });

    let total = 0;
    renglones.forEach(function (r) { total += r.cantidad * r.precio; });
    document.getElementById("total-factura").textContent = formatoPesos(total);
}

function agregarRenglon() {
    ocultarMensaje();
    const codigo = valor("renglon-articulo");
    const cantidad = entero("renglon-cantidad");

    if (cantidad <= 0) {
        mostrarMensaje("La cantidad debe ser mayor a cero.", "error");
        return;
    }
    const yaCargado = renglones.some(function (r) { return r.codigo === codigo; });
    if (yaCargado) {
        mostrarMensaje("Ese artículo ya está cargado. Quítelo y vuelva a agregarlo para cambiar la cantidad.", "error");
        return;
    }

    // El precio se toma del articulo, igual que en el servidor
    const articulo = articulos.find(function (a) { return a.codigo === codigo; });
    renglones.push({
        codigo: codigo,
        descripcion: articulo.descripcion,
        cantidad: cantidad,
        precio: Number(articulo.precioUnitario)
    });
    ponerValor("renglon-cantidad", "");
    mostrarRenglones();

    // Aviso temprano: el control definitivo lo hace el servidor al confirmar
    const disponible = articulo.stockActual + (cantidadesOriginales[codigo] || 0);
    if (cantidad > disponible) {
        mostrarMensaje("Atención: hay " + disponible + " unidades de " + codigo
            + ". Si confirma así, la factura va a ser rechazada.", "error");
    }
}

function quitarRenglon(codigo) {
    renglones = renglones.filter(function (r) { return r.codigo !== codigo; });
    mostrarRenglones();
}

/**
 * Confirma el alta o la modificacion.
 * imprimirAhora = true: se imprime en papel en el momento.
 * imprimirAhora = false: queda guardada como PENDIENTE para imprimir despues.
 */
function confirmarFactura(imprimirAhora) {
    ejecutar(async function () {
        if (renglones.length === 0) {
            throw new Error("Cargue al menos un artículo.");
        }
        const total = document.getElementById("total-factura").textContent;
        if (!confirm("¿Confirma la factura por " + total + "?")) {
            return;
        }

        // Misma forma que la entidad Factura; el articulo va solo con su codigo
        const factura = {
            codigo: valor("codigo"),
            numeroFactura: valor("numero"),
            cliente: { codigo: valor("cliente") },
            fechaEmision: valor("fecha"),
            detalles: renglones.map(function (r) {
                return { articulo: { codigo: r.codigo }, cantidad: r.cantidad };
            })
        };

        let guardada;
        if (codigoEnEdicion === null) {
            guardada = await api("POST", "/api/facturas", factura);
            mostrarMensaje("Factura " + guardada.numeroFactura + " emitida por "
                + formatoPesos(guardada.total) + ". Stock actualizado.", "ok");
        } else {
            guardada = await api("PUT", "/api/facturas/" + encodeURIComponent(codigoEnEdicion), factura);
            mostrarMensaje("Factura " + guardada.numeroFactura + " modificada. Nuevo total: "
                + formatoPesos(guardada.total) + ". Stock ajustado.", "ok");
        }

        limpiarFactura();
        await cargarArticulos();

        if (imprimirAhora) {
            await imprimirFactura(guardada.codigo, false);
        } else {
            mostrarMensaje("Factura " + guardada.numeroFactura + " guardada como PENDIENTE DE IMPRESIÓN.", "ok");
        }
        listarFacturas(false);
    });
}

function limpiarFactura() {
    renglones = [];
    codigoEnEdicion = null;
    cantidadesOriginales = {};
    ponerValor("codigo", "");
    ponerValor("numero", "");
    ponerValor("fecha", hoy());
    document.getElementById("codigo").readOnly = false;
    document.getElementById("cliente").disabled = false;
    document.getElementById("titulo-formulario").textContent = "Nueva factura";
    document.getElementById("boton-imprimir").textContent = "Confirmar e imprimir";
    document.getElementById("boton-pendiente").textContent = "Confirmar y guardar pendiente";
    document.getElementById("aviso-modificacion").classList.add("oculto");
    mostrarRenglones();
}

// ----------------- Modificacion y baja -----------------

// Carga la factura en el formulario de arriba para modificarla
function editarFactura(f) {
    limpiarFactura();
    codigoEnEdicion = f.codigo;
    ponerValor("codigo", f.codigo);
    ponerValor("numero", f.numeroFactura);
    ponerValor("cliente", f.cliente.codigo);
    ponerValor("fecha", f.fechaEmision);

    // Se muestra el precio actual del articulo, que es el que va a usar el servidor
    f.detalles.forEach(function (d) {
        renglones.push({
            codigo: d.articulo.codigo,
            descripcion: d.articulo.descripcion,
            cantidad: d.cantidad,
            precio: Number(d.articulo.precioUnitario)
        });
        cantidadesOriginales[d.articulo.codigo] = d.cantidad;
    });

    // El cliente y el codigo no se cambian (el service no lo permite)
    document.getElementById("codigo").readOnly = true;
    document.getElementById("cliente").disabled = true;
    document.getElementById("titulo-formulario").textContent = "Modificar factura " + f.numeroFactura;
    document.getElementById("boton-imprimir").textContent = "Guardar e imprimir";
    document.getElementById("boton-pendiente").textContent = "Guardar y dejar pendiente";
    document.getElementById("aviso-modificacion").classList.remove("oculto");
    mostrarRenglones();
    ocultarMensaje();
    window.scrollTo(0, 0);
}

function eliminarFactura(f) {
    if (!confirm("¿Eliminar la factura " + f.numeroFactura + "? Se devuelve el stock de sus artículos.")) {
        return;
    }
    ejecutar(async function () {
        await api("DELETE", "/api/facturas/" + encodeURIComponent(f.codigo));
        mostrarMensaje("Factura " + f.numeroFactura + " eliminada. El stock fue devuelto.", "ok");
        await cargarArticulos();
        listarFacturas(false);
    });
}

// ----------------- Impresion -----------------

/**
 * Muestra el comprobante, abre el dialogo de impresion del navegador
 * y despues marca la factura como IMPRESA en la base.
 * yaImpresa = true: es una reimpresion, no se vuelve a marcar.
 */
async function imprimirFactura(codigo, yaImpresa) {
    const comprobante = await api("GET", "/api/facturas/" + encodeURIComponent(codigo) + "/comprobante");
    document.getElementById("texto-comprobante").textContent = comprobante.texto;
    document.getElementById("comprobante").classList.remove("oculto");

    // Pequena pausa para que el navegador dibuje el comprobante antes de imprimir
    await new Promise(function (resolver) { setTimeout(resolver, 200); });
    window.print();

    if (yaImpresa) {
        return;
    }
    if (confirm("¿La factura se imprimió correctamente? Se va a marcar como IMPRESA.")) {
        await api("POST", "/api/facturas/" + encodeURIComponent(codigo) + "/impresion");
        mostrarMensaje("Factura marcada como IMPRESA.", "ok");
    } else {
        mostrarMensaje("La factura queda PENDIENTE DE IMPRESIÓN.", "ok");
    }
}

function cerrarComprobante() {
    document.getElementById("comprobante").classList.add("oculto");
}

// ----------------- Listado -----------------

function crearEstado(impresa) {
    const etiqueta = document.createElement("span");
    etiqueta.className = "estado " + (impresa ? "estado-impresa" : "estado-pendiente");
    etiqueta.textContent = impresa ? "IMPRESA" : "PENDIENTE";
    return etiqueta;
}

// Cada factura se muestra con su cabecera, estado, renglones y botones
function mostrarFacturas(facturas) {
    const contenedor = document.getElementById("listado-facturas");
    contenedor.innerHTML = "";

    if (facturas.length === 0) {
        contenedor.textContent = "No hay facturas para mostrar.";
        return;
    }

    let totalGeneral = 0;
    facturas.forEach(function (f, indice) {
        totalGeneral += Number(f.total);

        const titulo = document.createElement("h4");
        titulo.textContent = "Factura " + f.numeroFactura + " (" + f.codigo + ") - " + f.fechaEmision
            + " - " + f.cliente.apellido + ", " + f.cliente.nombre + " - Total " + formatoPesos(f.total) + " ";
        titulo.appendChild(crearEstado(f.impresa));
        contenedor.appendChild(titulo);

        const tabla = document.createElement("table");
        tabla.innerHTML = "<thead><tr><th>Código</th><th>Descripción</th><th class='numero'>Cantidad</th>"
            + "<th class='numero'>Precio unitario</th><th class='numero'>Subtotal</th></tr></thead>";
        const cuerpo = document.createElement("tbody");
        cuerpo.id = "renglones-factura-" + indice;
        tabla.appendChild(cuerpo);
        contenedor.appendChild(tabla);

        llenarTabla(cuerpo.id, f.detalles, function (d) {
            return [d.articulo.codigo, d.articulo.descripcion, d.cantidad,
                formatoPesos(d.precioUnitario), formatoPesos(d.subtotal)];
        });

        const acciones = document.createElement("p");
        if (f.impresa) {
            acciones.appendChild(crearBoton("Reimprimir", function () {
                ejecutar(function () { return imprimirFactura(f.codigo, true); });
            }, "secundario"));
        } else {
            acciones.appendChild(crearBoton("Imprimir", function () {
                ejecutar(async function () {
                    await imprimirFactura(f.codigo, false);
                    listarFacturas(false);
                });
            }, "exito"));
        }
        acciones.appendChild(crearBoton("Modificar", function () { editarFactura(f); }));
        acciones.appendChild(crearBoton("Eliminar", function () { eliminarFactura(f); }, "peligro"));
        contenedor.appendChild(acciones);
    });

    const resumen = document.createElement("p");
    resumen.className = "total";
    resumen.textContent = "Facturas: " + facturas.length + " - Importe total: " + formatoPesos(totalGeneral);
    contenedor.appendChild(resumen);
}

function listarFacturas(soloPendientes) {
    ejecutar(async function () {
        const url = soloPendientes ? "/api/facturas?pendientes=true" : "/api/facturas";
        mostrarFacturas(await api("GET", url));
    });
}

// ----------------- Carga inicial -----------------

async function cargarArticulos() {
    articulos = await api("GET", "/api/articulos");
    llenarSelect("renglon-articulo", articulos, function (a) {
        return a.codigo + " - " + a.descripcion + " (stock " + a.stockActual + ", " + formatoPesos(a.precioUnitario) + ")";
    });
}

document.addEventListener("DOMContentLoaded", function () {
    ponerValor("fecha", hoy());
    mostrarRenglones();
    ejecutar(async function () {
        const clientes = await api("GET", "/api/clientes");
        llenarSelect("cliente", clientes, function (c) { return c.codigo + " - " + c.apellido + ", " + c.nombre; });
        await cargarArticulos();
        listarFacturas(false);
    });
});
