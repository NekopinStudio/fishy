# Fishy

Acuario ASCII multijugador para el navegador. Entra con un nombre, elige un pez y
comparte el enlace de la sala. El nombre se guarda en el navegador. Puedes
cambiarlo sin crear una cuenta.

- Flechas: nadar.
- Espacio: soltar hojuelas que cualquier pez puede comer con la boca.
- E: mandar un saludo visible para los demas peces.
- Musica: activar o silenciar Aquatic Circus.

## Desarrollo local

En Windows, abre Jugar.cmd. Tambien puedes ejecutar npm start y abrir
http://127.0.0.1:4173. Para probar con dos jugadores, abre la misma sala en
dos pestañas. Las salas locales viven en la memoria del servidor.

## GitHub y Vercel

El repositorio se puede importar a Vercel sin seleccionar un framework.
El comando npm run build prepara los recursos estaticos. La funcion
api/sync.mjs guarda el estado temporal de cada sala en Upstash Redis, con
escrituras atomicas para que instancias diferentes compartan los mismos peces.

Conecta una base de Upstash Redis al proyecto y configura
UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN como variables de
produccion. Mantenlas fuera del repositorio. Si conectas la integracion desde
el Marketplace de Vercel, revisa los nombres de las variables inyectadas.
Despliega y prueba el mismo enlace de sala desde dos dispositivos.

## Musica

Aquatic Circus (short) por PlayOnLoop. El WAV se incluye sin modificaciones.
[Fuente](https://opengameart.org/content/nintendo-style-funny-music-loop-01) /
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
