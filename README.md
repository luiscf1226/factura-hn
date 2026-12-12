# FacturaHN

Prototipo de facturación para negocios en Honduras (hoteles, restaurantes, tiendas y servicios profesionales), pensado para el **Régimen de Facturación del SAR** (Acuerdo 481-2017 y reformas).

**Producción:** https://factura-hn-one.vercel.app
(El dominio `factura-hn.vercel.app` pertenece a otro proyecto de Vercel. Vercel asignó `factura-hn-one` a este.)

> Es un prototipo: **no está autorizado ni registrado ante el SAR**, no envía nada al SAR y los datos se guardan en el navegador. Los CAI y RTN de la demo son ficticios. Ver [`docs/pendientes-para-vender.md`](docs/pendientes-para-vender.md).

## Qué hace

- **Multi-negocio**: varios emisores con RTN validado (14 dígitos), razón social, nombre comercial, casa matriz, establecimientos y puntos de emisión. Plantillas por giro (hotel con tasa turística y datos del huésped, restaurante con 18 % en alcohol y mesa/mesero, comercio con exentos, servicios con período).
- **Talonarios**: CAI, rango `000-001-01-00000001`, fecha límite (máximo 1 año), correlativo automático, **bloqueo** fuera de rango o después de la fecha, y alertas configurables por %, por N números y por días (60 días por defecto, art. 59).
- **Documentos**: factura (01), recibo por honorarios (04), nota de crédito (06) y nota de débito (07). Las notas referencian el documento original (CAI, número, fecha y motivo). Consumidor final, con nombre e identidad obligatorios arriba de L 10,000.
- **Impuestos** por línea: ISV 15 %, ISV 18 %, exento, exonerado (OCE / constancia / registro SAG) y alícuota cero. Descuentos comerciales, desglose por tipo y **total en letras** ("UN MIL DOSCIENTOS LEMPIRAS CON 50/100").
- **Descuentos de ley** (tercera y cuarta edad, discapacidad): catálogo configurable y versionado, con carga manual o desde JSON/CSV/API. Ver [`docs/descuentos.md`](docs/descuentos.md).
- **Impresión tamaño carta / PDF** con CAI, rango, fecha límite, leyendas y "Original: cliente / Copia: obligado tributario emisor".
- **Panel del mes**: ventas, ISV 15 %, ISV 18 %, exento, exonerado, alícuota cero, tasa turística, número de documentos, descuentos de ley, deducible de renta y alertas de talonarios.
- **Probar demo**: carga un hotel y un restaurante con talonarios, clientes y 11 documentos. **Reiniciar demo** los vuelve a cargar.
- **Landing de venta** en `/`, con CTA a la demo y a WhatsApp.

## Cómo correrlo

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # pruebas unitarias (vitest)
npm run lint
npm run build
# E2E (usa el Playwright instalado en el sistema):
node e2e/flujo.mjs http://localhost:3000 docs/capturas
```

Requiere Node 20 o superior. No necesita cuentas ni llaves.

## Arquitectura

```
src/
  fiscal/            # motor fiscal puro (sin UI ni almacenamiento)
    reglas/          # versiones de reglas: hn-2026-v1 (activa), hn-2027-e1 (739-2026, desactivada)
    calculo.ts       # ISV por línea, descuentos, cargos, totales en centavos enteros
    numeracion.ts    # 000-001-01-00000001, RTN, CAI
    talonario.ts     # siguiente número, bloqueo, alertas
    emision.ts       # valida el borrador contra las reglas y arma el documento inmutable
    letras.ts        # total en letras
  descuentos/        # descuentos de ley: catálogo versionado + adaptadores JSON/CSV/API
  datos/
    repositorio.ts   # interfaz Repositorio (async) + implementación localStorage
    demo.ts          # datos de ejemplo
  dominio/           # tipos de negocio, fechas (UTC-6), resumen del mes
  plantillas/        # plantillas por giro
  app/               # Next.js App Router: landing y /app/*
```

- **Reglas fiscales versionadas**: tasas, formatos, tipos de documento, campos obligatorios y leyendas viven en `src/fiscal/reglas/*.ts`. Cada documento guarda la `reglasVersion` con que se emitió. Agregar una versión no obliga a tocar la UI ni el cálculo. Ver [`docs/reglas-fiscales.md`](docs/reglas-fiscales.md).
- **Persistencia intercambiable**: la app solo usa la interfaz `Repositorio`. Para pasar a una base de datos se implementa esa interfaz y se cambia `obtenerRepositorio()`.
- **Dinero** en centavos enteros, con redondeo mitad arriba al centavo (Ley ISV art. 9).

## Documentación

- [`docs/requisitos-sar.md`](docs/requisitos-sar.md): cada requisito con su fuente, fecha de consulta y estado.
- [`docs/investigacion-sar-dic2026.md`](docs/investigacion-sar-dic2026.md): informe con los parámetros oficiales.
- [`docs/reglas-fiscales.md`](docs/reglas-fiscales.md): módulo de reglas y cómo agregar una versión.
- [`docs/descuentos.md`](docs/descuentos.md): descuentos de ley.
- [`docs/pendientes-para-vender.md`](docs/pendientes-para-vender.md): lo que falta para venderlo.
- [`docs/capturas/`](docs/capturas): capturas de producción, desktop 1280 y móvil 390.

Contacto: [WhatsApp +504 9534-1606](https://wa.me/50495341606)
