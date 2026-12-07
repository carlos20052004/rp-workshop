# RP Workshop

App web sencilla para llevar clientes y hojas de reparación del taller. Está pensada
para usarse desde el móvil, con diseño en negro y rojo, y guarda los datos en el propio
navegador (no necesita servidor ni base de datos).

## Qué incluye

- **Inicio**: portada con la foto del taller y tres accesos (Hojas de reparación, Clientes y
  Copias). Al pulsar el logo también se vuelve aquí.
- **Clientes**: alta, edición, búsqueda y borrado de clientes, con su historial.
- **Reparaciones**: historial de hojas con búsqueda por cliente/matrícula, filtro por rango
  de fechas, orden por fecha, detalle completo de cada hoja (cliente, vehículo, estado,
  materiales, total y fechas), edición y descarga en PDF.
- **Copias**: copia completa (clientes + reparaciones) para descargar y restaurar, además de
  descargas separadas de clientes o reparaciones en JSON.
- **Autocompletado**: el cliente y la matrícula de una reparación solo se pueden elegir
  entre los clientes ya creados.
- **Materiales**: lista de materiales/conceptos con precio y total calculado automáticamente
  (también se puede escribir el total a mano).
- **Estado de la hoja**: cada reparación puede estar **pendiente** (luz naranja), **activa**
  (luz verde) o **finalizada** (punto gris). Se elige al crear la hoja y se puede cambiar
  desde **Editar**.
- **PDF**: cada hoja se genera en el propio móvil con los datos del cliente, el vehículo,
  los materiales y el total, lista para enviar al cliente.

## Requisitos

- Node.js 20 o superior (probado con Node 26 LTS).
- No hace falta conexión a internet para usar la app: las fuentes y las imágenes van incluidas.

## Puesta en marcha

```bash
npm install
npm run dev
```

Abre la dirección que muestra la terminal (normalmente `http://localhost:5173`).

## Compilar para publicar

```bash
npm run build
```

Se genera la carpeta `dist/` con la app lista para subir a cualquier hosting estático
(Netlify, Vercel, GitHub Pages, un hosting normal...). También se puede abrir en local con:

```bash
npm run preview
```

## Dónde se guardan los datos

Los datos se guardan en el **localStorage del navegador** del dispositivo, bajo la clave
`rpworkshop.db.v1`.

Importante:

- Cada móvil/ordenador/navegador tiene sus propios datos; **no se sincronizan solos**.
- Si se borran los datos del navegador, se pierden los del taller.
- Para pasar los datos a otro dispositivo o hacer una copia, usa **Copias → Descargar
  copia**, y en el otro dispositivo **Restaurar copia** con ese archivo.
- En **Copias** también puedes descargar solo los clientes o solo las reparaciones en JSON.
  Esos archivos parciales son para consulta o para pasarlos a otro programa; para restaurar
  en la app hay que usar la copia completa.

Restaurar una copia **reemplaza todos los datos actuales**, así que haz una exportación
antes si tienes dudas.

Si otra persona prueba la web publicada desde su móvil, todo lo que cree se guarda en **su**
móvil, no en el tuyo. Para pasarte esos datos puede usar **Copias → Descargar copia** y
enviarte el JSON; tú lo restauras en tu dispositivo (o en tu copia publicada) y ya trabajas
con esos datos. Ten en cuenta que restaurar reemplaza tus datos actuales, así que haz antes
tu propia copia si los necesitas.

## Uso rápido

1. En **Clientes**, crea el cliente con su matrícula, teléfono, bastidor, motor y kilómetros.
2. En **Reparaciones**, pulsa **Nueva hoja** (o **Crear la primera hoja** si el historial está
   vacío) y empieza a escribir el nombre o la matrícula para elegir el cliente.
3. Añade fecha, kilómetros y los materiales con sus precios. El total se calcula solo.
4. Guarda la hoja o descárgala directamente en PDF. Si los kilómetros son mayores que los
   del cliente, se actualizan solos.
5. Consulta todo en **Reparaciones**, con búsqueda, rango de fechas, orden por fecha, detalle
   completo, edición y descarga en PDF de cada hoja.
6. Entra en **Copias** para descargar una copia de seguridad completa o restaurarla.

## Datos de prueba

El archivo `public/datos-prueba.json` contiene 6 clientes y 9 hojas de reparación de ejemplo,
con los tres estados y fechas repartidas.

La forma más rápida de cargarlos es entrar en **Copias → Cargar datos de ejemplo** y confirmar.

También puedes descargar el archivo
(**https://carlos20052004.github.io/rp-workshop/datos-prueba.json**, o en local
`public/datos-prueba.json`) y restaurarlo desde **Copias → Restaurar copia**.

En ambos casos se reemplazan los datos actuales: haz antes una copia si tienes datos reales.

## Publicar en GitHub Pages

La app ya está publicada en:

**https://carlos20052004.github.io/rp-workshop/**

El repositorio incluye un flujo de trabajo (`.github/workflows/deploy.yml`) que compila y
publica la app automáticamente cada vez que se sube un cambio a `main`.

Para publicar el proyecto desde cero en otra cuenta:

1. Crea un repositorio público en GitHub (Pages gratis requiere repo público, o cuenta de
   pago si es privado).
2. Sube el proyecto:

   ```bash
   git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
   git push -u origin main
   ```

3. En GitHub entra en **Settings → Pages** y elige **Source: GitHub Actions**.
4. La primera publicación tarda un par de minutos. La URL será
   `https://TU_USUARIO.github.io/TU_REPO/`.
5. Para actualizar, haz `git push` a `main` y espera a que termine la acción.

La app usa rutas con `#/` y rutas relativas, así que funciona igual en la raíz de un dominio
o en una subcarpeta como la de GitHub Pages.

## Estructura del proyecto

```
Imagenes/               logo y foto de fondo originales
src/
  assets/fonts/         tipografías locales (funciona sin internet)
  components/           formularios, cabecera, modales, avisos...
  context/              estado y persistencia en localStorage
  lib/                  formato, almacenamiento, rutas y generación de PDF
  pages/                Inicio, Clientes, Reparaciones y Copias
  styles.css            estilos (mobile-first, negro y rojo)
index.html
vite.config.js
```
