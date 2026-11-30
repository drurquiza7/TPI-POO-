package ar.edu.unsada.stock.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import ar.edu.unsada.stock.exception.NegocioException;
import ar.edu.unsada.stock.model.Articulo;
import ar.edu.unsada.stock.service.ArticuloService;

@RestController
@RequestMapping("/api/articulos")
public class ArticuloController {

    private final ArticuloService articuloService;

    public ArticuloController(ArticuloService articuloService) {
        this.articuloService = articuloService;
    }

    /** Lista todos, o filtra por descripcion si viene el parametro. */
    @GetMapping
    public List<Articulo> listar(@RequestParam(name = "descripcion", required = false) String descripcion) {
        if (descripcion == null || descripcion.isBlank()) {
            return articuloService.listar();
        }
        return articuloService.buscarPorDescripcion(descripcion);
    }

    /** Reporte: articulos con stock actual menor o igual al minimo. */
    @GetMapping("/stock-minimo")
    public List<Articulo> listarEnStockMinimo() {
        return articuloService.listarConStockMinimoAlcanzado();
    }

    @GetMapping("/{codigo}")
    public Articulo buscarPorCodigo(@PathVariable("codigo") String codigo) {
        return articuloService.buscarPorCodigo(codigo);
    }

    // El navegador manda el rubro y el proveedor como {"codigo": "..."}
    @PostMapping
    public Articulo alta(@RequestBody Articulo articulo) {
        return articuloService.alta(articulo.getCodigo(), articulo.getDescripcion(),
                codigoRubro(articulo), codigoProveedor(articulo),
                articulo.getStockActual(), articulo.getStockMinimo(), articulo.getPrecioUnitario());
    }

    // El stock actual no se modifica aca: se usa el endpoint de stock
    @PutMapping("/{codigo}")
    public Articulo modificar(@PathVariable("codigo") String codigo, @RequestBody Articulo articulo) {
        return articuloService.modificar(codigo, articulo.getDescripcion(),
                codigoRubro(articulo), codigoProveedor(articulo),
                articulo.getStockMinimo(), articulo.getPrecioUnitario());
    }

    @DeleteMapping("/{codigo}")
    public void baja(@PathVariable("codigo") String codigo) {
        articuloService.baja(codigo);
    }

    /**
     * Actualizacion de stock. tipo: ingreso (suma), egreso (resta) o ajuste (fija el valor).
     * Ejemplo: POST /api/articulos/ART001/stock?tipo=ingreso&cantidad=10
     */
    @PostMapping("/{codigo}/stock")
    public Articulo actualizarStock(@PathVariable("codigo") String codigo,
                                    @RequestParam("tipo") String tipo,
                                    @RequestParam("cantidad") int cantidad) {
        return switch (tipo) {
            case "ingreso" -> articuloService.aumentarStock(codigo, cantidad);
            case "egreso" -> articuloService.descontarStock(codigo, cantidad);
            case "ajuste" -> articuloService.ajustarStock(codigo, cantidad);
            default -> throw new NegocioException("Tipo de movimiento invalido: " + tipo);
        };
    }

    private String codigoRubro(Articulo articulo) {
        return articulo.getRubro() == null ? null : articulo.getRubro().getCodigo();
    }

    // Sin proveedor se manda null y el service lo deja vacio
    private String codigoProveedor(Articulo articulo) {
        return articulo.getProveedor() == null ? null : articulo.getProveedor().getCodigo();
    }
}
