package ar.edu.unsada.stock.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import ar.edu.unsada.stock.model.CompraProveedor;
import ar.edu.unsada.stock.service.CompraService;

@RestController
@RequestMapping("/api/compras")
public class CompraController {

    private final CompraService compraService;

    public CompraController(CompraService compraService) {
        this.compraService = compraService;
    }

    /**
     * Lista todas las compras, o las de un rango si vienen las dos fechas.
     * Ejemplo: GET /api/compras?desde=2026-11-01&hasta=2026-11-30
     */
    @GetMapping
    public List<CompraProveedor> listar(
            @RequestParam(name = "desde", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(name = "hasta", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        if (desde == null && hasta == null) {
            return compraService.listar();
        }
        // Si falta una de las dos, el service avisa con NegocioException
        return compraService.listarPorFechas(desde, hasta);
    }

    @GetMapping("/{codigo}")
    public CompraProveedor buscarPorCodigo(@PathVariable("codigo") String codigo) {
        return compraService.buscarPorCodigo(codigo);
    }

    /**
     * Registra la compra y aumenta el stock. Cuerpo de ejemplo:
     * {"codigo":"C001","proveedor":{"codigo":"PROV01"},"fechaCompra":"2026-11-30",
     *  "detalles":[{"articulo":{"codigo":"ART001"},"cantidad":10,"costoUnitario":30000}]}
     */
    @PostMapping
    public CompraProveedor registrar(@RequestBody CompraProveedor compra) {
        String codigoProveedor = compra.getProveedor() == null ? null : compra.getProveedor().getCodigo();
        return compraService.registrar(compra.getCodigo(), codigoProveedor,
                compra.getFechaCompra(), compra.getDetalles());
    }
}
