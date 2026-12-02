# ZukeDevBlog – Front (React + Vite)

Front completo de ZukeDevBlog, basado en las vistas de Figma (paleta morada). Necesita la API de ZukeDevBlog para funcionar.

## Repositorios del proyecto

| Parte | Repositorio |
|---|---|
| **API** (FastAPI + SQLite, contrato en `CONTRATO.md`) | https://github.com/HectorCruz2007/ZukeDevBlog-API |
| **Front del CMS** (este repositorio) | https://github.com/HectorCruz2007/ZukeDevBlog-Front |
| **Blog publicado** (lo genera la API) | https://github.com/HectorCruz2007/ZukeDevBlog · https://hectorcruz2007.github.io/ZukeDevBlog/ |
| **Landing publicada** (también la genera la API) | https://github.com/HectorCruz2007/ZukeDevLanding · https://hectorcruz2007.github.io/ZukeDevLanding/ |

El diseño en Figma está enlazado en la sección [Diseño](#diseño).

| Parte | Rutas | Qué hace |
|---|---|---|
| **Vista previa del blog** | `/`, `/posts/:slug` | Lista de posts y página de cada post, igual a lo último que se publicó en GitHub Pages. No pide sesión y cuenta las visitas. |
| **CMS** | `/login`, `/cms/posts`, `/cms/posts/new`, `/cms/posts/:id` | Login del administrador, lista de posts con filtros y paginación, y **editor por bloques**. |
| **Plantillas** | `/cms/plantillas`, `/cms/plantillas/:id` | Plantillas incluidas y propias: usar, crear, editar, duplicar y eliminar. |
| **Mi cuenta** | `/cms/cuenta` | Cambiar la contraseña del administrador (pide la actual; la sesión sigue abierta con el token nuevo). |
| **Métricas** | `/cms/metricas` | Visitas por día (7, 14 o 30 días) con comparación, posts más vistos, contenido y generaciones. |
| **Landing** | `/cms/landing` | Editar el portafolio: encabezado, hero, proyectos (con tecnologías), habilidades y redes. Los blogs recientes salen solos del blog publicado. |
| **Generador** | `/cms/sitio`, `/cms/sitio?sitio=landing`, `/cms/sitio/builds/:id` | Generar el blog o la landing y publicarlos en **GitHub Pages** (cada uno en su repositorio), ver el avance en vivo (pasos y registro) y el historial. |

## Requisitos

- **Node.js 18 o más nuevo** (incluye `npm`). Se descarga en https://nodejs.org (versión LTS).
- La API (`ZukeDevBlog-API`) encendida en el puerto **8000**.

## Cómo correrlo

Terminal 1 – API (la primera vez, sigue la instalación del README de la API: crear el `venv` e instalar `requirements.txt`):

```powershell
git clone https://github.com/HectorCruz2007/ZukeDevBlog-API.git
cd ZukeDevBlog-API
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Terminal 2 – Front:

```powershell
git clone https://github.com/HectorCruz2007/ZukeDevBlog-Front.git
cd ZukeDevBlog-Front
npm install        # solo la primera vez
npm run dev
```

Si ya tienes los repositorios clonados, solo entra a cada carpeta y usa `venv\Scripts\activate` + `uvicorn main:app --reload` (API) y `npm run dev` (front).

Abre http://localhost:5173

- Blog: http://localhost:5173/
- CMS: http://localhost:5173/cms (usuario `hector@mail.com`, contraseña inicial `admin123`; cámbiala en **Mi cuenta**)

`npm run build` genera la versión final en la carpeta `dist/`.

## Flujo para probarlo

1. Entra al CMS y crea un post con **Nuevo post**: elige una plantilla o **Post en blanco**.
2. Escribe el título y el subtítulo, y agrega bloques desde el panel **Agregar bloque** (o con el botón **+** al final del documento).
3. Selecciona un bloque para moverlo (↑ ↓ o arrastrando el asa de la izquierda), duplicarlo o eliminarlo.
4. Usa **Vista previa** para ver cómo quedará y luego **Publicar y generar sitio**: el post se guarda como publicado y se abre la página con el avance en vivo de la generación.
5. Si prefieres revisar antes, ve a **Generar sitio**: arriba aparece el destino en GitHub Pages y el botón para generar.
6. Cuando termine, pulsa **Ver en GitHub Pages** (GitHub tarda 1 o 2 minutos en mostrar los cambios) o **Vista previa local**.

Guardar un borrador no cambia el blog. Si editas un post que ya estaba publicado y pulsas **Guardar cambios**, el blog publicado no cambia hasta que generes el sitio otra vez (el editor te lo avisa con un enlace a **Generar sitio**), igual que en la arquitectura del proyecto.

Para publicar en GitHub Pages, la API necesita su archivo `.env` con el token y el repositorio (ver "Publicar en GitHub Pages" en el README de `ZukeDevBlog-API`). Si falta, la página **Generar sitio** lo avisa.

## Landing

En **Landing** (barra lateral) se edita el portafolio, con cuatro pestañas:

- **Perfil y hero:** título de la pestaña, nombre y logo, enlaces del encabezado y el hero (foto, saludo, descripción, imagen del personaje y botón de GitHub).
- **Proyectos:** nombre, descripción, imagen, enlace opcional y tecnologías (se eligen de una lista con iconos). Se pueden agregar, quitar y reordenar.
- **Habilidades:** nombre, descripción e imagen.
- **Redes:** enlaces del pie. Cada uno es un enlace, un correo o un texto que se copia al hacer clic (por ejemplo el usuario de Discord).

Notas:

- **Guardar cambios** guarda en la API pero no publica. Después, **Generar landing** abre **Generar sitio** con la pestaña Landing. El botón se desactiva mientras haya cambios sin guardar.
- La sección Blogs recientes no se edita: muestra los 4 últimos posts del blog ya publicado. Si acabas de publicar posts, genera primero el blog.
- Si la API rechaza algo (por ejemplo un enlace que no empieza con `https://`), el campo se marca en rojo y la pestaña muestra un aviso.
- **Vista previa** abre la última landing generada (`/landing-preview/`), y funciona aunque la publicación en GitHub no se haya configurado.
- Cada generación reemplaza todo el contenido del repositorio de la landing.

## Editor por bloques

| Bloque | Qué se edita |
|---|---|
| Subtítulo | Texto y nivel (H2 o H3) |
| Párrafo | Texto |
| Imagen | Subir imagen (`POST /images`) o pegar una URL, pie de foto y texto alternativo |
| Cita | Texto y autor |
| Lista | Un elemento por línea, con viñetas o numerada |
| Código | Lenguaje y código |
| Separador | — |

- Los tipos de bloque se piden a la API con `GET /blocks`. Si no responde, el editor usa su propia lista.
- Si la API rechaza el post, el editor marca en rojo el bloque con el problema (por ejemplo, una imagen sin URL) usando el campo `fields` del error (`blocks.2.url`).
- La portada del post se sube desde **Ajustes del post**.
- Si intentas salir con cambios sin guardar, el navegador te avisa.

## Plantillas

- **Al crear un post** aparece primero el selector: "Post en blanco" o una plantilla. El editor empieza con los bloques de la plantilla, y las pistas aparecen como texto de ayuda gris.
- **Guardar como plantilla** (en el editor de posts) crea una plantilla con los bloques del post. Con "Solo la estructura" conserva los subtítulos y vacía el resto, dejando una pista en cada bloque.
- **Página Plantillas:** las tuyas se pueden usar, editar, duplicar y eliminar; las incluidas se pueden usar y duplicar.
- **Editor de plantillas:** igual al de posts. Al seleccionar un bloque aparece el campo **Pista para quien escriba**.
- Un post no se puede guardar con bloques vacíos: hay que llenarlos o eliminarlos (el editor los marca en rojo).

## Métricas

- Cada vez que alguien abre un post del blog se registra una visita (una por post y por sesión del navegador, para no contar las recargas).
- El panel muestra indicadores, la gráfica de visitas por día (con detalle al pasar el mouse y opción **Ver como tabla**), los posts más vistos y el contenido por tipo de bloque.
- Los días se agrupan con la zona horaria de tu computadora.

## Sesión

- El token se guarda en el navegador (`localStorage`) y la sesión se cierra sola cuando el token expira (1 hora) o si la API responde 401.
- Solo el administrador puede entrar al CMS. Si alguien inicia sesión con la cuenta de lector, se le avisa que el CMS no es para esa cuenta.

## Diseño

Las pantallas y los componentes están en Figma: https://www.figma.com/design/bweXpA31cIBoh4L3Uqg7VB (solo mockups: las pantallas del CMS y de la landing, y sus componentes).

## Conexión con la API

En modo desarrollo, Vite reenvía `/api`, `/static`, `/landing-assets` y `/landing-preview` a `http://127.0.0.1:8000` (ver `vite.config.js`), así que no hace falta configurar nada. Si la API está en otra dirección, copia `.env.example` como `.env` y cambia `VITE_API_URL`.
