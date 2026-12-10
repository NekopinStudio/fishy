# Fishy

Acuario multijugador de Nekopin. Entra con un nombre, recibe un pez ASCII al
azar y comparte el enlace de la sala desde [ ... ]. El nombre se guarda en el
navegador. No se requiere cuenta.

- Flechas o deslizar el dedo sobre el acuario: nadar y frenar al soltar.
- Espacio o Alimentar: soltar hojuelas para cualquier pez.
- E o Saludar: enviar un emoticon o emoji aleatorio.
- T o [ ... ]: enviar un mensaje breve que aparece sobre tu pez. El filtro
  enmascara palabras comunes de su lista. No cubre todas las variantes.
- Nota musical: apagada, baja, media o alta.
- [=]: jugadores, enlace de sala, cambio de nombre o de pez al azar y creditos.

## Desarrollo local

En Windows, abre Jugar.cmd. Tambien puedes ejecutar npm start y abrir
http://127.0.0.1:4173. Para probar con dos jugadores, abre la misma sala en
dos pestañas. Las salas locales viven en la memoria del servidor.

## Vercel

Importa el repositorio sin seleccionar un framework. npm run build prepara
los recursos estaticos. api/sync.mjs guarda el estado de cada sala en Redis.

Conecta Upstash Redis desde el Marketplace para inyectar KV_REST_API_URL y
KV_REST_API_TOKEN. La API tambien acepta UPSTASH_REDIS_REST_URL y
UPSTASH_REDIS_REST_TOKEN. Configura las variables en Vercel, fuera del
repositorio.

## Licencia y creditos

El codigo de Fishy es de Nekopin y se distribuye bajo la licencia [MIT](LICENSE).
Quien reutilice el codigo debe conservar el aviso de derechos de autor y el
texto de la licencia en las copias o partes sustanciales.

El logotipo de Nekopin Games identifica al estudio y queda fuera de la licencia MIT.

Aquatic Circus (short) por PlayOnLoop. El WAV se incluye sin modificaciones.
[Fuente](https://opengameart.org/content/nintendo-style-funny-music-loop-01) /
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
