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

## 3. Valores que hay que confirmar (marcados VERIFICAR en el código)

- [ ] Formato del **CAI** (la norma no lo fija; validamos con advertencia).
- [ ] Redondeo del ISV **por línea o por total** (usamos por línea, mitad arriba).
- [ ] **Tasa turística 4 %**: cómo se presenta en la factura y si va fuera de la base del ISV.
- [ ] **ISV 18 % en boletos aéreos**: solo clase superior a la económica (texto de ley) o todos (cuadro del SAR).
- [ ] Leyenda "La factura es beneficio de todos, exíjala": no aparece en la norma; es opcional.
- [ ] **OCE**: formato de numeración, vigencia y reporte del vendedor (Acuerdo 143-2025; informe trimestral en sector agroindustrial, Acuerdo 222-2020 art. 37). Por ahora el número es campo libre, sin validación. Falta un reporte exportable de ventas exoneradas con OCE, RTN y cliente.
- [ ] **Descuentos de ley**: cotejar los porcentajes de cuarta edad (Decreto 59-2023) con el PDF, los numerales 6 a 9 del art. 53 de la Ley de Discapacidad y el dictamen de julio 2026 sobre adulto mayor. Confirmar si algún cliente tiene un convenio con un tercero pagador (no hay reembolso de SEDESOL documentado).
- [ ] Umbral de consumidor final (L 10,000): confirmar que no cambió.
- [ ] Reformas a la Ley del ISV posteriores a 2022 y al Código Tributario posteriores a 2020.
- [ ] Montos de multas (art. 160): se calcularon con el salario mínimo promedio 2026 (L 14,917.20). La landing los marca como referencia.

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
