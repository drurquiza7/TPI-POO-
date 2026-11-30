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

import ar.edu.unsada.stock.model.Proveedor;
import ar.edu.unsada.stock.service.ProveedorService;

@RestController
@RequestMapping("/api/proveedores")
public class ProveedorController {

    private final ProveedorService proveedorService;

    public ProveedorController(ProveedorService proveedorService) {
        this.proveedorService = proveedorService;
    }

    /** Lista todos, o filtra por razon social si viene el parametro. */
    @GetMapping
    public List<Proveedor> listar(@RequestParam(name = "razonSocial", required = false) String razonSocial) {
        if (razonSocial == null || razonSocial.isBlank()) {
            return proveedorService.listar();
        }
        return proveedorService.buscarPorRazonSocial(razonSocial);
    }

    @GetMapping("/{codigo}")
    public Proveedor buscarPorCodigo(@PathVariable("codigo") String codigo) {
        return proveedorService.buscarPorCodigo(codigo);
    }

    @PostMapping
    public Proveedor alta(@RequestBody Proveedor p) {
        return proveedorService.alta(p.getCodigo(), p.getCuit(), p.getRazonSocial(),
                p.getDireccion(), p.getTelefono(), p.getEmail());
    }

    @PutMapping("/{codigo}")
    public Proveedor modificar(@PathVariable("codigo") String codigo, @RequestBody Proveedor p) {
        return proveedorService.modificar(codigo, p.getCuit(), p.getRazonSocial(),
                p.getDireccion(), p.getTelefono(), p.getEmail());
    }

    @DeleteMapping("/{codigo}")
    public void baja(@PathVariable("codigo") String codigo) {
        proveedorService.baja(codigo);
    }
}
