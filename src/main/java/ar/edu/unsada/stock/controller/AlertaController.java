package ar.edu.unsada.stock.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import ar.edu.unsada.stock.observer.AlertaStockWeb;

@RestController
@RequestMapping("/api/alertas")
public class AlertaController {

    private final AlertaStockWeb alertaStockWeb;

    public AlertaController(AlertaStockWeb alertaStockWeb) {
        this.alertaStockWeb = alertaStockWeb;
    }

    /** Alertas de stock minimo ocurridas desde la ultima consulta. */
    @GetMapping
    public List<String> obtenerAlertas() {
        return alertaStockWeb.obtenerYLimpiar();
    }
}
