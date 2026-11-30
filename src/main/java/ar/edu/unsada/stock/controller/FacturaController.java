package ar.edu.unsada.stock.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import ar.edu.unsada.stock.model.Factura;
import ar.edu.unsada.stock.service.FacturaService;

@RestController
@RequestMapping("/api/facturas")
public class FacturaController {

    private final FacturaService facturaService;

    public FacturaController(FacturaService facturaService) {
        this.facturaService = facturaService;
    }

    /** Lista todas, o solo las pendientes de impresion con ?pendientes=true */
    @GetMapping
    public List<Factura> listar(@RequestParam(name = "pendientes", defaultValue = "false") boolean pendientes) {
        if (pendientes) {
            return facturaService.listarPendientesDeImpresion();
        }
        return facturaService.listar();
    }

    @GetMapping("/{codigo}")
    public Factura buscarPorCodigo(@PathVariable("codigo") String codigo) {
        return facturaService.buscarPorCodigo(codigo);
    }

    /** Texto del comprobante (el mismo que usa la consola) para imprimirlo en papel. */
    @GetMapping("/{codigo}/comprobante")
    public Map<String, String> comprobante(@PathVariable("codigo") String codigo) {
        Factura factura = facturaService.buscarPorCodigo(codigo);
        return Map.of("texto", facturaService.generarComprobante(factura));
    }

    /**
     * Emite la factura y descuenta el stock. El precio lo pone el service. Cuerpo de ejemplo:
     * {"codigo":"F001","numeroFactura":"0001-00000001","cliente":{"codigo":"CLI001"},
     *  "fechaEmision":"2026-11-30","detalles":[{"articulo":{"codigo":"ART001"},"cantidad":2}]}
     */
    @PostMapping
    public Factura registrar(@RequestBody Factura factura) {
        String codigoCliente = factura.getCliente() == null ? null : factura.getCliente().getCodigo();
        return facturaService.registrar(factura.getCodigo(), factura.getNumeroFactura(), codigoCliente,
                factura.getFechaEmision(), factura.getDetalles());
    }

    /** Cambia numero, fecha y renglones; el service ajusta la diferencia de stock. */
    @PutMapping("/{codigo}")
    public Factura modificar(@PathVariable("codigo") String codigo, @RequestBody Factura factura) {
        return facturaService.modificar(codigo, factura.getNumeroFactura(),
                factura.getFechaEmision(), factura.getDetalles());
    }

    /** Baja de la factura: devuelve el stock de todos sus renglones. */
    @DeleteMapping("/{codigo}")
    public void baja(@PathVariable("codigo") String codigo) {
        facturaService.anularOBorrar(codigo);
    }

    /** Se llama despues de imprimir en papel: deja la factura como IMPRESA. */
    @PostMapping("/{codigo}/impresion")
    public Factura marcarComoImpresa(@PathVariable("codigo") String codigo) {
        return facturaService.marcarComoImpresa(codigo);
    }
}
