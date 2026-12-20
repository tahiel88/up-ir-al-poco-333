# UP IR AL POCO: 3:33

Juego de terror cooperativo en 3D para el navegador, de 1 a 4 jugadores online. Funciona en el celular (táctil) y en la PC (teclado y mouse).

Son las 3:33 de la madrugada en **Gregorio de Laferrere**. El grupo de WhatsApp **"up ir al poco 🆙"** estuvo muerto nueve meses, hasta que el propio grupo manda **"hola"**. Lo juegan Tahiel, Maxi, Benja y Fran.

> ⚠️ Tiene sustos repentinos, sonidos fuertes y destellos. Hay un modo sin destellos que los cambia por un fundido a negro.

---

## Cómo arrancarlo

Necesitás [Node.js](https://nodejs.org) 18 o más nuevo.

```bash
npm install
```

```bash
npm run dev
```

Abrí la dirección que aparece en la consola (por ejemplo `http://localhost:5173`). Como el servidor arranca con `--host`, también podés abrirlo desde el celu si está en la misma red wifi. Usá la dirección `Network:` que muestra la consola.

Para generar la versión para subir:

```bash
npm run build
```

Eso crea la carpeta **`dist/`**, que es 100 % estática: HTML, JS y CSS. No hace falta ningún servidor propio.

---

## Controles

### PC (teclado y mouse)

| Tecla | Acción |
|---|---|
| **W A S D** / flechas | Moverte |
| **Shift** | Correr (gasta aire, y el Quinto te escucha) |
| **Mouse** | Mirar (hacé click en la pantalla para capturar el mouse) |
| **E** / click izquierdo | Acción: agarrar, abrir, esconderte, señalar |
| **F** / click derecho | Linterna |
| **Q** | Habilidad del personaje |
| **TAB** | Celular (chat del grupo) |
| **V** (mantener apretada) | Hablar por el chat de voz |
| **G** | Darle una pila a un compañero que esté cerca |
| **Esc** | Pausa y opciones |

### Celular (táctil)

- **Joystick a la izquierda**: moverte. Si lo llevás hasta el borde, corrés.
- **Arrastrar el dedo a la derecha**: mirar.
- Botones: ✋ acción · 🔦 linterna · ⚡ habilidad · 📱 celu · 🎙 hablar (mantener) · 🔋 dar pila.
- **Giroscopio** (opcional): se activa en Opciones.
- Se juega con el celu **en horizontal**. Si lo tenés vertical, el juego te pide que lo gires.

---

## Cómo jugar online con el grupo

1. Uno toca **"Crear sala (online)"**. Esa persona es el **anfitrión**.
2. Aparece un **código de 4 números** y el botón **"Copiar link para el grupo"**. El link es del estilo `https://tu-sitio/?sala=1234`.
3. Los demás abren ese link, o ponen el código en el menú y tocan **"Unirme"**.
4. En la sala de espera (con estética de chat) cada uno elige un personaje. No se pueden repetir. Aparecen mensajes como "Maxi se unió al grupo".
5. El anfitrión toca **"Empezar"**. Puede elegir desde qué capítulo, si tiene partidas guardadas.

Detalles:
- Si juegan menos de 4, **los personajes que faltan los maneja la IA**.
- Si alguien se desconecta, su personaje queda como NPC. **Para volver, abre el mismo link**: el juego lo reconoce y le devuelve su personaje.
- También se puede entrar con la partida empezada, eligiendo un personaje que esté manejando la IA.
- El **guardado** es por capítulo y queda en el dispositivo del anfitrión (`localStorage`).
- **Un jugador**: en el menú, "Un jugador". Elegís a uno y los otros tres son NPCs.

### Chat de voz de proximidad

Se activa en Opciones ("Chat de voz de proximidad"). Al empezar la partida el navegador pide permiso para usar el micrófono.

- Para hablar, mantené apretada **V** en la PC o el botón 🎙 en el celu.
- Cuanto más lejos está el otro, más bajo lo escuchás.
- Si el Quinto está cerca, la voz se llena de estática.
- Si alguien quedó "en el grupo" (fantasma), su voz se escucha desde "el otro lado", con interferencia.
- Si gritás, el Quinto te escucha.

### ¿Cómo funciona sin servidor?

La conexión es P2P por **WebRTC**, con [PeerJS](https://peerjs.com). El servidor público y gratuito de PeerJS se usa sólo para el emparejamiento: que los navegadores se encuentren con el código de sala. Después, los datos y la voz van directo entre los jugadores. El anfitrión es autoritativo: simula al Quinto, los puzzles, las puertas, los objetos y los screamers compartidos. Los clientes le mandan su posición unas 15 veces por segundo y se interpola para que no se vea a los saltos.

> En algunas redes muy cerradas (datos móviles con CGNAT, redes corporativas) WebRTC puede no conectar con sólo STUN. En ese caso hay que agregar un servidor TURN en `src/network.js` (`iceServers`).

**Probar sin internet**: podés levantar tu propio PeerServer local (`npx peerjs --port 9000`) y abrir el juego con `?peer=localhost:9000`. Por ejemplo: `http://localhost:5173/?peer=localhost:9000`.

---

## Subirlo gratis

### GitHub Pages

1. Creá un repositorio y subí el proyecto.
2. Corré `npm run build`.
3. Subí el contenido de `dist/` a la rama `gh-pages`. Por ejemplo, con `npx gh-pages -d dist`.
4. En el repo, andá a *Settings → Pages* y elegí la rama `gh-pages`.

Queda en `https://tu-usuario.github.io/tu-repo/`. Funciona en una subcarpeta porque `vite.config.js` usa `base: './'`.

### Netlify

- **Opción rápida**: entrá a [app.netlify.com/drop](https://app.netlify.com/drop) y arrastrá la carpeta `dist/`.
- **Opción con repo**: conectá el repositorio con build command `npm run build` y publish directory `dist`.

El multijugador funciona igual en los dos, porque no usa backend propio.

---

## Cómo cambiar frases, personajes y mensajes

Casi todo el texto está en **`src/data.js`**:

- `CHARACTERS`: nombre, color del chat, habilidad, objeto personal y **frases** de cada uno. Los NPCs dicen frases de `phrases`.
- `COLLECTIBLES`: los **40 mensajes perdidos** de la galería, en formato `[personaje, texto]`.
- `QUINTO_LINES`: lo que escribe el Quinto cuando se hace pasar por alguien.
- `COPY_TELLS`: frases reales y falsas del capítulo 5 (las pistas para detectar copias).
- `QUINTO_NAMES`: qué nombres se aceptan al escribir el nombre del Quinto.

El guion de cada capítulo (mensajes, sustos, objetivos) está en **`src/chapters.js`**. Cada capítulo tiene:

- `steps`: los objetivos que se ven arriba de la pantalla.
- `onStart` / `onStep` / `onAct` / `onZone`: lo que pasa en cada momento. Usan funciones del "director" como `D.msg(...)` (mensaje en el celu), `D.say(...)` (subtítulo), `D.scare(...)` (screamer) o `D.after(segundos, ...)`.

Los **modelos low-poly** están en `src/characters.js` (función `buildCharacter`). Cada personaje se arma con cajas y esferas: el pelo, los lentes, la ropa. Cambiá colores o agregá piezas ahí.

---

## Estructura del código

```
src/
  main.js        menús, sala de espera (lobby), opciones, galería
  game.js        núcleo: render, bucle, sincronización, director, efectos, HUD
  network.js     PeerJS: crear/unirse a sala, mensajes host ⇄ clientes
  player.js      jugador local (movimiento, linterna, cordura, batería) + IA de NPCs + interpolación
  characters.js  modelos low-poly de los 4 personajes
  enemy.js       EL QUINTO: modelo + máquina de estados (patrullar, oír, perseguir, buscar)
  chapters.js    los 5 capítulos: mapas + guion
  world.js       constructor de escenarios (geometría fusionada por chunks, colisiones, faroles)
  phone-ui.js    el celular del juego (chat, mensajes que se editan solos, audios, videollamada)
  voice.js       chat de voz de proximidad por WebRTC
  audio.js       todo el sonido sintetizado con Web Audio API (sin archivos)
  screamer.js    sustos a pantalla completa
  input.js       teclado/mouse, joystick táctil, giroscopio
  save.js        guardado por capítulo, opciones y galería (localStorage)
  data.js        textos editables
  util.js        utilidades (texturas de texto, colisiones)
```

## Rendimiento

El objetivo es 30 fps en un celular de gama media:
- La geometría estática se **fusiona por chunks de 24 m y por material**, así hay pocas draw calls. Los chunks lejanos se ocultan (LOD básico).
- Hay **pocas luces dinámicas**: un pool fijo de 2, 4 o 6 luces, según la calidad, que se reasigna a los faroles más cercanos.
- La **niebla densa** corta la distancia de dibujado.
- En calidad **baja** no hay post-proceso y la resolución interna baja al 55 %.

Si va lento, bajá la calidad en Opciones.

## Mecánicas, rápido

- **Linterna** con batería. Buscá pilas (🔋) y compartilas con **G** o 🔋.
- **Cordura**: baja en la oscuridad, cerca del Quinto y después de un susto. En cero hay alucinaciones y los controles se invierten unos segundos.
- **Celular**: chat con los jugadores reales y con mensajes falsos del Quinto. **Pista**: un mensaje falso no tiene la doble palomita de leído (✓ en vez de ✓✓) o llega con la hora **3:33**.
- **Esconderse**: placards, debajo de la cama, detrás de autos o del mostrador.
- Si el Quinto te atrapa, quedás **"en el grupo"** (fantasma) hasta que te rescaten en el punto de **RESCATE**.
- **40 mensajes perdidos** escondidos en los mapas. Si juntás todos, hay un final secreto.
