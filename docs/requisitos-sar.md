# Requisitos SAR de facturación en Honduras (consulta 2026-12-12)

> Investigación normativa para el prototipo de software de facturación. **No es asesoría legal ni tributaria.**
> Fecha de consulta de todas las fuentes: **2026-12-12**.
>
> Leyenda de estado:
> - ✅ **confirmado en fuente**: leído en el texto normativo o en una publicación oficial (SAR, La Gaceta, TSC, SEFIN).
> - ⚠️ **fuente secundaria**: lo dicen un despacho, un blog técnico o una práctica observada, sin texto normativo leído.
> - ❓ **no confirmado**: no se encontró en ninguna fuente cargada.

> **Actualización (12-dic-2026), según el informe oficial [`investigacion-sar-dic2026.md`](./investigacion-sar-dic2026.md) y su sección "Pendientes resueltos". Prevalece sobre lo que se dice abajo:**
> - **Ticket = código 09** (Acuerdo 609-2017, reforma del art. 17 num. 4), con numeración de mínimo 10 dígitos (09 + correlativo). El "03" es un resto del texto original. ✅
> - **Factura electrónica (Acuerdo 739-2026)**: no hay fecha de obligatoriedad. La reforma entra en vigor ~6-ene-2027 y la obligación requiere un acuerdo posterior del SAR (art. 57). La versión `hn-2027-e1` está **desactivada y sin fecha**. ✅
> - **Exoneración**: se consigna el número de la **OCE** (la emite SEFIN/DGEFFA; el comprador la crea en PAMEH, Acuerdo 143-2025), de la **constancia del Registro de Exonerados** o del **registro SAG**, según corresponda. El número va en un campo libre; el formato y la vigencia de la OCE no están publicados. ✅ / ❓ formato
> - **CAI**: vigencia máxima de 1 año (art. 62); el nuevo se solicita en los 2 meses previos a la fecha límite (art. 59). Pasada la fecha límite no se puede emitir. ✅
> - **Alícuota cero** (exportaciones) se discrimina aparte. ✅
> - **Multas** por no cumplir los requisitos: de L 1,491.72 a L 149,172 según ingresos de hasta L 100 millones; arriba de eso sube (Código Tributario art. 160, calculado con el salario mínimo promedio 2026 de L 14,917.20); la reincidencia puede llevar al cierre (art. 161). ✅ base / cálculo propio
> - **Conservación**: 5 años (Código Tributario arts. 58 y 144). ✅
> - **Descuentos de ley** (adulto mayor, discapacidad): ver [`descuentos.md`](./descuentos.md); valores verificados contra La Gaceta el 13-dic-2026 (TE-SALUD corregido a 20 %).

---

## 0. Resumen: valores que usa el software

| Concepto | Valor | Estado |
|---|---|---|
| Norma base | Acuerdo 481-2017 (La Gaceta 34,413, 10-ago-2017), reformado por 609-2017, 725-2018, 817-2018 y **739-2026** (La Gaceta 37,314, 7-dic-2026) | ✅ |
| Formato del número | `NNN-NNN-NN-NNNNNNNN`: establecimiento (3), punto de emisión (3), tipo de documento (2), correlativo (8). Casa matriz = `000`. El correlativo arranca en `00000001` | ✅ |
| Código 01 | Factura | ✅ |
| Código 04 | Recibo por Honorarios Profesionales | ✅ |
| Código 05 | Comprobante de Retención | ✅ (texto consolidado) |
| Código 06 | **Nota de Crédito** | ✅ (texto consolidado) |
| Código 07 | **Nota de Débito** | ✅ (texto consolidado) |
| Código 08 | Guía de Remisión | ✅ (texto consolidado) |
| Código 09 | Ticket (solo máquina registradora; usa un número de 10 dígitos) | ✅ (texto consolidado) |
| Código 10 | Factura Prevalorada | ✅ (texto consolidado) |
| Código 11 | Boleta de Compra | ✅ (texto consolidado) |
| Código 12 | Constancia de Donación | ✅ (texto consolidado) |
| CAI | "Serie alfanumérica generada electrónicamente" por el SAR. La norma no fija su longitud. Patrón observado: 32 caracteres hexadecimales en grupos 6-6-6-6-6-2 (`XXXXXX-XXXXXX-XXXXXX-XXXXXX-XXXXXX-XX`) | ✅ definición / ❓ formato |
| Vigencia de la autorización | Máximo **1 año**. Al vencer, los documentos pierden validez | ✅ |
| ISV general | **15 %** | ✅ |
| ISV 18 % | Cerveza, aguardiente, licor compuesto y otras bebidas alcohólicas; cigarrillos; boletos aéreos en clase ejecutiva, primera, de negocios o similar | ✅ |
| Redondeo del ISV | Fracción menor de L 0.005: se baja al centavo. Igual o mayor: se sube | ✅ |
| Consumidor final | Leyenda `CONSUMIDOR FINAL`, o el nombre y número de identificación. **Por encima de L 10,000.00** hay que anotar nombre, tipo y número de documento | ✅ |
| Leyendas obligatorias | `Original: Cliente` / `Copia: Obligado tributario emisor`; `CONSUMIDOR FINAL`; `ANULADA` para documentos impresos con error | ✅ |
| "La factura es beneficio de todos, exíjala" | **No aparece** en el texto normativo revisado. Se trata como elemento opcional | ❓ |
| Leyenda del documento electrónico (representación gráfica) | "Este documento es una representación gráfica del Documento Fiscal Electrónico, emitida únicamente para facilitar la lectura de su contenido pero que no lo sustituye" | ✅ |
| Tasa turística | 4 % sobre el alojamiento diario en hoteles (Decreto 131-98, art. 43). El hotel la retiene y la entera | ✅ tasa / ❓ cómo se presenta en la factura |

---

## 1. Marco normativo (Acuerdo 481-2017 y reformas)

| # | Requisito / hecho | Detalle | Fuente | Fecha consulta | Estado |
|---|---|---|---|---|---|
| 1.1 | Reglamento vigente | Acuerdo SEFIN 481-2017, "Reglamento del Régimen de Facturación, Otros Documentos Fiscales y Registro Fiscal de Imprentas". La Gaceta 34,413, 10-ago-2017 | https://www.rsm.global/honduras/sites/default/files/media/acuerdo-481-2017-facturacion.pdf (copia del ejemplar de La Gaceta) · https://www.sar.gob.hn/facturacion/ | 2026-12-12 | ✅ |
| 1.2 | Predecesor | Acuerdo 189-2014 (La Gaceta 33,407, 21-abr-2014). El SAR lo lista como norma anterior | https://www.sar.gob.hn/facturacion/ | 2026-12-12 | ✅ (listado; texto no leído) |
| 1.3 | 1.ª reforma | Acuerdo 609-2017 (La Gaceta 34,457, 2-oct-2017). Reforma, entre otros, el art. 4 num. 36, el art. 11 y los numerales de código de tipo de documento. Es la reforma que **renumeró los códigos** (ver §2) | https://www.sar.gob.hn/download/acuerdo-no-609-2017-no-34457-del-2-de-octubre-de-2017primera-reforma-al-acuerdo-no-481-2017/ (el PDF es escaneado; el efecto se confirmó en el texto consolidado, 1.6) | 2026-12-12 | ✅ |
| 1.4 | 2.ª reforma | Acuerdo 725-2018 (La Gaceta 34,792, 12-nov-2018). Agrega "Descuentos y rebajas otorgados" (art. 10 num. 10; art. 11 num. 1 lit. l y num. 2 lit. j). Incluye en "otros comprobantes" los boletos IATA | https://www.tsc.gob.hn/web/leyes/Acuerdo-725-2018.pdf | 2026-12-12 | ✅ |
| 1.5 | 3.ª reforma | Acuerdo 817-2018 (La Gaceta 34,811, 4-dic-2018). Art. 76-A: transición hasta el 28-feb-2019 para documentos sin los datos de exonerado ni de descuentos | https://www.tsc.gob.hn/web/leyes/Acuerdo-817-2018.pdf | 2026-12-12 | ✅ |
| 1.6 | Texto consolidado oficial | SEFIN, Dirección Nacional Jurídico, julio 2020. Recoge 481-2017 con las reformas 609-2017, 725-2018 y 817-2018. **Es la fuente principal para los códigos** | https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/ | 2026-12-12 | ✅ |
| 1.7 | **4.ª reforma (nueva)** | **Acuerdo 739-2026** (SEFIN, 11-nov-2026; La Gaceta 37,314, **7-dic-2026**). Regula la emisión, transmisión, validación y anulación de Documentos Fiscales Electrónicos. Entra en vigor "dentro de los treinta (30) días calendario siguientes" a su publicación, es decir **a más tardar el 6-ene-2027** | https://www.sar.gob.hn/download/acuerdo-no-739-2026/ | 2026-12-12 | ✅ |
| 1.8 | Acuerdo SAR 309-2018 | **No reforma el Reglamento.** Regula la Lotería Fiscal, a la que se participa con facturas que cumplan los arts. 10, 11, 15, 18 y 19 | https://www.tsc.gob.hn/web/leyes/ACUERDO-SAR-309-2018.pdf | 2026-12-12 | ✅ |
| 1.9 | Acuerdo 231-2020 | Autorización transitoria de impresión durante 2020 (COVID). Ya no aplica | https://www.sar.gob.hn/facturacion/ (listado) | 2026-12-12 | ✅ (listado) |

---

## 2. Tipos de documentos fiscales y códigos

Clasificación (arts. 5–8):
- **Comprobantes Fiscales**: Factura, Factura Prevalorada, Ticket, Recibo por Honorarios Profesionales, Boleta de Compra y Constancia de Donación.
- **Documentos Complementarios**: Notas de Crédito, Notas de Débito, Guías de Remisión y Comprobantes de Retención.
- **Otros Comprobantes**: servicios públicos, documentos de bancos y seguros, boletos IATA, etc.

| Código | Documento | Texto original 481-2017 | Texto consolidado (tras 609-2017) | Estado |
|---|---|---|---|---|
| 01 | Factura | 01 | 01 | ✅ |
| 04 | Recibo por Honorarios Profesionales | 04 | 04 | ✅ |
| 05 | Comprobante de Retención | (era 10) | **05** | ✅ |
| 06 | Nota de Crédito | (era 07) | **06** | ✅ |
| 07 | Nota de Débito | (era 08) | **07** | ✅ |
| 08 | Guía de Remisión | (era 09) | **08** | ✅ |
| 09 | Ticket | (era 03) | **09** | ✅, con una inconsistencia: ver nota |
| 10 | Factura Prevalorada | (era 02) | **10** | ✅ |
| 11 | Boleta de Compra | (era 05) | **11** | ✅ |
| 12 | Constancia de Donación | (era 06) | **12** | ✅ |
| 02, 03 | — | Prevalorada y Ticket | Sin asignación explícita en el consolidado | ⚠️ |

- **Fuentes:** texto original, https://www.rsm.global/honduras/sites/default/files/media/acuerdo-481-2017-facturacion.pdf. Texto consolidado SAR (1.6), arts. 10, 15, 17, 18, 20, 22, 25, 27, 29 y 33. Coincide con el resumen secundario en https://github.com/JorgePadilla/invoicehn (⚠️). Consulta: 2026-12-12.
- **Nota:** el consolidado asigna `09=Ticket` en el art. 17 num. 4, pero conserva al final la frase "El Ticket tendrá como código 03". El prototipo no emite tickets, así que esto no lo afecta.
- **Cuidado:** muchas guías antiguas, y el texto de La Gaceta de 2017 sin reformas, dan NC = 07 y ND = 08. **Ese dato está desactualizado.**
- "Recibo" genérico: **no existe** como documento fiscal. El único recibo es el Recibo por Honorarios Profesionales (04). Desde el Acuerdo 739-2026 se emite **exclusivamente por la Oficina Virtual del SAR**, no por software de terceros (art. 47 y art. 53-A) ✅.

---

## 3. Numeración

| # | Requisito | Detalle | Fuente | Fecha consulta | Estado |
|---|---|---|---|---|---|
| 3.1 | Estructura de 16 dígitos | `NNN-NNN-NN-NNNNNNNN`. Los tres primeros grupos forman el "identificador del documento" | Art. 10 num. 7 (original y consolidado) | 2026-12-12 | ✅ |
| 3.2 | Establecimiento | 3 dígitos asignados por el SAR. Casa matriz = `000` | Ídem | 2026-12-12 | ✅ |
| 3.3 | Punto de emisión | 3 dígitos asignados por el SAR. Puede haber varios por establecimiento. Son fijos o móviles (art. 49) | Art. 4 num. 35, art. 49 | 2026-12-12 | ✅ |
| 3.4 | Correlativo | 8 dígitos, inicia en `00000001`. Al llegar a `99999999` se reinicia | Art. 10 num. 7 lit. d | 2026-12-12 | ✅ |
| 3.5 | Autorización | Se da por punto de emisión y por tipo de documento, con un rango correlativo. En sistemas computarizados, por sistema y por tipo de documento | Arts. 59 y 61 (61 reformado por 739-2026) | 2026-12-12 | ✅ |
| 3.6 | Sistema en red | Puede ser centralizado (una sola numeración nacional), regional o por sucursal | Art. 48 | 2026-12-12 | ✅ |

---

## 4. CAI, rango y fecha límite

| # | Requisito | Detalle | Fuente | Fecha consulta | Estado |
|---|---|---|---|---|---|
| 4.1 | Definición | "Clave de Autorización de Impresión (CAI): serie alfanumérica generado electrónicamente por la Administración Tributaria para autenticar el Procedimiento de Autorización de Impresión" | Art. 4 num. 7 | 2026-12-12 | ✅ |
| 4.2 | Formato del CAI | La norma **no** fija longitud ni agrupación. Formato observado en la práctica: 32 caracteres hexadecimales en mayúsculas, en grupos `6-6-6-6-6-2` separados por guiones (37 caracteres en total). No hay especificación oficial | Sin fuente normativa. Un resultado de búsqueda citaba un CAI en una factura de FedEx Honduras, pero el PDF no se pudo abrir (403) | 2026-12-12 | ❓ |
| 4.3 | Rango autorizado | Cantidad de documentos que autoriza el SAR. Se imprime como "desde N al N" con el número completo. Según 739-2026, el rango lo solicita el obligado y lo autoriza el SAR | Art. 4 num. 36 (reformado por 609-2017 y 739-2026); art. 10 num. 5 | 2026-12-12 | ✅ |
| 4.4 | Fecha límite de emisión | Dato obligatorio impreso ("Fecha límite de emisión, vigente") | Art. 10 num. 4 | 2026-12-12 | ✅ |
| 4.5 | Plazo | La autorización dura **como máximo 1 año**. Vencido el plazo, los documentos "perderán su validez y no podrán ser utilizados" | Art. 62 | 2026-12-12 | ✅ |
| 4.6 | Renovación | Se permite una sola solicitud por punto de emisión, hasta agotar el rango, dentro de los **2 meses previos** a la fecha límite | Art. 59 | 2026-12-12 | ✅ |
| 4.7 | Restricción por comportamiento | El SAR puede limitar, condicionar o cancelar la autorización (RTN desactualizado, omisos, deudas, etc.) | Art. 63 | 2026-12-12 | ✅ |
| 4.8 | Trámite de autoimpresor | Se hace en la Oficina Virtual: Facturación > Solicitudes de Impresión > Auto Impresor. Se genera el formulario **SAR-927** y los documentos se activan automáticamente. Por imprenta se usa el **SAR-924** | https://www.sar.gob.hn/download/ayuda-solicitud-de-autorizacion-de-impresion-por-imprenta-y-auto-impresor-2025/ (guía "2026") | 2026-12-12 | ✅ |
| 4.9 | Documentos no utilizados | Al vencer o al cambiar a emisión electrónica obligatoria, se notifican en un plazo de 10 días hábiles (art. 76, reformado por 739-2026) | Acuerdo 739-2026 | 2026-12-12 | ✅ |

---

## 5. Contenido obligatorio de la Factura (arts. 10 y 11, texto consolidado)

### 5.1 Formato (art. 10)
| Requisito | Detalle | Estado |
|---|---|---|
| RTN del emisor | Registro Tributario Nacional | ✅ |
| Nombre o razón social del emisor | Un comerciante individual puede usar el nombre comercial registrado en el RTN | ✅ |
| Nombre comercial | | ✅ |
| Dirección | De la casa matriz **y** del establecimiento del punto de emisión | ✅ |
| Teléfono | | ✅ |
| Correo electrónico | "que notifique a través del contrato de adhesión" | ✅ |
| Denominación | La palabra "Factura" | ✅ |
| CAI | | ✅ |
| Fecha límite de emisión | | ✅ |
| Rango autorizado | | ✅ |
| Destino de los ejemplares | `Original: Cliente` y `Copia: Obligado tributario emisor`. No aplica a documentos electrónicos ni de la Oficina Virtual (739-2026) | ✅ |
| Número correlativo | 16 dígitos | ✅ |
| Datos del adquirente exonerado | a) No. correlativo de la Orden de Compra Exenta; b) No. correlativo de la Constancia del Registro de Exonerados; c) No. identificativo del Registro de la SAG (art. 11 num. 4: "Registro Único de Personas Naturales del Sector Agroindustrial") | ✅ |
| Datos de la imprenta | Solo en preimpresas: nombre, RTN y No. de Certificado de autorización del Registro Fiscal de Imprentas. **Un autoimpresor no los imprime** | ✅ |
| Descuentos y rebajas otorgados | Numeral agregado por 725-2018 | ✅ |

### 5.2 Al emitir: venta a un contribuyente que usa crédito fiscal (art. 11 num. 1)
Se anotan: nombre o razón social del cliente, **RTN del cliente**, fecha de emisión, descripción detallada, cantidad, valor unitario y la discriminación de valores exentos, exonerados y gravados con alícuota cero. También van los subtotales por tarifa, la discriminación de impuestos por tarifa, "Lempira" o el símbolo **(L)**, el **importe total en números y letras** y la discriminación de descuentos y rebajas. ✅

### 5.3 Al emitir: consumidor final (art. 11 num. 2)
Se anota el nombre y número de identificación, **o** la leyenda `CONSUMIDOR FINAL`. Se agregan descripción, cantidad, valor unitario, la discriminación de exento, exonerado y alícuota cero, los impuestos por tarifa, la moneda, el importe total (aquí **no** se exige en letras), la fecha y los descuentos. ✅

### 5.4 Otras reglas
| Requisito | Detalle | Fuente | Estado |
|---|---|---|---|
| Moneda extranjera | Hay que indicar la tasa de cambio vigente a la fecha de emisión | Art. 11 | ✅ |
| Exportación | La factura va con tasa cero | Art. 12 | ✅ |
| Ventas exentas y gravadas en la misma factura | Para el crédito fiscal solo cuentan las gravadas | Art. 11 num. 3 | ✅ |
| Ventas menores de L 50 | Pueden consolidarse al final del día. **No aplica** a ningún autoimpresor (739-2026, art. 9) | Art. 9 | ✅ |
| Momento de emisión | Al entregar o al cobrar, lo que ocurra primero. En ventas por internet, al pagar | Art. 14 | ✅ |
| Elementos opcionales | QR, código de barras, logo, eslogan, sitio web | Art. 36 | ✅ |
| Anulación (impresos) | Leyenda `ANULADA` manuscrita, impresa o con sello. Se conservan original y copia | Art. 41 (reformado por 739-2026) | ✅ |
| Copias | En sistemas computarizados no se exige papel carbón. La copia debe ser idéntica al original | Art. 38 | ✅ |
| "La factura es beneficio de todos, exíjala" | Una búsqueda de texto completo **no la encuentra** en el Acuerdo 481-2017 original, ni en el consolidado SAR, ni en el 739-2026. Algunas guías comerciales la dan por obligatoria y aparece en facturas reales | Búsqueda en los textos de 1.1, 1.6 y 1.7 · https://github.com/JorgePadilla/invoicehn (⚠️) | ❓ |
| Desglose 15 % / 18 % | La norma exige "subtotales... por tarifa o alícuota" y "discriminación de los impuestos por tarifa". No da los rótulos. Práctica habitual: "Importe Exento", "Importe Exonerado", "Importe Gravado 15%", "Importe Gravado 18%", "ISV 15%", "ISV 18%", "Total" | Arts. 11 num. 1 lit. h–i | ✅ obligación / ⚠️ rótulos |

---

## 6. Notas de Crédito (06) y de Débito (07)

| # | Requisito | Detalle | Fuente | Estado |
|---|---|---|---|---|
| 6.1 | Formato | Datos del emisor (igual que la factura), denominación "Nota de Crédito" o "Nota de Débito", CAI, fecha límite, número de 16 dígitos, rango y destino (`Original: Cliente` / `Copia: Obligado Tributario`). Datos de la imprenta solo si es preimpresa | Arts. 25 y 27 | ✅ |
| 6.2 | Datos del adquirente | Nombre o razón social **y RTN** del adquirente | Arts. 26 y 28 | ✅ |
| 6.3 | Documento de origen | **CAI**, **número correlativo** y **fecha de emisión** del comprobante al que se aplica | Arts. 26 num. 3 y 28 num. 3 | ✅ |
| 6.4 | Motivo | "Motivo de la emisión del documento" | Arts. 26 num. 4 y 28 num. 4 | ✅ |
| 6.5 | Importes | Importe total **en letras y en números**. Discriminación de impuestos por tarifa (en la NC). Unidades. Moneda en lempiras o (L). Fecha de emisión | Arts. 26 y 28 | ✅ |
| 6.6 | Solo en la NC | Nombre, apellidos, identidad y **firma de quien recibe** la Nota de Crédito | Art. 26 num. 7 | ✅ |
| 6.7 | Solo en la ND | Descripción detallada del bien o servicio | Art. 28 num. 7 | ✅ |
| 6.8 | Propósito de la NC | Anular operaciones, aceptar devoluciones y conceder descuentos posteriores | Art. 4 num. 32 | ✅ |

---

## 7. ISV (Ley del Impuesto sobre Ventas, Decreto-Ley 24 y reformas)

| # | Requisito | Detalle | Fuente | Fecha consulta | Estado |
|---|---|---|---|---|---|
| 7.1 | Tasa general | 15 % (art. 6; tasas modificadas por el art. 16 del Decreto 278-2013) | Texto consolidado de la Ley del ISV, DGPT/SEFIN, 27-ago-2018: https://zsbahughsyqimyrqnyhz.supabase.co/storage/v1/object/public/law-pdfs/fiscal/1422-Ley-del-ISV-Texto-Consolidado-2018.pdf (copia alojada por un tercero de un documento oficial) · https://taxsummaries.pwc.com/honduras/corporate/other-taxes | 2026-12-12 | ✅ |
| 7.2 | 18 %: bebidas y tabaco | "cerveza, aguardiente, licor compuesto y otras bebidas alcohólicas, cigarrillos". Según la nota de la DGPT, **solo los cigarrillos** van al 18 %; los demás productos de tabaco van al 15 % | Ídem, art. 6 y nota 31 | 2026-12-12 | ✅ |
| 7.3 | 18 %: boletos aéreos | Boletos de transporte aéreo nacional e internacional en "clase ejecutiva, primera clase, clase de negocios o estándares similares" | Ídem, art. 6 | 2026-12-12 | ✅ |
| 7.4 | Exportaciones | Tasa cero | Ídem | 2026-12-12 | ✅ |
| 7.5 | Precio al consumidor final | "el impuesto será incluido en el precio final" (art. 7) | Ídem | 2026-12-12 | ✅ |
| 7.6 | **Redondeo** | "Cuando al calcular dicho gravamen, resulte una fracción menor de 0.005 de Lempira, deberá reducir el recargo hasta la cifra de centavos próxima inferior; [...] si la fracción citada es igual o mayor de 0.005 [...] podrá subirse [...] hasta la cifra de centavos próxima superior" (art. 9). Es un redondeo half-up a 2 decimales | Ídem, art. 9 | 2026-12-12 | ✅ |
| 7.7 | Copia desactualizada | La copia del TSC de la Ley del ISV muestra todavía 12 %/15 %. **No usarla** | https://www.tsc.gob.hn/biblioteca/index.php/leyes/14-ley-de-impuesto-sobre-venta | 2026-12-12 | ✅ (desactualizada) |
| 7.8 | Restaurantes | Las bebidas alcohólicas y la cerveza vendidas en restaurante se gravan al 18 %; los alimentos, al 15 %. La ley grava "importación o venta" de esos productos, sin excepción para el consumo en local | Inferencia del art. 6 | 2026-12-12 | ⚠️ |
| 7.9 | Propina | No se encontró regulación fiscal de la propina, ni sobre si es base del ISV | — | 2026-12-12 | ❓ |

---

## 8. Tasa turística (hoteles)

| # | Requisito | Detalle | Fuente | Fecha consulta | Estado |
|---|---|---|---|---|---|
| 8.1 | Tasa | "cuatro por ciento (4%) sobre el precio de alojamiento diario en hoteles", también sobre el arrendamiento de vehículos turísticos y las agencias de turismo receptivo (Decreto 131-98, art. 43) | https://www.sar.gob.hn/wp-content/uploads/2024/07/Ayuda-Declaracion-Jurada-Impuesto-Tasa-Por-Servicios-Turisticos-Codigo-259.pdf | 2026-12-12 | ✅ |
| 8.2 | Retención | Las empresas hoteleras "serán las responsables de retener y depositar este tributo". Quedan exceptuados las pensiones, hospedajes y hoteles de uso popular calificados por el IHT | Ídem | 2026-12-12 | ✅ |
| 8.3 | Declaración | Formulario SER-259 en la Oficina Virtual, dentro de los primeros 10 días calendario del mes siguiente | Ídem | 2026-12-12 | ✅ |
| 8.4 | ¿Va en la factura? | El Reglamento no lo menciona. Como es un tributo que se retiene al huésped, en la práctica se cobra y se muestra como línea aparte | — | 2026-12-12 | ❓ |
| 8.5 | ¿Se suma al ISV 15 %? | No se encontró una fuente que diga si el hospedaje paga ISV 15 % más la tasa del 4 %, ni sobre qué base se calcula cada uno | — | 2026-12-12 | ❓ |

---

## 9. Consumidor final y RTN del comprador

| # | Requisito | Detalle | Fuente | Estado |
|---|---|---|---|---|
| 9.1 | Definición | Persona natural o jurídica que compra para consumo propio | Art. 4 num. 12 | ✅ |
| 9.2 | Hasta L 10,000.00 | Basta el nombre e identificación, o la leyenda `CONSUMIDOR FINAL` | Art. 11 num. 2 lit. a | ✅ |
| 9.3 | Más de L 10,000.00 | Datos obligatorios: nombre, apellidos, tipo y número del documento de identidad, anotados en el espacio del RTN. SEFIN puede cambiar el monto por acuerdo general | Art. 11, penúltimo párrafo (consolidado) | ✅ |
| 9.4 | Crédito fiscal | Un comprador que necesita crédito fiscal o deducir costos debe tener su **RTN** en la factura, sin importar el monto | Art. 11 num. 1 lit. b | ✅ |

---

## 10. Facturación electrónica en Honduras, diciembre 2026

| # | Hecho | Detalle | Fuente | Fecha consulta | Estado |
|---|---|---|---|---|---|
| 10.1 | Base original | Desde 2017 existe el medio "Sistemas de Autorización de Emisión Electrónica" (CAEE) dentro del autoimpresor. Se activa cuando el SAR notifica la obligación (arts. 51, 54 y 57 originales) | Acuerdo 481-2017 | 2026-12-12 | ✅ |
| 10.2 | **Acuerdo 739-2026** | Regula los DFE: **JSON y JSON Schema**, **Firma Electrónica Avanzada** certificada por el SAR, **CAEE** según el algoritmo de los protocolos del SAR, transmisión por **API** en un plazo **máximo de 24 h**, representación gráfica con CAEE, **URL** de consulta y la leyenda obligatoria, y Documento Electrónico de Anulación (también 24 h). Crea la figura del "Prestador de Servicios de Emisión" | https://www.sar.gob.hn/download/acuerdo-no-739-2026/ | 2026-12-12 | ✅ |
| 10.3 | Obligatoriedad | **Todavía no hay fecha.** El SAR debe aprobar "un Acuerdo en donde se establezca la obligación". Puede hacer **pilotos** con un grupo reducido designado por acuerdo y definir por acuerdo qué tipos de DFE se emiten así. Los protocolos técnicos (catálogos, esquema, CAEE) también saldrán por acuerdo | Acuerdo 739-2026, arts. 57 y 58 | 2026-12-12 | ✅ |
| 10.4 | Mientras tanto | Siguen permitidos el autoimpresor por **sistema computarizado** y la máquina registradora "hasta que la Administración Tributaria establezca la obligación" | Acuerdo 739-2026, art. 61 | 2026-12-12 | ✅ |
| 10.5 | Al volverse obligatoria | No se podrán usar documentos de otra modalidad aunque el CAI siga vigente. Los no usados se notifican en 10 días hábiles | Acuerdo 739-2026, art. 76 | 2026-12-12 | ✅ |
| 10.6 | Oficina Virtual | Es un nuevo medio de autoimpresor (art. 51 num. 4). Es **obligatoria** para Recibos por Honorarios y Constancias de Donación (art. 53-A) | Acuerdo 739-2026 | 2026-12-12 | ✅ |
| 10.7 | Comunicación del SAR | 3-dic-2026: reunión del SAR con la CCIT sobre la "implementación de la facturación electrónica". El comunicado no da fechas | https://www.sar.gob.hn/2026/12/sar-fortalece-dialogo-con-sector-empresarial/ | 2026-12-12 | ✅ |
| 10.8 | Protocolos técnicos | Esquema JSON, catálogos, algoritmo CAEE y endpoints: **no publicados** a la fecha de consulta | — | 2026-12-12 | ❓ |
| 10.9 | Fuentes secundarias | Algunos sitios dicen que la factura electrónica ya es obligatoria para grandes y medianos contribuyentes. **Lo contradice la norma** (10.3) | https://www.einvoicestudio.com/compliance-map/hn · https://ivacalculator.com/honduras/factura-electronica/ (solo resultados de búsqueda) | 2026-12-12 | ⚠️ (descartado) |

---

## 11. Modalidades de impresión y registro del software

| # | Requisito | Detalle | Fuente | Estado |
|---|---|---|---|---|
| 11.1 | Modalidades | 1) Imprenta: formatos preimpresos por una imprenta certificada. 2) Autoimpresor | Art. 50 | ✅ |
| 11.2 | Medios de autoimpresor | Máquina registradora (tickets), sistema computarizado (independiente o en red), sistema de emisión electrónica y Oficina Virtual (desde 739-2026) | Art. 51 | ✅ |
| 11.3 | Requisitos técnicos del sistema computarizado | El software debe: (1) estar integrado al menos con un sistema contable o de inventarios; (2) tener seguridad y controles de auditoría; (3) garantizar la persistencia y disponibilidad inmediata de la información actual e histórica; (4) puede incluir código bidimensional; (5) generar archivos de texto para enviar al SAR por servicios web o intercambio de protocolo | Art. 53 | ✅ |
| 11.4 | Declaración jurada | El obligado presenta una declaración jurada de que su sistema cumple, antes de ser autorizado como autoimpresor | Art. 53 | ✅ |
| 11.5 | Registro del sistema | Cada sistema computarizado se registra: software, establecimiento del servidor y puntos de emisión | Art. 47 | ✅ |
| 11.6 | Prestador de servicios (DFE) | Debe inscribir su actividad ante el SAR y **aprobar pruebas de autorización**. El SAR publica una lista de prestadores aprobados. El sistema debe producir JSON, integrarse con contabilidad o inventario, tener auditoría y avisar si tiene pago electrónico | Acuerdo 739-2026, art. 54-A | ✅ |
| 11.7 | Contingencia | Un autoimpresor puede tener formatos preimpresos de imprenta para fallas | Art. 55 | ✅ |
| 11.8 | ¿Se certifica el software? | Antes de 739-2026 no se encontró una homologación previa del software por el SAR, solo la declaración jurada del contribuyente | — | ❓ |

---

## 12. Conservación y validación

| # | Requisito | Detalle | Fuente | Estado |
|---|---|---|---|---|
| 12.1 | Copias | Se conservan "según los plazos de prescripción que establece el Código Tributario". La representación gráfica de un DFE no es obligatorio conservarla | Art. 5 (reformado por 739-2026) | ✅ |
| 12.2 | Plazo en años | Se suele citar **5 años**, que era la regla del código anterior según la reforma de 2014. No se confirmó el artículo vigente del Decreto 170-2016 | Búsqueda, sin texto vigente leído | ❓ |
| 12.3 | Validador | El SAR tiene un "Validador de Documentos Fiscales" en la Oficina Virtual. Quien compra debe verificar los documentos que respaldan su crédito fiscal | Art. 39 · https://oficinavirtual.sar.gob.hn/fac/validador-doc-fiscales/ (enlace tomado de sar.gob.hn, no abierto) | ✅ |

---

## Decisiones de diseño para el prototipo

1. **Códigos de tipo de documento**: según el **texto consolidado vigente**: `01` Factura, `06` Nota de Crédito, `07` Nota de Débito. El prototipo **no emite** recibos. Si se necesita un "recibo", se documenta que el Recibo por Honorarios (`04`) solo se emite en la Oficina Virtual SAR. Los códigos 04, 05 y 08–12 se reconocen como referencia, sin emitirse. Los códigos `02` y `03` se rechazan.
2. **Número**: regex `^\d{3}-\d{3}-\d{2}-\d{8}$`. Se valida que el tipo coincida con el documento y que el número esté dentro del rango del CAI.
3. **CAI**: como no hay formato oficial, se valida en modo **permisivo**: alfanumérico con guiones, mayúsculas. Si no coincide con `^[0-9A-F]{6}(-[0-9A-F]{6}){4}-[0-9A-F]{2}$`, se muestra una **advertencia**, no un error. Se imprime exactamente como lo da el SAR.
4. **Vigencia**: se bloquea la emisión si `fecha_emisión > fecha_límite` o si se agota el rango. Se avisa 60 días antes de la fecha límite, que es la ventana de renovación del art. 59.
5. **ISV**: tasas `15` y `18`, más las categorías `exento`, `exonerado` y `tasa cero` (exportación). Se redondea el **impuesto por línea a 2 decimales con half-up** (art. 9). Los totales se suman de las líneas ya redondeadas. Que el redondeo sea por línea y no por total es una suposición ❓. El 18 % se marca por producto: cerveza, aguardiente, licores, otras bebidas alcohólicas, cigarrillos y boletos aéreos premium.
6. **Totales impresos**: Descuentos y rebajas, Importe Exento, Importe Exonerado, Importe Gravado 15 %, Importe Gravado 18 %, ISV 15 %, ISV 18 % y Total, con el **total en letras** (exigido en ventas con crédito fiscal y en NC/ND; se imprime siempre) y la moneda "L".
7. **Leyendas fijas**: `Original: Cliente` / `Copia: Obligado tributario emisor`; `CONSUMIDOR FINAL` cuando no hay RTN; `ANULADA` en anulaciones. "La factura es beneficio de todos, exíjala" queda como **texto opcional configurable, activado por defecto**: no se encontró base normativa, pero es práctica común y el art. 36 permite eslóganes.
8. **Consumidor final**: si el total es mayor que **L 10,000.00** y no hay RTN, se exigen el nombre, el tipo de documento y su número. El umbral es configurable.
9. **Exonerados**: tres campos opcionales: No. Orden de Compra Exenta, No. Constancia del Registro de Exonerados y No. Registro SAG. Si se llena cualquiera, las líneas pasan a "exonerado".
10. **NC/ND**: se exigen el CAI, el número y la fecha del documento de origen, el motivo y el RTN del adquirente. En la NC se deja un espacio para el nombre, la identidad y la firma de quien recibe.
11. **Tasa turística**: módulo opcional para hoteles: 4 % sobre el alojamiento, en una **línea separada "Tasa turística 4 %"** fuera de la base del ISV. Que no se sume al ISV es una suposición ❓, configurable.
12. **Datos de la imprenta**: no se imprimen, porque el prototipo es autoimpresor por sistema computarizado.
13. **Preparación para DFE (739-2026)**: el modelo de datos guarda cada documento de forma que pueda serializarse a JSON. Se reservan campos `caee`, `url_validacion` y `firma`. La leyenda de representación gráfica se agrega cuando el SAR publique los protocolos. **No** se implementa el CAEE ni la transmisión hasta entonces.
14. **Auditoría**: los documentos son inmutables una vez emitidos; las correcciones se hacen con NC/ND o anulación. Hay una bitácora de cambios (art. 53 num. 2–3) y los datos se conservan como mínimo 5 años, plazo supuesto ❓.

---

### Fuentes que solo aparecieron en búsquedas (no se pudieron abrir o no se usaron como base)
- https://fedex.com/content/dam/fedex/lac-latin-america/downloads/2024/HN_ES_2024_9_pdf_NA_freight-invoice_cus.pdf (403)
- https://www.vatupdate.com/2026/08/11/honduras-e-invoicing-e-reporting-country-booklet/ (403)
- https://consortiumlegal.com/2022/09/06/consideraciones-importantes-respecto-a-los-documentos-fiscales-en-honduras/
- https://invoicedataextraction.com/blog/honduras-invoice-requirements (abierta, secundaria: confirma el código 01, el formato de 16 dígitos y el umbral de L 10,000)
