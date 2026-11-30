// =====================================================
//  Funciones comunes a todas las pantallas
// =====================================================

/**
 * Hace un pedido al servidor y devuelve el JSON de la respuesta.
 * Si el servidor responde con error, lanza una excepcion con su mensaje.
 * Despues de cada operacion que modifica datos, revisa las alertas de stock.
 */
async function api(metodo, url, datos) {
    const opciones = { method: metodo, headers: {} };
    if (datos !== undefined) {
        opciones.headers["Content-Type"] = "application/json";
        opciones.body = JSON.stringify(datos);
    }

    let respuesta;
    try {
        respuesta = await fetch(url, opciones);
    } catch (e) {
        throw new Error("No se pudo conectar con el servidor. Esta corriendo el sistema?");
    }

    // Algunas respuestas vienen vacias (por ejemplo las bajas)
    const texto = await respuesta.text();
    let cuerpo = null;
    if (texto) {
        try {
            cuerpo = JSON.parse(texto);
        } catch (e) {
            cuerpo = texto;
        }
    }

    if (metodo !== "GET") {
        revisarAlertas();
    }

    if (!respuesta.ok) {
        const mensaje = cuerpo && cuerpo.error ? cuerpo.error : "Error del servidor (" + respuesta.status + ")";
        throw new Error(mensaje);
    }
    return cuerpo;
}

/**
 * Ejecuta una accion y, si falla, muestra el error en pantalla.
 * Evita repetir try/catch en cada boton.
 */
async function ejecutar(accion) {
    try {
        await accion();
    } catch (e) {
        mostrarMensaje(e.message, "error");
    }
}

// ----------------- Mensajes -----------------

function mostrarMensaje(texto, tipo) {
    const div = document.getElementById("mensaje");
    div.textContent = texto;
    div.className = "mensaje " + (tipo === "error" ? "mensaje-error" : "mensaje-ok");
    window.scrollTo(0, 0);
}

function ocultarMensaje() {
    document.getElementById("mensaje").className = "mensaje oculto";
}

// ----------------- Alertas de stock minimo (Observer) -----------------

// Pide al servidor las alertas que genero AlertaStockWeb y las agrega al cartel
async function revisarAlertas() {
    try {
        const respuesta = await fetch("/api/alertas");
        const alertas = await respuesta.json();
        if (alertas.length === 0) {
            return;
        }
        const lista = document.getElementById("lista-alertas");
        alertas.forEach(function (texto) {
            const item = document.createElement("li");
            item.textContent = texto;
            lista.appendChild(item);
        });
        document.getElementById("alertas").classList.remove("oculto");
    } catch (e) {
        // Si falla la consulta de alertas no se interrumpe la pantalla
    }
}

function cerrarAlertas() {
    document.getElementById("lista-alertas").innerHTML = "";
    document.getElementById("alertas").classList.add("oculto");
}

// ----------------- Tablas -----------------

/**
 * Llena el cuerpo de una tabla.
 * columnas: funcion que recibe un elemento y devuelve los valores de cada celda.
 * botones: funcion opcional que devuelve los botones de la ultima columna.
 * claseFila: funcion opcional que devuelve una clase CSS para resaltar la fila.
 * Se usa textContent para que ningun dato se interprete como HTML.
 */
function llenarTabla(idCuerpo, lista, columnas, botones, claseFila) {
    const cuerpo = document.getElementById(idCuerpo);
    cuerpo.innerHTML = "";

    if (lista.length === 0) {
        const fila = document.createElement("tr");
        const celda = document.createElement("td");
        celda.colSpan = 20;
        celda.textContent = "No hay datos para mostrar.";
        fila.appendChild(celda);
        cuerpo.appendChild(fila);
        return;
    }

    lista.forEach(function (elemento) {
        const fila = document.createElement("tr");
        if (claseFila) {
            fila.className = claseFila(elemento);
        }
        columnas(elemento).forEach(function (valor) {
            const celda = document.createElement("td");
            // Numeros e importes alineados a la derecha
            if (typeof valor === "number" || String(valor).startsWith("$ ")) {
                celda.className = "numero";
            }
            if (valor instanceof Node) {
                celda.appendChild(valor);
            } else {
                celda.textContent = valor === null || valor === undefined ? "" : valor;
            }
            fila.appendChild(celda);
        });
        if (botones) {
            const celda = document.createElement("td");
            botones(elemento).forEach(function (boton) {
                celda.appendChild(boton);
            });
            fila.appendChild(celda);
        }
        cuerpo.appendChild(fila);
    });
}

/** Crea un boton chico para las filas de las tablas. */
function crearBoton(texto, accion, clase) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.textContent = texto;
    boton.className = "chico " + (clase || "");
    boton.addEventListener("click", accion);
    return boton;
}

// ----------------- Formularios -----------------

/** Lee el valor de un campo por su id, sin espacios al principio ni al final. */
function valor(id) {
    return document.getElementById(id).value.trim();
}

function ponerValor(id, texto) {
    document.getElementById(id).value = texto === null || texto === undefined ? "" : texto;
}

/** Numero entero de un campo; si esta vacio devuelve 0 y el service lo valida. */
function entero(id) {
    const texto = valor(id);
    return texto === "" ? 0 : parseInt(texto, 10);
}

/** Importe de un campo; acepta coma o punto. Vacio devuelve null y el service lo rechaza. */
function importe(id) {
    const texto = valor(id).replace(",", ".");
    return texto === "" ? null : Number(texto);
}

/** Carga las opciones de un select a partir de una lista. */
function llenarSelect(idSelect, lista, textoOpcion, textoVacio) {
    const select = document.getElementById(idSelect);
    select.innerHTML = "";
    if (textoVacio !== undefined) {
        const opcion = document.createElement("option");
        opcion.value = "";
        opcion.textContent = textoVacio;
        select.appendChild(opcion);
    }
    lista.forEach(function (elemento) {
        const opcion = document.createElement("option");
        opcion.value = elemento.codigo;
        opcion.textContent = textoOpcion(elemento);
        select.appendChild(opcion);
    });
}

// ----------------- Formatos -----------------

/** 1234.5 -> "$ 1.234,50" */
function formatoPesos(numero) {
    if (numero === null || numero === undefined) {
        return "";
    }
    return "$ " + Number(numero).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Fecha de hoy en formato AAAA-MM-DD (la que usan los campos de tipo fecha). */
function hoy() {
    const fecha = new Date();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return fecha.getFullYear() + "-" + mes + "-" + dia;
}

// ----------------- Al cargar cualquier pantalla -----------------

document.addEventListener("DOMContentLoaded", function () {
    // Marca en el menu la pantalla actual
    const pagina = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".encabezado nav a").forEach(function (enlace) {
        if (enlace.getAttribute("href") === pagina) {
            enlace.classList.add("activo");
        }
    });
    revisarAlertas();
});
