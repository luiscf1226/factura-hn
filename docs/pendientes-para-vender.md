# Pendientes para vender FacturaHN

El prototipo demuestra el flujo completo, pero **no es un sistema de facturación autorizado**. Esto es lo que falta, por prioridad.

## 1. Autorización ante el SAR (bloqueante)

- [ ] **Definir la modalidad**: autoimpresor / sistema computarizado (Reglamento, arts. 46 a 53), o imprenta para documentos preimpresos. Cada cliente solicita su autorización de impresión y su **CAI** por punto de emisión y tipo de documento (SAR-927/924, Oficina Virtual).
- [ ] **Registro del sistema / software**: confirmar con el SAR los requisitos vigentes para un proveedor de software de facturación (auditoría, bitácora de cambios del art. 53 num. 2–3, controles de correlativo e inalterabilidad).
- [ ] **Bitácora de auditoría** inmutable: quién emitió, anuló o cambió qué y cuándo. Hoy los documentos no se editan, pero no hay registro de usuario.
- [ ] **Anulación** con leyenda "ANULADA", conservando original y copia (hoy el modelo tiene `estado: "anulado"`, pero no hay flujo).
- [ ] **Moneda extranjera**: tasa de cambio del día e importe en lempiras (art. 11).

## 2. Facturación electrónica (Acuerdo 739-2026)

- [ ] El Acuerdo 739-2026 (La Gaceta 7-dic-2026) entra en vigor ~6-ene-2027, pero **no hay fecha de obligatoriedad**: depende de un acuerdo posterior del SAR (art. 57). Hay que vigilar los acuerdos y los pilotos.
- [ ] Cuando se publiquen los protocolos (art. 58): JSON, **firma electrónica avanzada**, **CAEE**, URL de validación, transmisión en 24 h y anulación electrónica. Se activa `hn-2027-e1` y se implementa el adaptador de transmisión. También hay que evaluar registrarse como **Prestador de Servicios de Emisión**.
- [ ] Desde el 739-2026, el **recibo por honorarios (04)** se emite en la Oficina Virtual del SAR: hay que confirmar si un sistema propio puede seguir emitiéndolo.

## 3. Valores verificados en fuentes oficiales (13-dic-2026)

Cada valor que estaba marcado VERIFICAR se cotejó con el texto oficial: Reglamento del Régimen de Facturación (texto consolidado del SAR), Ley del ISV, Código Tributario, La Gaceta (TSC), SEFIN y SAR. Los sitios secundarios solo se usaron para encontrar el documento oficial.

- **Confirmado**: la norma dice lo mismo que usa el código. Se quitó la marca VERIFICAR.
- **Corregido**: la norma dice otra cosa. Se cambió el código y se agregó prueba.
- **Sin fuente**: la norma no lo dice o no se halló texto oficial. En el código queda la marca `SIN FUENTE OFICIAL` con el porqué.

| # | Valor | Estado | Resultado | Fuente oficial |
|---|---|---|---|---|
| 1 | Formato del CAI 6-6-6-6-6-2 (32 hex), solo advertencia | **Sin fuente** | El art. 4 num. 7 solo dice “serie alfanumérica generada electrónicamente”; no fija estructura. La guía del SAR muestra un CAI con ese formato (ejemplo, no regla). Se mantiene como advertencia. | [Reglamento art. 4 num. 7](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) · [Guía SAR 2025, p. 11](https://www.sar.gob.hn/download/ayuda-solicitud-de-autorizacion-de-impresion-por-imprenta-y-auto-impresor-2025/) |
| 2 | Vigencia máxima del CAI: 1 año | **Corregido** | 1 año de calendario, de fecha a fecha (la guía muestra “12 Meses”). Antes validábamos 365 días, que se queda corto en año bisiesto: ahora `vigenciaMaximaMeses: 12`. | [Reglamento art. 62](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) · [Guía SAR](https://www.sar.gob.hn/download/ayuda-solicitud-de-autorizacion-de-impresion-por-imprenta-y-auto-impresor-2025/) |
| 3 | Alerta y renovación 2 meses antes de la fecha límite | **Confirmado** | “dentro de los dos (2) meses previos a la fecha límite de emisión”. | [Reglamento art. 59](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) |
| 4 | Redondeo del ISV: mitad arriba a 0.005 | **Confirmado** | Menos de 0.005 baja; 0.005 o más sube. | [Ley ISV art. 9](https://www.sar.gob.hn/download/texto-consolidado-ley-del-impuesto-sobre-ventas-decreto-ley-numero-24-actualizado-hasta-el-decreto-legislativo-no-59-2022/) |
| 5 | Redondeo por línea (no por total) | **Sin fuente** | Ni la Ley ISV ni el Reglamento de Facturación dicen si es por línea o por total. Queda por línea como decisión de diseño; confirmar con contador. | [Ley ISV art. 9](https://www.sar.gob.hn/download/texto-consolidado-ley-del-impuesto-sobre-ventas-decreto-ley-numero-24-actualizado-hasta-el-decreto-legislativo-no-59-2022/) · [Reglamento](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) |
| 6 | ISV 15 % tasa general | **Confirmado** | Vigente; no se halló reforma de tasas 2023–2026. | [Ley ISV art. 6](https://www.sar.gob.hn/download/texto-consolidado-ley-del-impuesto-sobre-ventas-decreto-ley-numero-24-actualizado-hasta-el-decreto-legislativo-no-59-2022/) · [SAR Generalidades ISV jun-2026](https://www.sar.gob.hn/wp-content/uploads/2026/07/Generalidades-Impuesto-Sobre-Ventas.pdf) |
| 7 | ISV 18 % en boletos aéreos solo clase superior a la económica | **Confirmado** (ley) | La ley grava al 18 % los boletos “en clase ejecutiva, primera clase, clase de negocios o estándares similares”. El cuadro del SAR dice 18 % sin distinguir clase: prevalece la ley. Se corrigió la cita (art. 6, no 15). | [Ley ISV art. 6](https://www.sar.gob.hn/download/texto-consolidado-ley-del-impuesto-sobre-ventas-decreto-ley-numero-24-actualizado-hasta-el-decreto-legislativo-no-59-2022/) · [SAR Generalidades ISV](https://www.sar.gob.hn/wp-content/uploads/2026/07/Generalidades-Impuesto-Sobre-Ventas.pdf) |
| 8 | Tasa turística 4 % sobre alojamiento; la retiene el hotel | **Confirmado** | 4 % del precio de alojamiento diario; el hotel retiene y entera (form. 259). Excepción nueva anotada: hoteles y hospedajes de uso popular calificados por el IHT. | [Decreto 131-98 art. 43, citado en guía SAR 259](https://www.sar.gob.hn/wp-content/uploads/2024/07/Ayuda-Declaracion-Jurada-Impuesto-Tasa-Por-Servicios-Turisticos-Codigo-259.pdf) |
| 9 | Tasa turística fuera de la base del ISV y aparte en la factura | **Sin fuente** | Ni el art. 43, ni la Ley ISV, ni el Reglamento dicen cómo se presenta ni si integra la base. Se deja aparte como decisión de diseño. | [Guía SAR 259](https://www.sar.gob.hn/wp-content/uploads/2024/07/Ayuda-Declaracion-Jurada-Impuesto-Tasa-Por-Servicios-Turisticos-Codigo-259.pdf) · [Reglamento](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) |
| 10 | Leyenda “La factura es beneficio de todos, exíjala” | **Sin fuente** | No aparece en el Reglamento ni en el 739-2026. Queda opcional. | [Reglamento](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) · [Acuerdo 739-2026](https://www.sar.gob.hn/download/acuerdo-no-739-2026/) |
| 11 | Recibo por honorarios (04) solo por Oficina Virtual | **Confirmado** | Obligatorio por Oficina Virtual (art. 53-A nuevo, art. 47). Rige 30 días después del 7-dic-2026; no hay fecha exacta publicada (cálculo: ~6-ene-2027). | [Acuerdo 739-2026 arts. 2, 4 y 47](https://www.sar.gob.hn/download/acuerdo-no-739-2026/) |
| 12 | Consumidor final: identificar si excede L 10,000 | **Confirmado** | “excediera la suma de diez mil Lempiras”: mayor estricto (el código ya compara con `>`). El 739 no cambió este párrafo. | [Reglamento art. 11](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) |
| 13 | Ticket tipo 09, mínimo 10 dígitos | **Confirmado** | “como mínimo de diez (10) dígitos… 09=Ticket”. | [Reglamento art. 17 num. 4 (Acuerdo 609-2017)](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) |
| 14 | Conservación 5 años | **Confirmado** | 5 años si está inscrito en el RTN, 7 en los demás casos. Cita corregida a art. 63 num. 3. | [Código Tributario arts. 58, 63 y 144](https://www.sar.gob.hn/download/texto-actualizado-codigo-tributario-decreto-170-2016-hasta-el-decreto-180-2020-preparado-por-el-departamento-de-asesoria-y-procuracion-legal-de-la-dnj/) |
| 15 | OCE: la emite DGEFFA (SEFIN); se tramita en PAMEH | **Confirmado** | “documento con una numeración correlativa emitido por la DGEFFA”. PAMEH es el mecanismo electrónico de la DGEFFA. | [Acuerdo 143-2025 art. 3 nums. 21–22](https://www.tsc.gob.hn/web/leyes/Acuerdo-143-2025.pdf) |
| 16 | OCE / constancia / registro SAG en la factura | **Confirmado** | Número correlativo de la OCE, de la Constancia del Registro de Exonerados o del registro SAG, según corresponda. | [Reglamento arts. 10 num. 8 y 11 num. 4](https://www.sar.gob.hn/download/texto-consolidado-reglamento-del-regimen-de-facturacion-otros-documentos-fiscales-y-registro-fiscal-de-imprentas-contenido-en-el-acuerdo-481-2017-segun-acuerdos-609-2017-725-2018-y-817-2018/) |
| 17 | OCE: formato del número y vigencia | **Sin fuente** | El Acuerdo 143-2025 solo dice “numeración correlativa” y no fija vigencia. El número queda como campo libre sin validación. | [Acuerdo 143-2025](https://www.tsc.gob.hn/web/leyes/Acuerdo-143-2025.pdf) |
| 18 | Reporte trimestral del vendedor (sector agroindustrial) | **Confirmado** | Dentro de 10 días después de cada trimestre, con el número de la OCE. Para otros sectores, sin fuente. | [Acuerdo 222-2020 art. 37](https://sag.gob.hn/wp-content/uploads/2026/02/ACUERDO-No.-222-2020-01-abril-2020-Instructivo-Consolidado.pdf) |
| 19 | Salario mínimo promedio 2026: L 14,917.20 | **Confirmado** | Comunicado SAR-19-2026 (Acuerdo SETRASS 233-2026, La Gaceta 37,129). | [SAR-19-2026](https://www.sar.gob.hn/wp-content/uploads/2026/05/COMUNICADO-SAR-19-2026.png) · [Tabla Trabajo 2026](https://www.trabajo.gob.hn/wp-content/uploads/2026/05/TABLA-SALARIO-MINIMO-2026-.pdf) |
| 20 | Multas L 1,491.72 a L 149,172 | **Corregido** | Los tramos y el cálculo cuadran, pero L 149,172 no es tope: con ingresos de más de L 100 millones la multa sube (+1 % de un SMP por cada L 500,000). La landing ya lo dice. | [Código Tributario art. 160 num. 1](https://www.sar.gob.hn/download/texto-actualizado-codigo-tributario-decreto-170-2016-hasta-el-decreto-180-2020-preparado-por-el-departamento-de-asesoria-y-procuracion-legal-de-la-dnj/) |
| 21 | Cierre del establecimiento por reincidencia | **Confirmado** | 1.ª vez multa; 1.ª reincidencia multa + 50 %; nueva reincidencia cierre temporal indefinido. | [Código Tributario art. 161](https://www.sar.gob.hn/download/texto-actualizado-codigo-tributario-decreto-170-2016-hasta-el-decreto-180-2020-preparado-por-el-departamento-de-asesoria-y-procuracion-legal-de-la-dnj/) |
| 22 | Reformas a Ley ISV (post 59-2022) y Código Tributario (post 180-2020) | **Sin fuente** de reforma | No se halló ningún decreto que cambie tasas ISV ni los arts. 160–161 (solo exoneraciones, amnistías e interpretaciones). Es una búsqueda exhaustiva, no prueba: falta revisar el Presupuesto 2026 (Decreto 62-2026). | [Lista de leyes SAR](https://www.sar.gob.hn/download-category/leyes-de-facturacion/) |
| 23 | Régimen simplificado: hasta L 250,000 | **Confirmado** | Un solo establecimiento y ventas gravadas ≤ L 250,000 anuales. | [Ley ISV art. 11-A](https://www.sar.gob.hn/download/texto-consolidado-ley-del-impuesto-sobre-ventas-decreto-ley-numero-24-actualizado-hasta-el-decreto-legislativo-no-59-2022/) |
| 24 | Tercera edad: restaurante 25 %, hotel 30 % L-V / 20 % S-D, pasajes 25 %, espectáculos 50 %, medicinas 25 %, profesionales 25 % | **Confirmado** | Art. 30 nums. 4, 3, 2, 1, 6 y 11 (texto original 2007; el 59-2023 los mantiene). Vigencia corregida a 21-jul-2007. | [Decreto 199-2006 art. 30](https://www.sar.gob.hn/download/decreto-199-2006-no-31361-del-21-de-julio-de-2007-contentivo-de-la-ley-integral-de-proteccion-al-adulto-mayor-y-jubilados/) |
| 25 | Tercera edad: hospitales y clínicas 25 % | **Corregido → 20 %** | “Descuento del veinte por ciento (20%) en facturas por servicios de salud brindados en hospitales y clínicas privadas”. | [Decreto 199-2006 art. 30 num. 5](https://www.sar.gob.hn/download/decreto-199-2006-no-31361-del-21-de-julio-de-2007-contentivo-de-la-ley-integral-de-proteccion-al-adulto-mayor-y-jubilados/) · [Decreto 59-2023](https://tsc.gob.hn/web/leyes/Decreto-59-2023.pdf) |
| 26 | Cuarta edad: restaurante 35, hotel 35/25, pasajes 35, espectáculos 60, salud 30, medicinas 40, profesionales 30 | **Confirmado** | Leídos numeral por numeral; no hay columnas cruzadas. Vigente desde 14-feb-2024 (La Gaceta 36,460). | [Decreto 59-2023 art. 30](https://tsc.gob.hn/web/leyes/Decreto-59-2023.pdf) |
| 27 | Servicios públicos: 25 % tercera / 35 % cuarta, sin tope mensual | **Confirmado** | “en cualquier valor mensual de la factura total”. Cable: 30 % / 40 %. Vigente desde 19-ene-2026. | [Decreto 45-2025 art. 31](https://tsc.gob.hn/web/leyes/Decreto-45-2025.pdf) |
| 28 | Discapacidad: hotel 20, restaurante 20, espectáculos 50, medicinas 20, urbano 25, aéreo/marítimo 30, hospitales 20 | **Confirmado** | Art. 53 nums. 10, 11, 4, 5, 1, 3 y 8. Los nums. 6–9 sí están en la ley (no solo en la cartilla). | [Decreto 160-2005 art. 53](https://www.tsc.gob.hn/web/leyes/LEY%20DE%20EQUIDAD%20Y%20DESARROLLO%20INTEGRAL%20PARA%20LAS%20PERSONAS%20CON%20DISCAPACIDAD..pdf) |
| 29 | Discapacidad: fecha de vigencia | **Sin fuente** | Antes decía 2005-01-01 (imposible). Rige 20 días después de su publicación en La Gaceta (art. 84) y el PDF del TSC no trae esa fecha. Se usa 30-sep-2005 (sanción) como aproximación. | [Decreto 160-2005 art. 84](https://www.tsc.gob.hn/web/leyes/LEY%20DE%20EQUIDAD%20Y%20DESARROLLO%20INTEGRAL%20PARA%20LAS%20PERSONAS%20CON%20DISCAPACIDAD..pdf) |
| 30 | Deducción de renta 50 % (adulto mayor) / 100 % (discapacidad) | **Confirmado** | “deducir de la renta bruta… el cincuenta por ciento (50%)” / “el cien por ciento (100%)”. | [Decreto 199-2006 art. 33](https://www.sar.gob.hn/download/decreto-199-2006-no-31361-del-21-de-julio-de-2007-contentivo-de-la-ley-integral-de-proteccion-al-adulto-mayor-y-jubilados/) · [Decreto 160-2005 art. 54](https://www.tsc.gob.hn/web/leyes/LEY%20DE%20EQUIDAD%20Y%20DESARROLLO%20INTEGRAL%20PARA%20LAS%20PERSONAS%20CON%20DISCAPACIDAD..pdf) |
| 31 | Dictamen de julio 2026 sobre adulto mayor | **Sin fuente** | Solo en prensa (La Tribuna, 30-jul-2026). No se halló decreto en La Gaceta/TSC. No se cambia nada hasta que se publique. | — |
| 32 | Reembolso de SEDESOL o tercero pagador | **Sin fuente** | Ninguna norma revisada prevé reembolso; el comercio absorbe y deduce de renta. | [Decreto 199-2006 art. 33](https://www.sar.gob.hn/download/decreto-199-2006-no-31361-del-21-de-julio-de-2007-contentivo-de-la-ley-integral-de-proteccion-al-adulto-mayor-y-jubilados/) |

### Lo que sigue pendiente

- [ ] Redondeo por línea o por total y presentación de la tasa turística: confirmarlos con un contador (la norma no lo dice).
- [ ] Tasa turística: excluir los hoteles de uso popular calificados por el IHT (hoy se aplica a todo emisor de giro hotel).
- [ ] OCE: formato, vigencia y reporte de ventas exoneradas fuera del sector agroindustrial (falta un reporte exportable con OCE, RTN y cliente).
- [ ] Fecha de publicación del Decreto 160-2005 en La Gaceta, para la vigencia exacta de los descuentos por discapacidad.
- [ ] Vigilar en La Gaceta el dictamen de julio 2026 sobre adulto mayor y el Presupuesto 2026 (Decreto 62-2026).
- [ ] Descuentos por discapacidad que la semilla no trae (consultas, cirugías, odontología, transporte interurbano): se pueden agregar desde la pantalla de Descuentos.

## 4. Datos y plataforma

- [ ] **Base de datos** en la nube (Postgres o similar). Basta con implementar `Repositorio` (`src/datos/repositorio.ts`). `emitir()` debe ser una **transacción con bloqueo del talonario** para que dos cajas no tomen el mismo correlativo.
- [ ] **Cuentas de usuario**, roles (dueño, cajero, contador) y multiempresa con aislamiento por negocio.
- [ ] **Respaldo** automático y exportación. **Conservación mínima de 5 años** (Código Tributario arts. 58 y 144), con retención y borrado controlados.
- [ ] Funcionamiento **sin conexión** para cajas y sincronización posterior.
- [ ] Generación de PDF en el servidor, envío por correo o WhatsApp, y numeración y copias impresas.
- [ ] Libro de ventas y reportes para la declaración de ISV (formulario 201) y la de la tasa turística (SER-259).
- [ ] Importación de catálogos e inventario.

## 5. Legal y comercial

- [ ] **Términos y condiciones**, política de privacidad (datos de clientes y beneficiarios: DNI, carnés) y contrato de servicio con niveles de soporte.
- [ ] **Revisión con un contador o abogado tributario** de las leyendas, el desglose, las notas de crédito y débito, las exoneraciones y los descuentos de ley.
- [ ] Precios reales (los de la landing son ejemplos) y facturación de la propia suscripción.
- [ ] Soporte por WhatsApp y manual de uso por giro.

## 6. Calidad

- [ ] Pruebas E2E en CI (hoy `e2e/flujo.mjs` se corre a mano) y pruebas de accesibilidad.
- [ ] Monitoreo de errores en producción.
