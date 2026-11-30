package ar.edu.unsada.stock.controller;

import java.util.Map;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import ar.edu.unsada.stock.exception.NegocioException;

/**
 * Convierte las excepciones en respuestas HTTP 400 con un JSON {"error": "mensaje"}.
 * El navegador muestra ese mensaje en pantalla (ver js/api.js).
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Reglas de negocio de los services (codigo duplicado, stock insuficiente, etc.)
    @ExceptionHandler(NegocioException.class)
    public ResponseEntity<Map<String, String>> manejarNegocio(NegocioException e) {
        return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
    }

    // Numeros o fechas mal escritos, o parametros que faltan
    @ExceptionHandler({ HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class })
    public ResponseEntity<Map<String, String>> manejarDatosInvalidos(Exception e) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "Datos con formato invalido. Revise numeros y fechas."));
    }

    // Lo que rechaza la base de datos (por ejemplo un texto mas largo que la columna)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> manejarBaseDeDatos(DataIntegrityViolationException e) {
        return ResponseEntity.badRequest()
                .body(Map.of("error", "La base de datos rechazo los datos: revise que no sean demasiado largos ni esten repetidos."));
    }
}
