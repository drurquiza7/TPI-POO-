# Sistema de Gestion de Stock - Mayorista de computacion

Trabajo Practico Integrador de **Programacion Orientada a Objetos**
Analista en Informatica - Universidad Nacional de San Antonio de Areco (UNSAdA)

## Integrantes

| Integrante | Etapa a cargo |
|------------|---------------|
| Julian Urquiza | Etapa 1 - Base del proyecto, Rubros, Articulos y patron Observer |
| Andres Granda | Etapa 2 - Proveedores y Compras a proveedores |
| Hernan Granda | Etapa 3 - Clientes, Facturacion, impresion, tests y documentacion |
| Todo el grupo | Interfaz web (entrega final) |

## Tecnologias

- Java 17
- Spring Boot 3 con Spring Web (Tomcat embebido): la aplicacion se usa desde el navegador
- HTML, CSS y JavaScript basico (sin frameworks de frontend), servidos por el mismo Spring Boot
- Spring Data JPA / Hibernate
- Base de datos H2 en archivo (`./data/stockdb`), no hace falta instalar ningun motor
- JUnit 5 + Mockito para las pruebas unitarias
- Maven

## Funcionalidades

| Modulo | Funciones |
|--------|-----------|
| Rubros | Alta, baja, modificacion, busqueda (codigo / nombre) y listado |
| Articulos | Alta, baja, modificacion, busqueda (codigo / descripcion), listado, actualizacion de stock y reporte de articulos en stock minimo |
| Proveedores | Alta, baja, modificacion, busqueda (codigo / razon social) y listado |
| Compras | Registro de compras con varios renglones (aumenta el stock), listado general y filtro por rango de fechas |
| Clientes | Alta, baja, modificacion, busqueda (codigo / apellido / DNI) y listado |
| Facturacion | Emision con submenu para agregar y quitar articulos, modificacion, baja (devuelve el stock), listado con estado e impresion de facturas pendientes |
| Alertas | Aviso en el navegador (y en la consola del servidor) en el momento en que un articulo queda con `stockActual <= stockMinimo` |

La interfaz principal es web (opcion 2 de la consigna: *aplicacion web, ejecucion sobre navegador*).
El menu por consola de las Etapas 1 a 3 se conserva y se puede activar (ver [Interfaz por consola](#interfaz-por-consola-opcional)).

### Reglas de negocio principales

- Los codigos (rubro, articulo, proveedor, cliente, compra, factura) son unicos y se guardan en mayusculas.
- No se repiten CUIT de proveedores, DNI de clientes ni numeros de factura.
- No se puede borrar un rubro con articulos, un articulo que figure en compras o facturas, un proveedor con articulos o compras, ni un cliente con facturas.
- Una compra o factura necesita al menos un renglon, sin articulos repetidos y con cantidades mayores a cero.
- **Compra:** suma stock. **Factura:** resta stock. Si algun articulo no tiene stock suficiente la factura se rechaza completa (rollback) y no se descuenta nada.
- El precio de cada renglon de factura se toma del articulo al momento de emitirla.
- Al modificar una factura se devuelve el stock de los renglones anteriores y se descuentan los nuevos. La factura vuelve a quedar pendiente de impresion.
- Al dar de baja una factura se devuelve al stock todo lo facturado.
- Todos los errores de negocio se informan con `NegocioException`. En la web se muestran en un cartel rojo; en la consola, como `ERROR: ...`.

### Impresion de facturas

El enunciado pide que la factura pueda *imprimirse en papel o, caso contrario, quedar almacenada en la base de datos para imprimirla posteriormente*:

1. Al confirmar una factura se elige **Confirmar e imprimir** o **Confirmar y guardar pendiente**.
2. **Imprimir:** se muestra el comprobante (`FacturaService.generarComprobante`) y se abre el dialogo de impresion del navegador (`window.print()`). Con la regla CSS `@media print` solo sale el comprobante en el papel. Despues de imprimir, la factura se marca con `impresa = true` (`POST /api/facturas/{codigo}/impresion`).
3. **Guardar pendiente:** queda en la base con `impresa = false`.
4. En el listado se ve el estado de cada factura (**IMPRESA** / **PENDIENTE**). El boton **Solo pendientes de impresion** usa `findByImpresaFalse`, y desde ahi se puede imprimir cualquiera.
5. Una factura ya impresa se puede **reimprimir** sin volver a marcarla. Si se modifica, vuelve a quedar pendiente porque el comprobante cambio.

## Arquitectura

Aplicacion en capas. Cada capa solo conoce a la de abajo:

```
navegador (HTML + CSS + JS)  -> pantallas; habla con el servidor con fetch y JSON
   |
controller (@RestController) -> recibe el pedido HTTP y llama al service    | ui (MenuConsola) -> opcional
   |                                                                          |
service                     -> reglas de negocio, validaciones y transacciones
   |
repository (JpaRepository)  -> acceso a datos generado por Spring Data
   |
model (@Entity)             -> clases del dominio mapeadas a tablas H2
```

```
src/
├── main/
│   ├── java/ar/edu/unsada/stock/
│   │   ├── StockApplication.java     clase principal
│   │   ├── config/DataSeeder.java    datos de prueba si la base esta vacia
│   │   ├── controller/               un controlador por modulo + AlertaController
│   │   │                             + GlobalExceptionHandler (errores -> HTTP 400)
│   │   ├── exception/                NegocioException
│   │   ├── model/                    Rubro, Proveedor, Articulo, Cliente, Factura,
│   │   │                             DetalleFactura, CompraProveedor, DetalleCompra
│   │   ├── observer/                 ObservadorStock, SujetoStock,
│   │   │                             AlertaStockConsola, AlertaStockWeb
│   │   ├── repository/               un JpaRepository por entidad
│   │   ├── service/                  RubroService, ArticuloService, ProveedorService,
│   │   │                             CompraService, ClienteService, FacturaService
│   │   └── ui/MenuConsola.java       menus por consola (opcional)
│   └── resources/
│       ├── application.properties
│       └── static/                   interfaz web (la sirve Spring Boot)
│           ├── index.html            menu principal
│           ├── rubros.html  articulos.html  proveedores.html
│           ├── compras.html  clientes.html  facturas.html
│           ├── css/estilos.css       estilos + reglas @media print
│           └── js/api.js             fetch, errores, alertas y tablas; un .js por pantalla
└── test/java/ar/edu/unsada/stock/service/
    ├── ArticuloServiceTest.java
    ├── ProveedorCompraServiceTest.java
    └── ClienteFacturaServiceTest.java
```

## Patron de diseno Observer

Requerimiento: *notificacion en tiempo real del articulo que llegue a su stock minimo*.

| Rol GoF | Clase |
|---------|-------|
| Sujeto (interfaz) | `SujetoStock`: `agregarObservador`, `quitarObservador`, `notificarObservadores` |
| Sujeto concreto | `ArticuloService` |
| Observador (interfaz) | `ObservadorStock`: `stockMinimoAlcanzado(Articulo)` |
| Observadores concretos | `AlertaStockConsola` y `AlertaStockWeb` |

**Funcionamiento:**

1. Spring inyecta en `ArticuloService` todos los componentes que implementan `ObservadorStock` y los registra como observadores.
2. Todo cambio de stock pasa por `ArticuloService` (`aumentarStock`, `descontarStock`, `ajustarStock`, alta y modificacion).
3. Despues de guardar, si `stockActual <= stockMinimo`, se llama a `notificarObservadores(articulo)`.
4. Cada observador reacciona a su manera:
   - `AlertaStockConsola` imprime la alerta en la consola del servidor.
   - `AlertaStockWeb` la guarda en una lista en memoria. Despues de cada operacion, el navegador consulta `GET /api/alertas` (que devuelve y vacia la lista) y muestra el cartel amarillo de **ALERTA DE STOCK MINIMO**.

`CompraService` y `FacturaService` no modifican el stock directamente: llaman a `ArticuloService`, por eso la alerta tambien se dispara al registrar una compra o emitir una factura.

**Extensibilidad:** `AlertaStockWeb` se agrego para la interfaz web sin tocar `ArticuloService`: alcanzo con crear la clase, implementar `ObservadorStock` y anotarla con `@Component`. Es justamente la ventaja del patron.

## Capa web

### Por que se agregaron controladores REST

En las etapas de consola el grupo se puso como regla no usar `@RestController`, para no sumar complejidad que la consola no necesitaba. Era una regla propia, no de la catedra.

Un navegador solo puede comunicarse con Java por HTTP. Por eso los controladores son la capa minima necesaria para conectar las pantallas con los services que ya existian:

- **Controladores finos:** cada metodo recibe el pedido y llama a un service. No hay reglas de negocio en los controladores.
- **Sin DTOs:** como cuerpo de los pedidos se usan las mismas entidades. Por ejemplo, el navegador manda `{"rubro": {"codigo": "PER"}}` y el controlador le pasa el codigo al service.
- **Errores:** `GlobalExceptionHandler` (`@RestControllerAdvice`) convierte `NegocioException` en HTTP 400 con `{"error": "mensaje"}`, y el navegador lo muestra.
- **Modelo:** solo se agrego `@JsonIgnore` en `DetalleFactura.factura` y `DetalleCompra.compra`. Sin eso, al convertir a JSON se entra en un bucle infinito (cabecera -> renglon -> cabecera...).

### Endpoints

| Metodo | Ruta | Que hace |
|--------|------|----------|
| GET | `/api/rubros` (`?nombre=`) | Lista o busca por nombre |
| GET / POST / PUT / DELETE | `/api/rubros/{codigo}` (POST sin codigo en la ruta) | Buscar, alta, modificacion, baja |
| GET | `/api/articulos` (`?descripcion=`) | Lista o busca por descripcion |
| GET | `/api/articulos/stock-minimo` | Reporte de articulos en stock minimo |
| GET / POST / PUT / DELETE | `/api/articulos/{codigo}` | Buscar, alta, modificacion, baja |
| POST | `/api/articulos/{codigo}/stock?tipo=ingreso\|egreso\|ajuste&cantidad=N` | Actualizar stock |
| GET | `/api/proveedores` (`?razonSocial=`) | Lista o busca por razon social |
| GET / POST / PUT / DELETE | `/api/proveedores/{codigo}` | Buscar, alta, modificacion, baja |
| GET | `/api/compras` (`?desde=AAAA-MM-DD&hasta=AAAA-MM-DD`) | Lista todas o filtra por fechas |
| GET | `/api/compras/{codigo}` | Buscar compra |
| POST | `/api/compras` | Registrar compra (aumenta stock) |
| GET | `/api/clientes` (`?apellido=` o `?dni=`) | Lista o busca |
| GET / POST / PUT / DELETE | `/api/clientes/{codigo}` | Buscar, alta, modificacion, baja |
| GET | `/api/facturas` (`?pendientes=true`) | Lista todas o solo las pendientes de impresion |
| GET | `/api/facturas/{codigo}` | Buscar factura |
| GET | `/api/facturas/{codigo}/comprobante` | Texto del comprobante para imprimir |
| POST | `/api/facturas` | Emitir factura (descuenta stock) |
| PUT | `/api/facturas/{codigo}` | Modificar (ajusta la diferencia de stock) |
| DELETE | `/api/facturas/{codigo}` | Baja (devuelve el stock) |
| POST | `/api/facturas/{codigo}/impresion` | Marcar como impresa |
| GET | `/api/alertas` | Alertas de stock minimo pendientes de mostrar |

### Pantallas

| Pantalla | Que se puede hacer |
|----------|--------------------|
| `index.html` | Menu principal y cantidad de articulos en stock minimo |
| `rubros.html` | ABM, busqueda por codigo o nombre, listado |
| `articulos.html` | ABM, busqueda, listado (en rojo los que estan en minimo), actualizacion de stock y reporte de stock minimo |
| `proveedores.html` | ABM, busqueda por codigo o razon social, listado |
| `compras.html` | Registro con varios renglones que se pueden agregar y quitar, listado y filtro por fechas |
| `clientes.html` | ABM, busqueda por codigo, apellido o DNI, listado |
| `facturas.html` | Alta con renglones que se pueden agregar y quitar, imprimir o guardar pendiente, modificacion, baja, listado con estado, imprimir pendientes |

## Compilacion y ejecucion

Requisitos: JDK 17 o superior y Maven 3.

```bash
# Ejecutar las pruebas unitarias
mvn test

# Compilar y generar el JAR (tambien corre los tests)
mvn clean package

# Ejecutar
java -jar target/gestion-stock-1.0.0.jar
```

Cuando aparece la linea `Tomcat started on port 8080`, abrir **http://localhost:8080** en el navegador. Para cerrar el sistema: `Ctrl + C` en la terminal.

**Desde VS Code o IntelliJ:** abrir la carpeta del proyecto, ejecutar `StockApplication.main` y abrir http://localhost:8080.

Si el puerto 8080 esta ocupado, se puede cambiar con `server.port` en `application.properties`.

**Base de datos:**

- Se crea sola en `./data/stockdb.mv.db`.
- La primera vez se cargan rubros, proveedores, articulos y clientes de prueba (datos ficticios).
- Para volver a empezar de cero, cerrar el programa y borrar la carpeta `data/`.

## Ejemplo de uso en el navegador

1. **Articulos:** elegir `ART007 - Router WiFi` en *Actualizar stock*, tipo *Egreso*, cantidad `1` y **Aplicar**. El stock queda en 5 (minimo 6) y aparece el cartel amarillo de alerta.
2. **Compras:** codigo `C001`, proveedor `PROV03`, agregar `ART007` x 10 a $ 50.000 y **Registrar compra**. El stock de ART007 sube a 15.
3. **Facturas:** codigo `F001`, numero `0001-00000001`, cliente `CLI001`. Agregar `ART007` x 2 y `ART001` x 1, quitar uno si se quiere, y **Confirmar e imprimir**. Se abre el dialogo de impresion; al aceptar, la factura queda **IMPRESA**.
4. Emitir otra con **Confirmar y guardar pendiente** y despues imprimirla desde **Solo pendientes de impresion**.

## Interfaz por consola (opcional)

El menu por consola de las Etapas 1 a 3 sigue en `ui/MenuConsola.java`. Esta apagado por defecto con `@ConditionalOnProperty(name = "app.consola", havingValue = "true")`, para que no compita por el teclado con el servidor web.

```bash
# Web + consola al mismo tiempo
java -jar target/gestion-stock-1.0.0.jar --app.consola=true

# Solo consola, como en las Etapas 1 a 3 (sin levantar el servidor web)
java -jar target/gestion-stock-1.0.0.jar --app.consola=true --spring.main.web-application-type=none
```

Con web + consola, la opcion `0. Salir` cierra el menu pero el servidor web sigue: se corta con `Ctrl + C`.

### Ejemplos de uso por consola

#### Menu principal

```
==============================================
   SISTEMA DE GESTION DE STOCK - MAYORISTA
==============================================
 1. Gestion de Rubros
 2. Gestion de Articulos
 3. Gestion de Proveedores y Compras
 4. Gestion de Clientes y Facturacion
 0. Salir
Opcion: 4
```

#### Emision de una factura (menu 4, opcion 6)

```
Codigo interno de la factura: F001
Numero de factura (ej: 0001-00000001): 0001-00000001
Codigo del cliente: CLI001
Fecha de emision (AAAA-MM-DD) [2026-11-13]:

Articulos cargados:
  (ninguno)
 1. Agregar articulo
 2. Quitar articulo cargado
 3. Confirmar factura
 0. Cancelar
Opcion: 1
Codigo del articulo: ART007
  Router WiFi doble banda | stock: 6 | precio: 68000.00
  Cantidad: 2
Articulo agregado.
...
Opcion: 3
Confirma la factura por 136000.00? (S/N): S

  *************** ALERTA DE STOCK ***************
  Articulo : ART007 - Router WiFi doble banda
  Stock actual: 4  |  Stock minimo: 6
  Reponer con: Red Litoral Insumos S.A.
  ***********************************************
Factura 0001-00000001 emitida. Total: 136000.00. Stock actualizado.
Desea imprimir la factura ahora? (S/N): N
Factura guardada como PENDIENTE DE IMPRESION.
```

#### Reporte de stock minimo (menu 2, opcion 7)

```
REPORTE: ARTICULOS CON STOCK MENOR O IGUAL AL MINIMO
CODIGO   DESCRIPCION                      STOCK  MINIMO   FALTAN  PROVEEDOR
...
```

## Pruebas unitarias

Las pruebas cubren la capa de servicios, que es donde estan las reglas de negocio; los controladores solo delegan en ellos. Usan Mockito para reemplazar los repositorios, asi no necesitan levantar Spring ni la base. Los servicios que se prueban son los reales.

| Clase | Que prueba |
|-------|------------|
| `ArticuloServiceTest` | Aviso al observador al llegar al minimo, sin aviso por encima del minimo, stock insuficiente |
| `ProveedorCompraServiceTest` | La compra aumenta el stock y calcula el total, compra sin renglones, codigo repetido, baja de proveedor con y sin articulos, filtro por fechas y rango invertido |
| `ClienteFacturaServiceTest` | La factura descuenta stock y calcula el total, rechazo sin stock sin guardar, alerta del observador, marcado como impresa, doble impresion, anulacion con devolucion de stock, modificacion con ajuste de stock, baja de cliente con facturas, DNI repetido |

## Diagrama de clases

```mermaid
classDiagram
    direction TB

    %% ===================== MODELO =====================
    class Rubro {
        -Long id
        -String codigo
        -String nombre
        -String descripcion
    }

    class Proveedor {
        -Long id
        -String codigo
        -String cuit
        -String razonSocial
        -String direccion
        -String telefono
        -String email
    }

    class Articulo {
        -Long id
        -String codigo
        -String descripcion
        -int stockActual
        -int stockMinimo
        -BigDecimal precioUnitario
        +estaEnStockMinimo() boolean
    }

    class Cliente {
        -Long id
        -String codigo
        -String apellido
        -String nombre
        -String dni
        -String direccion
        -String telefono
        -String email
        +getNombreCompleto() String
    }

    class Factura {
        -Long id
        -String codigo
        -String numeroFactura
        -LocalDate fechaEmision
        -BigDecimal total
        -boolean impresa
        +agregarDetalle(DetalleFactura d) void
        +calcularTotal() void
    }

    class DetalleFactura {
        -Long id
        -int cantidad
        -BigDecimal precioUnitario
        -BigDecimal subtotal
    }

    class CompraProveedor {
        -Long id
        -String codigo
        -LocalDate fechaCompra
        -BigDecimal total
        +agregarDetalle(DetalleCompra d) void
        +calcularTotal() void
    }

    class DetalleCompra {
        -Long id
        -int cantidad
        -BigDecimal costoUnitario
        -BigDecimal subtotal
    }

    Articulo "*" --> "1" Rubro : pertenece a
    Articulo "*" --> "0..1" Proveedor : provisto por
    Factura "*" --> "1" Cliente : emitida a
    Factura "1" *-- "1..*" DetalleFactura : contiene
    DetalleFactura "*" --> "1" Articulo : vende
    CompraProveedor "*" --> "1" Proveedor : comprada a
    CompraProveedor "1" *-- "1..*" DetalleCompra : contiene
    DetalleCompra "*" --> "1" Articulo : ingresa

    %% ===================== OBSERVER =====================
    class SujetoStock {
        <<interface>>
        +agregarObservador(ObservadorStock o) void
        +quitarObservador(ObservadorStock o) void
        +notificarObservadores(Articulo a) void
    }

    class ObservadorStock {
        <<interface>>
        +stockMinimoAlcanzado(Articulo a) void
    }

    class AlertaStockConsola {
        +stockMinimoAlcanzado(Articulo a) void
    }

    class AlertaStockWeb {
        -List~String~ alertasPendientes
        +stockMinimoAlcanzado(Articulo a) void
        +obtenerYLimpiar() List~String~
    }

    ObservadorStock <|.. AlertaStockConsola
    ObservadorStock <|.. AlertaStockWeb
    SujetoStock <|.. ArticuloService
    SujetoStock o-- "*" ObservadorStock : observadores

    %% ===================== SERVICIOS =====================
    class RubroService {
        +alta(codigo, nombre, descripcion) Rubro
        +modificar(codigo, nombre, descripcion) Rubro
        +baja(codigo) void
        +buscarPorCodigo(codigo) Rubro
        +buscarPorNombre(texto) List~Rubro~
        +listar() List~Rubro~
    }

    class ArticuloService {
        -List~ObservadorStock~ observadores
        +alta(...) Articulo
        +modificar(...) Articulo
        +baja(codigo) void
        +buscarPorCodigo(codigo) Articulo
        +listar() List~Articulo~
        +listarConStockMinimoAlcanzado() List~Articulo~
        +aumentarStock(codigo, cantidad) Articulo
        +descontarStock(codigo, cantidad) Articulo
        +ajustarStock(codigo, nuevoStock) Articulo
    }

    class ProveedorService {
        +alta(...) Proveedor
        +modificar(...) Proveedor
        +baja(codigo) void
        +buscarPorCodigo(codigo) Proveedor
        +buscarPorRazonSocial(texto) List~Proveedor~
        +listar() List~Proveedor~
    }

    class CompraService {
        +registrar(codigo, codigoProveedor, fecha, renglones) CompraProveedor
        +buscarPorCodigo(codigo) CompraProveedor
        +listar() List~CompraProveedor~
        +listarPorFechas(desde, hasta) List~CompraProveedor~
    }

    class ClienteService {
        +alta(...) Cliente
        +modificar(...) Cliente
        +baja(codigo) void
        +buscarPorCodigo(codigo) Cliente
        +buscarPorApellido(texto) List~Cliente~
        +buscarPorDni(dni) Cliente
        +listar() List~Cliente~
    }

    class FacturaService {
        +registrar(codigo, numero, codigoCliente, fecha, renglones) Factura
        +modificar(codigo, numero, fecha, renglones) Factura
        +anularOBorrar(codigo) void
        +marcarComoImpresa(codigo) Factura
        +generarComprobante(factura) String
        +buscarPorCodigo(codigo) Factura
        +listar() List~Factura~
        +listarPendientesDeImpresion() List~Factura~
    }

    class MenuConsola {
        <<opcional: app.consola=true>>
        -Scanner scanner
        +run(args) void
    }

    %% ===================== CAPA WEB =====================
    class RubroController {
        <<RestController /api/rubros>>
    }
    class ArticuloController {
        <<RestController /api/articulos>>
        +actualizarStock(codigo, tipo, cantidad) Articulo
    }
    class ProveedorController {
        <<RestController /api/proveedores>>
    }
    class CompraController {
        <<RestController /api/compras>>
    }
    class ClienteController {
        <<RestController /api/clientes>>
    }
    class FacturaController {
        <<RestController /api/facturas>>
        +comprobante(codigo) Map
        +marcarComoImpresa(codigo) Factura
    }
    class AlertaController {
        <<RestController /api/alertas>>
        +obtenerAlertas() List~String~
    }
    class GlobalExceptionHandler {
        <<RestControllerAdvice>>
        +manejarNegocio(NegocioException e) ResponseEntity
    }

    class NegocioException {
        +NegocioException(mensaje)
    }

    CompraService ..> ArticuloService : aumentarStock
    CompraService ..> ProveedorService
    FacturaService ..> ArticuloService : descontarStock / aumentarStock
    FacturaService ..> ClienteService
    MenuConsola ..> RubroService
    MenuConsola ..> ArticuloService
    MenuConsola ..> ProveedorService
    MenuConsola ..> CompraService
    MenuConsola ..> ClienteService
    MenuConsola ..> FacturaService
    RuntimeException <|-- NegocioException

    RubroController ..> RubroService
    ArticuloController ..> ArticuloService
    ProveedorController ..> ProveedorService
    CompraController ..> CompraService
    ClienteController ..> ClienteService
    FacturaController ..> FacturaService
    AlertaController ..> AlertaStockWeb
    GlobalExceptionHandler ..> NegocioException : HTTP 400
```

**Referencias del diagrama:**

| Simbolo | Significado | Ejemplo |
|---------|-------------|---------|
| `*--` (rombo lleno) | Composicion: el detalle no existe sin su cabecera | `cascade = ALL`, `orphanRemoval` |
| `-->` | Asociacion | `@ManyToOne` |
| `o--` (rombo vacio) | Agregacion | Lista de observadores del sujeto |
| `<\|..` | Realizacion de interfaz | |
| `<\|--` | Herencia | |
| `..>` | Dependencia (uso) | Inyeccion de un servicio en otro |

Los servicios usan tambien sus repositorios (`JpaRepository`). Se omitieron del diagrama para que sea legible, igual que los metodos de ABM de cada controlador (`listar`, `buscarPorCodigo`, `alta`, `modificar`, `baja`), que repiten los del service correspondiente.
