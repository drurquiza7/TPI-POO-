package ar.edu.unsada.stock.observer;

import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import ar.edu.unsada.stock.model.Articulo;

/**
 * Patron Observer - segundo "Observador concreto".
 * Guarda las alertas en memoria hasta que el navegador las pide
 * (GET /api/alertas). Se agrego sin modificar ArticuloService:
 * Spring lo registra solo porque implementa ObservadorStock.
 */
@Component
public class AlertaStockWeb implements ObservadorStock {

    private final List<String> alertasPendientes = new ArrayList<>();

    // synchronized: el servidor web atiende cada pedido en un hilo distinto
    @Override
    public synchronized void stockMinimoAlcanzado(Articulo articulo) {
        String texto = articulo.getCodigo() + " - " + articulo.getDescripcion()
                + ": stock actual " + articulo.getStockActual()
                + " (minimo " + articulo.getStockMinimo() + ")";
        if (articulo.getProveedor() != null) {
            texto += ". Reponer con " + articulo.getProveedor().getRazonSocial();
        }
        alertasPendientes.add(texto);
    }

    /** Devuelve las alertas acumuladas y vacia la lista, asi cada alerta se muestra una sola vez. */
    public synchronized List<String> obtenerYLimpiar() {
        List<String> alertas = new ArrayList<>(alertasPendientes);
        alertasPendientes.clear();
        return alertas;
    }
}
