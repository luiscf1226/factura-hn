# Descuentos de ley (adulto mayor, discapacidad y otros)

Los porcentajes de estos descuentos **los fija la ley** y los difunde SEDESOL (Secretaría de Desarrollo Social). FacturaHN **no tiene porcentajes en el código**: aplica un **catálogo configurable y versionado**, que se carga a mano o desde una fuente externa.

> ✅ Los valores iniciales se cotejaron el 13-dic-2026 con el texto oficial (Decretos 199-2006, 59-2023, 45-2025 y 160-2005) y quedan **`verificado`**, versión `semilla-2026-12-13`. Se corrigió **TE-SALUD de 25 % a 20 %** (Decreto 199-2006 art. 30 num. 5). Detalle y fuentes en la tabla de `docs/pendientes-para-vender.md`, sección 3. Si en el navegador quedó guardada la semilla anterior (`semilla-2026-12`), el sistema activa la nueva sola; las versiones manuales o importadas se respetan.

## Dónde está

| Archivo | Qué hace |
|---|---|
| `src/descuentos/tipos.ts` | Modelo: `TipoDescuentoLegal`, `CatalogoDescuentos`, `Beneficiario` |
| `src/descuentos/semilla/hn-2026-12.ts` | Configuración inicial editable, con base legal, fuente y estado |
| `src/descuentos/motor.ts` | Validación, vigencia, porcentaje por día y datos del beneficiario |
| `src/descuentos/fuentes.ts` | Adaptadores intercambiables: `FuenteJson`, `FuenteCsv`, `FuenteApi` |
| `src/descuentos/catalogo.ts` | Versionado: catálogo activo, nueva versión, importar, activar una anterior |
| `src/fiscal/calculo.ts` | Aplica el descuento ya resuelto (`DescuentoAplicableCalculo`); no conoce porcentajes |
| `src/app/app/descuentos/page.tsx` | Pantalla de administración |
| `tests/descuentos.test.ts` | Pruebas |

## Campos de cada tipo de descuento

| Campo | Significado |
|---|---|
| `codigo`, `nombre` | Identificador estable y nombre que ve el cajero |
| `categoria` | `tercera-edad` (60 a 79), `cuarta-edad` (80 o más), `jubilado`, `discapacidad`, `otro` |
| `rubro` | restaurante, alojamiento, transporte, espectáculos, salud, medicinas… |
| `calculo` | `{ tipo: "porcentaje", porcentajeBp, variantes? }` o `{ tipo: "monto", montoCentavos }`. Las variantes permiten un % distinto por día, por ejemplo hotel 30 % de lunes a viernes y 20 % el fin de semana |
| `aplicaA` | `base`: se resta del precio antes del ISV, y el ISV se calcula sobre la base descontada (Ley ISV art. 3). `isv`: reduce solo el ISV |
| `topeCentavos` | Tope del descuento por documento (opcional) |
| `documentosRespaldo` | Documentos aceptados: DNI, carné de jubilado, carné SEDESOL… |
| `respaldoAdicional` | Por ejemplo, la receta médica |
| `vigenteDesde` / `vigenteHasta` | Vigencia. Fuera de ella el descuento no aparece y no se puede emitir con él |
| `baseLegal`, `fuente` | Artículo y URL |
| `estado` | `verificado`, `verificar` o `ejemplo` |
| `deducibleRentaBp` | Parte del descuento deducible de la renta bruta: 50 % adulto mayor (Ley 199-2006 art. 33), 100 % discapacidad (Decreto 160-2005 art. 54) |

## Cómo se aplica en la factura

1. El cajero elige el **tipo** del catálogo activo. Los del giro del negocio aparecen primero.
2. Captura los datos del **beneficiario**: nombre, tipo y número de documento. El tipo de documento debe estar entre los `documentosRespaldo`.
3. Puede desmarcar las líneas a las que no aplica, por ejemplo bebidas alcohólicas.
4. Orden del cálculo por línea: bruto − descuento comercial − descuento de ley = base. El ISV sale de esa base y se redondea al centavo.
5. El documento guarda una **copia del tipo usado**, el porcentaje aplicado ese día, el beneficiario, el monto y el deducible de renta. Si el catálogo cambia, los documentos emitidos no cambian.
6. La impresión muestra el descuento discriminado en "Descuentos y rebajas otorgados", con el detalle "de ley". Los datos del beneficiario quedan en el registro interno como respaldo.
7. El **panel del mes** muestra "Descuentos de ley concedidos" y "Deducible de renta (estimado)".

**SEDESOL no reembolsa** estos descuentos: no se encontró ninguna fuente oficial que lo diga. El comercio los absorbe y los recupera por renta. Si un cliente tiene un convenio con un tercero pagador, hay que documentarlo aparte.

## Cargar la configuración

### Manual
Pantalla **Descuentos** → *Agregar* o *Editar* → *Guardar*. Cada cambio crea una **versión nueva** (`manual-AAAAMMDD-HHMMSS`) y la activa.

### Desde un archivo o una API
Pantalla **Descuentos** → *Cargar desde una fuente externa*:

- **CSV**: estas columnas (también acepta `;` como separador):
  `codigo,nombre,categoria,rubro,tipo_calculo,valor,variantes,aplica_a,tope,documentos_respaldo,respaldo_adicional,vigente_desde,vigente_hasta,base_legal,fuente,estado,deducible_renta_pct,nota`
  - `valor`: porcentaje (25) o monto en lempiras.
  - `variantes`: `1-5:30|0,6:20` (días 0 = domingo … 6 = sábado : porcentaje).
  - `documentos_respaldo`: `DNI|Carné de jubilado`.
- **JSON**: `{ "tipos": [ … ] }` o un arreglo. Es el mismo formato que *Exportar JSON*.
- **API (URL)**: `FuenteApi` hace GET y espera el mismo JSON.

Si hay errores, se listan y no se guarda nada. Si todo es válido, se crea una versión nueva (`csv-…`, `json-…` o `api-…`). El historial permite **activar** una versión anterior.

### Conectar otra fuente (por ejemplo, una API oficial)
Implemente la interfaz:

```ts
import type { FuenteDescuentos } from "@/descuentos/fuentes";

class FuenteSedesol implements FuenteDescuentos {
  readonly origen = "api" as const;
  readonly procedencia = "https://api.sedesol.gob.hn/descuentos"; // hipotético
  async cargar() {
    const datos = await (await fetch(this.procedencia)).json();
    return datos.map(convertirAlFormatoTipoDescuentoLegal); // y validar con validarCatalogo
  }
}
// importarDesde(repo, new FuenteSedesol(), ahoraHN())
```

No hace falta tocar la UI ni el cálculo.

## Valores iniciales (verificados el 13-dic-2026)

| Beneficiario | Restaurante | Hotel | Pasajes | Espectáculos | Salud | Medicinas | Profesionales | Servicios públicos |
|---|---|---|---|---|---|---|---|---|
| Tercera edad (Decreto 199-2006 / 59-2023 / 45-2025) | 25 % | 30 % L-V, 20 % S-D | 25 % | 50 % | 20 % | 25 % (receta) | 25 % | 25 % (cable 30 %) |
| Cuarta edad (Decreto 59-2023) | 35 % | 35 % L-V, 25 % S-D | 35 % | 60 % | 30 % | 40 % | 30 % | 35 % (cable 40 %) |
| Discapacidad (Decreto 160-2005 art. 53) | 20 % | 20 % | 25 % urbano / 30 % aéreo | 50 % | 20 % | 20 % (receta) | — | — |

Notas:
- Discapacidad, salud (art. 53): consultas generales 20 %, especialistas 25 %, cirugías 20 %, hospitales y clínicas 20 % (num. 8), odontología/laboratorio/rayos X/prótesis 25 %. La semilla trae solo hospitales y clínicas; los demás se agregan desde la pantalla de Descuentos. Transporte interurbano: 25 % (num. 2).
- Cuarta edad, restaurante: el texto del 59-2023 no limita a restaurantes de 1.ª y 2.ª categoría del IHT, a diferencia de la tercera edad.
- Sin fuente oficial: el dictamen de julio 2026 sobre adulto mayor (solo en prensa, no se halló en La Gaceta) y la fecha exacta de vigencia del Decreto 160-2005 (ver `docs/pendientes-para-vender.md`).
