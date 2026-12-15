# Módulo de reglas fiscales (versionado)

Todo lo que depende de la normativa vive en un objeto `ReglasFiscales` versionado. La UI, el cálculo, la numeración, la validación y la impresión **leen de ahí**. No hay tasas, códigos ni leyendas fijos en las pantallas.

```
src/fiscal/
  tipos.ts              # contrato ReglasFiscales
  reglas/
    hn-2026-v1.ts       # régimen actual (CAI, imprenta/autoimpresor) – ACTIVA
    hn-2027-e1.ts       # Documento Fiscal Electrónico (Acuerdo 739-2026) – PREPARADA, DESACTIVADA, sin fecha
    index.ts            # registro de versiones + selección por fecha
  calculo.ts            # ISV por línea, descuentos, cargos, totales (sin tasas fijas)
  numeracion.ts         # formato/validación 000-001-01-00000001, RTN, CAI
  talonario.ts          # siguiente número, bloqueo por rango/fecha, alertas
  emision.ts            # valida el borrador contra las reglas y arma el documento
  letras.ts             # total en letras
```

## Qué define una versión

| Campo | Ejemplo en `hn-2026-v1` |
|---|---|
| `version`, `activa`, `vigenteDesde`, `vigenteHasta?`, `vigenciaPendiente?` | `hn-2026-v1`, `true`, `2018-01-01` |
| `impuestos[]` (código, tasa en puntos básicos, tipo, etiquetas) | ISV15 = 1500, ISV18 = 1800, EXENTO, EXONERADO, CERO |
| `cargosAdicionales[]` | Tasa turística 4 % (hoteles) |
| `numeracion.segmentos` | 3-3-2-8 con `-` |
| `tiposDocumento[]` (código, `emitible`, campos obligatorios, referencia, signo en ventas, leyendas) | 01, 04, 06, 07 emitibles; 05, 08, 09 ticket, 10, 11 y 12 en el catálogo |
| `exoneracion` (campos y mínimo requerido) | OCE, constancia o registro SAG (al menos 1) |
| `consumidorFinal.umbralIdentificacion` | L 10,000.00 |
| `cai` (patrón mínimo, patrón habitual, vigencia máxima) | 12 meses de calendario (art. 62) |
| `leyendaCopias`, `leyendasGenerales`, `leyendasOpcionales` | "ORIGINAL: CLIENTE / COPIA: OBLIGADO TRIBUTARIO EMISOR" |
| `redondeo` | mitad arriba, al centavo, por línea |
| `alertasPorDefecto` | 10 % del rango, 60 días antes |
| `conservacionAnios` | 5 |
| `electronica?` | Campos reservados: CAEE, firma, URL de validación, estado de transmisión |

## Cómo se elige la versión

- **Al emitir**: `reglasVigentes(fechaEmision)` toma la versión **activa** con el `vigenteDesde` más reciente que no haya vencido. Las versiones con `activa: false` nunca se eligen.
- **Cada documento guarda `reglasVersion`**. La impresión, el panel y las notas usan `reglasPorVersion(doc.reglasVersion)`. Un documento emitido con v1 se sigue viendo igual aunque después entre otra versión.

## Ejemplo: agregar una versión

Supongamos que el SAR publica el acuerdo que hace obligatoria la factura electrónica desde el 1-jul-2027.

1. Editar `src/fiscal/reglas/hn-2027-e1.ts`:

   ```ts
   export const HN_2027_E1: ReglasFiscales = {
     ...HN_2026_V1,
     version: "hn-2027-e1",
     activa: true,                 // antes: false
     vigenteDesde: "2027-07-01",   // antes: "9999-12-31"
     // vigenciaPendiente: eliminado
     modalidad: "electronica",
     leyendaCopias: "",
     leyendasGenerales: ["Este documento es una representación gráfica del Documento Fiscal Electrónico, …"],
     electronica: { campos: [...], plazoTransmisionHoras: 24, leyendaRepresentacionGrafica: "…", transmisionImplementada: false },
   };
   ```

2. Asegurarse de que esté en el registro (`src/fiscal/reglas/index.ts`):

   ```ts
   export const REGISTRO: ReglasFiscales[] = [HN_2026_V1, HN_2027_E1];
   ```

3. Agregar pruebas: `reglasVigentes("2027-07-01").version === "hn-2027-e1"` y que un documento de junio siga con `hn-2026-v1`.

Eso es todo para la UI y el cálculo. Las pantallas leen los tipos, las tasas, las leyendas y los campos de la versión vigente, y la impresión muestra los campos electrónicos si la versión los define. Lo que **sí** hay que construir para la factura electrónica real es el **adaptador de transmisión**: firma, JSON, envío al SAR y CAEE. Está fuera de alcance del prototipo.

Otro ejemplo: si cambiara la tasa general, se crea `hn-AAAA-v2.ts` con `...HN_2026_V1` y el impuesto ISV15 con otra `tasaBp` y otra etiqueta, y se agrega al registro con su `vigenteDesde`. Las pruebas en `tests/motor-fiscal.test.ts` ("versiones de reglas") muestran justo ese caso con una tasa de 16 %.

## Módulos relacionados

- Descuentos de ley: catálogo versionado aparte, ver [`descuentos.md`](./descuentos.md).
- Fuentes de cada valor: [`requisitos-sar.md`](./requisitos-sar.md) e [`investigacion-sar-dic2026.md`](./investigacion-sar-dic2026.md).
