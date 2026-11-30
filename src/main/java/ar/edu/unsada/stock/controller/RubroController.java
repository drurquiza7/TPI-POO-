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

import ar.edu.unsada.stock.model.Rubro;
import ar.edu.unsada.stock.service.RubroService;

/**
 * Controlador fino: solo recibe el pedido del navegador y llama al service.
 * Como cuerpo del pedido se usa la misma entidad (sin DTOs).
 */
@RestController
@RequestMapping("/api/rubros")
public class RubroController {

    private final RubroService rubroService;

    public RubroController(RubroService rubroService) {
        this.rubroService = rubroService;
    }

    /** Lista todos, o filtra por nombre si viene el parametro. */
    @GetMapping
    public List<Rubro> listar(@RequestParam(name = "nombre", required = false) String nombre) {
        if (nombre == null || nombre.isBlank()) {
            return rubroService.listar();
        }
        return rubroService.buscarPorNombre(nombre);
    }

    @GetMapping("/{codigo}")
    public Rubro buscarPorCodigo(@PathVariable("codigo") String codigo) {
        return rubroService.buscarPorCodigo(codigo);
    }

    @PostMapping
    public Rubro alta(@RequestBody Rubro rubro) {
        return rubroService.alta(rubro.getCodigo(), rubro.getNombre(), rubro.getDescripcion());
    }

    @PutMapping("/{codigo}")
    public Rubro modificar(@PathVariable("codigo") String codigo, @RequestBody Rubro rubro) {
        return rubroService.modificar(codigo, rubro.getNombre(), rubro.getDescripcion());
    }

    @DeleteMapping("/{codigo}")
    public void baja(@PathVariable("codigo") String codigo) {
        rubroService.baja(codigo);
    }
}
