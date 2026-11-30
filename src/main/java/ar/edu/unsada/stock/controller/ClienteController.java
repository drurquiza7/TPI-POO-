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

import ar.edu.unsada.stock.model.Cliente;
import ar.edu.unsada.stock.service.ClienteService;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private final ClienteService clienteService;

    public ClienteController(ClienteService clienteService) {
        this.clienteService = clienteService;
    }

    /** Lista todos, o busca por DNI o por apellido si viene alguno de los parametros. */
    @GetMapping
    public List<Cliente> listar(@RequestParam(name = "apellido", required = false) String apellido,
                                @RequestParam(name = "dni", required = false) String dni) {
        if (dni != null && !dni.isBlank()) {
            return List.of(clienteService.buscarPorDni(dni));
        }
        if (apellido != null && !apellido.isBlank()) {
            return clienteService.buscarPorApellido(apellido);
        }
        return clienteService.listar();
    }

    @GetMapping("/{codigo}")
    public Cliente buscarPorCodigo(@PathVariable("codigo") String codigo) {
        return clienteService.buscarPorCodigo(codigo);
    }

    @PostMapping
    public Cliente alta(@RequestBody Cliente c) {
        return clienteService.alta(c.getCodigo(), c.getApellido(), c.getNombre(), c.getDni(),
                c.getDireccion(), c.getTelefono(), c.getEmail());
    }

    @PutMapping("/{codigo}")
    public Cliente modificar(@PathVariable("codigo") String codigo, @RequestBody Cliente c) {
        return clienteService.modificar(codigo, c.getApellido(), c.getNombre(), c.getDni(),
                c.getDireccion(), c.getTelefono(), c.getEmail());
    }

    @DeleteMapping("/{codigo}")
    public void baja(@PathVariable("codigo") String codigo) {
        clienteService.baja(codigo);
    }
}
