# Documentación oficial de homelab-familialabrador

Bienvenidos a la documentación oficial de `homelab-familialabrador`.

## Resumen

Este proyecto nació de una búsqueda por darle utilidad a equipos que ya creemos viejos, obsoletos, anticuados, y así demostrar que no dependemos de los mejores equipos, ni de los mejores componentes, para hacer cosas útiles y aprovechables en el día a día.

> [!NOTE]
> **Página interactiva**
>
> Dejo aquí un resumen de la arquitectura de este proyecto, con mucho menos texto, pero más interactivo. Lo invito a que se pase por esta página: <https://gabriellabradord-dot.github.io/homelab-servidor/>. Esta es la página oficial de mi homelab, espero que la disfrute. (Para hacer esta página se utilizó una IA como herramienta, sin embargo está principalmente basada en esta documentación, escrita por mí, y puedo defenderla en cualquier momento.)

El proyecto resuelve los siguientes problemas:

### 1. Espacio insuficiente en la nube

Dado que Google decidió ponerle un límite a sus servicios, en especial a Google Fotos y videos:

> *"Google Fotos va a eliminar el almacenamiento ilimitado y gratuito en alta calidad. A partir de junio de 2021, todo el contenido que se suba **consumirá el espacio disponible en nuestra cuenta de Google**, que se comparte entre Drive, Gmail y Google Fotos."*[^1]

Y también tomó la decisión de autenticar las cuentas con número de teléfono o si no solo dan 5 GB:

> *"La noticia ha saltado tras detectarse que, en el proceso de configuración de nuevas cuentas, Google ha reducido el almacenamiento base a tan solo 5 GB."*[^2]

Este proyecto da solución al poco almacenamiento que nos asigna Google, ya que apenas 15 GB por persona es muy poco para fotos y videos, más para una familia de 4.
Usando **Immich**[^5] podemos convertir nuestro espacio en el disco duro en un Google Fotos.

### 2. Seguridad en la red

Sabemos que hoy en día la red puede ser bastante peligrosa, aún más si en nuestro círculo cercano tenemos personas que no son tan ágiles con la tecnología; podríamos infectar nuestra red, los dispositivos conectados a ella y filtrar datos sensibles sin querer solo por un anuncio dudoso en una página x o y:

> *"Un nuevo informe de los investigadores de Citizen Lab muestra cómo las empresas de software espía pueden hackear a cualquiera que vea un anuncio en línea."*[^3]

Este proyecto utiliza **AdGuard Home** y se convierte en el DHCP, DNS y Ad Block.
Dado que este servidor está prendido 24/7, ofrece una mayor protección contra amenazas en la red-home.

### 3. Gestión de contraseñas privadas y seguras

`Ana23r`, `soler34`, `2345`, **¿qué tienen en común estas 3 contraseñas?**, simple: con herramientas reales como **Hashcat** ninguna de estas contraseñas duraría un segundo, pero entonces las contraseñas seguras son estas: `k9#mP2$vL8!qR4@zX7&w` y similares, pero, **¿quién se aprende esto?** nadie, entonces **¿cómo mantenemos contraseñas seguras, pero que podamos usar de manera fácil?**, usando **Vaultwarden**[^4], un gestor de contraseñas privado de código abierto.

### 4. Bot de Telegram

Un bot de Telegram con menú interactivo (**casa-bot**), creado originalmente en Node.js y migrado a **Python** + **SQLite** dado que se había quedado corto en funciones. El bot corre 24/7 en el servidor y principalmente sirve para organizar el día a día de la casa: llevar control de gastos, listas de compras compartidas, recordatorios de facturas y basura, resumen diario de clima/noticias, y guardar las claves del Wi-Fi (principal e invitados) protegidas por PIN.

> **Nota:** Aunque este bot vive dentro del servidor, por su tamaño y mejoras en Python cuenta con su **propio repositorio dedicado en GitHub**: `https://github.com/gabriellabradord-dot/BOT-TELEGRAM.git`[^9]. (Actualmente está privado porque se encuentra en desarrollo.)

### 5. Acceso desde fuera de casa sin exponer el router

Bien, hasta los momentos todo está muy bonito, múltiples funciones, soluciones, pero ¿cómo accederemos a todos ellos fuera de casa? Tailscale es lo mejor para conectarse a otros dispositivos de manera remota.

> *"Tailscale es una solución de red segura que optimiza la conexión de dispositivos y servicios de forma segura a través de diferentes redes. Permite conexiones de punto a punto encriptadas utilizando el protocolo WireGuard de código abierto, lo que significa que solo los dispositivos de su red privada pueden comunicarse entre sí."*[^6]

### 6. Respaldo cifrado automático (por si el servidor muere)

Al estar reciclando un equipo viejo del 2010, queda un riesgo obvio: **¿qué pasa si una sobrecarga quema el servidor o el disco duro falla?**, se perderían todas las fotos familiares, las contraseñas y las bases de datos.

Para evitarlo, todos los días a las **3:00 PM** el servidor saca copia de sus bases de datos y corre un respaldo automático usando **restic**[^7] + **rclone**[^8] conectado a la **API de Google Drive**:

- Primero **restic** usa **`SHA-256`** para dividir los archivos en trozos y descartar los repetidos, luego cifra cada bloque con **`AES-256` en modo contador** (usando un contador aleatorio de `16 bytes` en la matriz `4x4`, las `15` sub-claves de la clave maestra protegida por **`scrypt`**, y la operación **`XOR`** para no dejar patrones). Después le pega un sello **`Poly1305` de `16 bytes`** para que si alguien modifica el archivo restic no lo abra, y le asigna su nombre final de `32 bytes` en hexadecimal con **`SHA-256`**.
- Por último, **rclone** se comunica con la **API de Google Drive** (limitada por permisos para que solo gestione la carpeta del respaldo) y sube las cajas ya cifradas a la nube.

Estas son las especificaciones exactas del servidor en cuestión:

| Campo | Valor |
| :--- | :--- |
| **Hostname** | `familialabrador` |
| **FQDN Tailscale** | `familialabrador.<tailnet-id>.ts.net` |
| **Sistema operativo** | Ubuntu 26.04.1 LTS (Resolute Raccoon) |
| **Kernel** | `Linux 7.0.0-38-generic x86_64` |
| **Fabricante / modelo** | Dell Inc. Inspiron 580s |
| **Firmware** | A03, fechado el `2010-02-01` |
| **CPU** | Intel Core i3-530 @ 2.93 GHz (2 núcleos / 4 hilos) |
| **Memoria** | 7.1 GiB RAM + 4.0 GiB swap |
| **Arranque (última captura)** | `2026-10-21 15:38` (uptime 17 días) |
| **Zona horaria** | `America/Bogota (-05)`, NTP activo con `chrony` |
| **Target por defecto** | `graphical.target` |
| **Virtualización** | VT-x disponible (equipo físico) |

---

## Arquitectura del servidor

Para entender mejor este servidor la mejor forma de explicarlo es por capas.

## 1. Red y perímetros

Lo primero es que el módem no tiene puertos abiertos a internet; la única forma de entrar desde afuera es por Tailscale, aparte el SSH no pide contraseña, solo admite entrada por llave.
Una vez adentro del servidor manda el UFW: solo responde a la red local (`192.168.1.0/24`) y a Tailscale.
La red local la controla AdGuard y a su vez también se rige por el UFW, ya que AdGuard está en modo host, lo que nos conviene ya que, como está en un contenedor Docker, el modo host evita que cualquier `0.0.0.0` se salte el UFW. También todos los contenedores solo responden a la IP local de red, exceptuando el contenedor de Vaultwarden que solo responde a la IP del servidor local (`127.0.0.1`); ninguno está abierto a `0.0.0.0`.

> [!NOTE]
> El contenedor de Syncthing sí está en `0.0.0.0`, pero se desactivó el contenedor por falta de uso.

El DHCP del internet en este caso es AdGuard y está en el servidor; entonces, ¿cómo le asigna una IP al servidor, si no tiene internet porque no le han asignado una IP? El servidor es el único dispositivo de la casa que tiene una IP fija para así resolver el bucle.

> [!NOTE]
> Si el servidor se apaga, el internet se queda sin quien reparta las IPs; en ese caso el plan de acción es *fijarle una IP al PC -> entrar a la página del módem -> activar el DHCP default del módem*.

### Interfaces de red

| Interfaz | Dirección | Función |
| :--- | :--- | :--- |
| `enp3s1` | `192.168.1.193/24` | LAN principal (IP fija); gateway `192.168.1.254` |
| `tailscale0` | `100.x.x.x/32` *(sanitizado)* | Red privada Tailscale (WireGuard) |
| `docker0` | `172.17.0.1/16` | Bridge Docker por defecto (`DOWN`) |
| `br-immich` | `172.19.0.1/16` | Red interna aislada de Immich (Server, ML, Valkey y Postgres) |
| `lo` | `127.0.0.1/8` | Loopback local (Vaultwarden interno y `chrony`) |

### Puertos en escucha y exposición real

| Puerto | Protocolo | Servicio / proceso | Exposición real |
| :--- | :--- | :--- | :--- |
| `22` | `TCP` | OpenSSH (solo llave pública, sin clave) | Filtrado por `UFW`: solo LAN (`192.168.1.0/24`) y `tailscale0` |
| `53` | `TCP/UDP` | AdGuard Home — DNS (`network_mode: host`) | Filtrado por `UFW`: solo LAN (`192.168.1.0/24`) y `tailscale0` |
| `67` | `UDP` | AdGuard Home — Servidor DHCPv4 (`host`) | `enp3s1` (permitido en `UFW` para asignar IPs en la casa) |
| `80` | `TCP` | AdGuard Home — Panel Web (`host`) | Filtrado por `UFW`: solo LAN (`192.168.1.0/24`) y `tailscale0` |
| `2283` | `TCP` | Immich Server (Docker) | `192.168.1.193` (quitado de `0.0.0.0`; solo LAN y Tailscale) |
| `8080` | `TCP` | Vaultwarden (Docker) | `127.0.0.1` (solo loopback interno del servidor) |
| `443` | `TCP` | Tailscale Serve (HTTPS hacia Vaultwarden) | `tailscale0` (acceso HTTPS exclusivo dentro de Tailscale) |
| `41641` | `UDP` | Tailscale (túnel directo WireGuard P2P) | Permitido en `UFW` (tráfico cifrado punto a punto) |
| `323` | `UDP` | `chrony` (reloj NTP) | `127.0.0.1` y `::1` (solo interno) |

## 2. Contenedores Docker

Como una vista en general, tenemos 6 contenedores Docker corriendo en nuestro servidor, con reinicio automático (`always` / `unless-stopped`) y sin modo `privileged`, 3 proyectos en total. La versión de Docker en este caso es Docker `29.9.2` y Docker Compose `v5.6.1`.

### 1. Immich

Immich es como un Google Fotos pero open source, nos ayuda con el auto-alojado de nuestras fotos y videos.
Se divide en 4 contenedores:

> "The Immich backend is divided into several services, which are run as individual docker containers.
>
> - `immich-server` - Handle and respond to REST API requests, execute background jobs (thumbnail generation, metadata extraction, transcoding, etc.)
> - `immich-machine-learning` - Execute machine learning models.
> - `postgres` - Persistent data storage.
> - `redis` - Queue management for background jobs."[^10]

---

![Arquitectura de contenedores de Immich](assets/immich-arquitectura.png)

Todo lo instalé default, como viene en la documentación; lo único que cambié son los puertos `2283:2283` que son iguales a `0.0.0.0` y los reemplacé por mi IP LAN (`192.168.1.193:2283`), y las fotos y videos se guardan en una partición aparte para no llenar el disco del sistema operativo.

### 2. AdGuard

**AdGuard Home** corre en un solo contenedor con reinicio `unless-stopped`, guardando sus estadísticas y configuración en dos carpetas locales (`./workdir` y `./confdir`). A diferencia de los otros contenedores, este corre en `network_mode: host` tal como pide su documentación oficial para manejar el DHCP y ver la IP real de cada equipo:

> "If you want AdGuardHome to see the original client IPs as opposed to something like `172.17.0.1`, you should add `--network host` to the list of options. [...] If you want to use AdGuardHome's DHCP server, you should pass `--network host` argument when creating the container."[^11]

Adentro del panel lo dejé configurado así:

- **Amarrado a la IP LAN:** Tanto el panel web (`192.168.1.193:80`) como el puerto DNS (`53`) quedaron fijos a la IP local del servidor para no escuchar en otras interfaces.
- **Servidor DHCP:** Activo en la interfaz `enp3s1`, repartiendo IPs desde `192.168.1.10` hasta `192.168.1.200` cada 24 horas (con puerta de enlace `192.168.1.254` hacia el módem).
- **DNS cifrados y bloqueo:** Las consultas salen hacia internet cifradas por **DNS-over-HTTPS** (Cloudflare, Google y Quad9) pasando antes por 4 listas activas contra anuncios y rastreadores (`AdGuard DNS filter`, `AdAway`, `OISD Big` y `Steven Black's List`).

### 3. Vaultwarden

En Vaultwarden no hubo cambios del otro mundo: se instaló como explica la guía de instalación; lo único que sí cambió fueron los puertos, que pasaron de `0.0.0.0` a la IP local del servidor en el puerto `127.0.0.1:8080:80`, y se le agregó el dominio de Tailscale para así poder entrar de manera remota en todas las extensiones, también porque Bitwarden pide HTTPS para poder abrir la bóveda; aparte se cerró la posibilidad de poder registrar otro usuario.

## 3. Automatización y protección del respaldo (systemd)

El respaldo corre automático todos los días a las **3:00 PM** mediante un reloj de `systemd` (`backup-3-2-1.timer`) que despierta al servicio `backup-3-2-1.service`. Como el equipo es del 2010, el servicio está limitado con baja prioridad de procesador y disco (`Nice=10` e `IOSchedulingClass=best-effort`) para que cuando esté subiendo copias no ponga lento a Immich ni trabe el DNS de la casa.

Por dentro, el script (`/usr/local/bin/backup-3-2-1.sh`) hace tres cosas en orden:

- **Volcados limpios de bases de datos:** En vez de copiar los archivos de base de datos a lo bruto con `cp` mientras están abiertos (lo que los puede dejar corruptos a mitad de escritura), primero exporta copias limpias en caliente (`pg_dump` para Postgres de Immich y volcados de SQLite para Vaultwarden y el bot) junto con las configuraciones en `/var/lib/backup-3-2-1/staging/exports`.
- **Doble respaldo y permisos mínimos en Google Drive:** Corre dos respaldos independientes con **restic** `0.18.1` (uno local y otro directo hacia Google Drive por **rclone**, para que si falla la copia local la nube siga recibiendo datos). Para conectar con Drive creé un **Client ID propio en Google Cloud** —porque el ID compartido de rclone chocaba con errores `403 RATE_LIMIT_EXCEEDED`— y lo limité al permiso `drive.file`, así el token del servidor solo puede ver su propia carpeta cifrada y no el resto de mi Google Drive.
- **Jaula de seguridad en `systemd`:** Aunque el servicio corre como `root` para poder leer los volúmenes de Docker y configuraciones del sistema, el `.service` lo encierra en modo solo lectura sobre `/home` y el sistema operativo (`ProtectHome=read-only`, `ProtectSystem=full`, `PrivateTmp=true` y `NoNewPrivileges=true`)[^12], dejando permisos de escritura únicamente en las carpetas de respaldo y registros (`/var/lib/backup-3-2-1`, `/var/backups` y `/var/log`). Así, ni un error en el script podría borrar mis archivos personales.

## 4. Recuperación del servidor (postmortem)

Algo que siempre se tuvo en cuenta respecto al servidor es la antigüedad del mismo, un PC del 2010, enfocándonos más específicamente en el disco, analizado usando SMART; este era el resultado del análisis:

| ID | Atributo SMART | Salud (`VALUE` / `THRESH`) | Valor crudo (`RAW`) | Qué indicaba en `/dev/sda` (`Seagate ST3500414CS`) |
| ---: | :--- | :--- | :--- | :--- |
| 9 | `Power_On_Hours` | `050 / 000` | `43919` | 43.919 horas encendido (~5 años netos girando) |
| 12 | `Power_Cycle_Count` | `097 / 020` | `3891` | 3.891 ciclos de encendido completos |
| 5 | `Reallocated_Sector_Ct` | `100 / 036` | `0` | 0 sectores reasignados todavía |
| **187** | **`Reported_Uncorrect`** | **`001 / 000`** | **`1518`** | **Crítico: salud cayó de 100 a `001`; 1.518 errores de lectura no corregibles** |
| **189** | **`High_Fly_Writes`** | **`090 / 000`** | **`10`** | **Alerta: 10 escrituras con el cabezal fuera de su altura normal** |
| 194 | `Temperature_Celsius` | `039 / 000` | `39` | 39 °C en operación (rango histórico 33–46 °C) |

Lo alarmante fueron los 1.518 errores de lectura, lo cual me hizo activar rápidamente el respaldo con Drive *(se explica el funcionamiento del respaldo en **"3. Automatización y protección del respaldo (systemd)"**)*, debido a que en mi PC personal no contaba con el espacio suficiente para almacenar la copia de seguridad del servidor.
A pesar de que el disco se consideraba como principal factor de riesgo, lo que ocasionó la caída del servidor fue un corto sucedido en la casa, que terminaría quemando la fuente de poder del mismo.

El proceso de recuperación del servidor fue el siguiente:

### 1. Autenticación con rclone

Primero nos autenticamos con nuestras credenciales de rclone, en mi caso con mi cuenta de Google; usamos el ID del cliente de nuestra API en Google Cloud y también nuestro Client Secret.

> [!NOTE]
> Usamos rclone en modo lectura para así evitar dañar por accidente el único respaldo que tenemos.

### 2. Autenticación en restic

Esta fue mucho más sencilla: una vez la autenticación con rclone nos dio exitosa, simplemente era colocar nuestra clave en restic. Nuestra clave es segura, se generó usando Vaultwarden, pero entonces ¿cómo no la perdimos? La teníamos escrita en un papel, pero aun si no la tuviéramos escrita en un papel, tanto la extensión del navegador como la app del celular guardan un backup para así acceder más rápido a las claves.

### 3. Verificar el estado del backup

Primero listamos todas las copias usando `restic snapshots` para verificar hasta dónde había llegado la copia de seguridad (4 de diciembre del 2026); después utilizamos `restic check` para verificar que ninguna copia tenía errores (dio 0 errores).

### 4. Restauración selectiva

Por último, usando `restic ls latest` listamos el árbol de carpetas del último respaldo para ver las rutas exactas, y con `restic restore latest --include` descargamos solo dos rutas livianas:

- `/var/lib/backup-3-2-1/staging/exports`: todas las configuraciones del sistema, incluyendo los contenedores y bases de datos.
- `/home/gaboadmin/casa-bot`: código fuente del `BOT-TELEGRAM`, dado que anteriormente solo se trabajaba en él con una extensión SSH en Visual Code.

## 5. Autoevaluación de seguridad (auditoría postmortem)

Al revisar con calma las configuraciones que recuperé del respaldo del 4 de diciembre —cruzándolas contra referencias estándar como **OWASP Docker Security**[^13], **MITRE CWE**[^14], **CIS Docker Benchmark**[^15] y el catálogo público de debilidades **WEK**[^16]— separé lo que sí alcancé a blindar antes de que muriera la fuente de lo que todavía tenía huecos reales.

Antes del fallo ya habían quedado cerrados varios puntos críticos: cero puertos abiertos en el router hacia internet, SSH bloqueado solo a llaves criptográficas (`PasswordAuthentication no`), firewall `UFW` activo, rotación de la clave de base de datos de Immich a 40 caracteres (`chmod 600`), Vaultwarden encerrado en `127.0.0.1:8080` detrás del HTTPS de Tailscale, `systemd` limitado en modo solo lectura sobre `/home` y respaldo externo cifrado en Google Drive con permiso restringido `drive.file`.

Sin embargo, la auditoría sobre los archivos recuperados dejó en evidencia **9 debilidades reales de infraestructura, red y sistema** que quedaron pendientes para la siguiente versión del servidor *(los hallazgos de código de `casa-bot` se auditan y corrigen por separado en su propio repositorio `BOT-TELEGRAM`)*:

| Capa | Hallazgo detectado en los archivos recuperados | Estándar / Clasificación | Riesgo real | Corrección para el próximo despliegue |
| :--- | :--- | :--- | :--- | :--- |
| **DNS (`AdGuard`)** | Se mezclaron servidores DoH cifrados (`https://...`) con servidores UDP en texto plano (`1.1.1.1`, `8.8.8.8`) usando `upstream_mode: fastest_addr`. | `CWE-319` · [WEK-022](https://db.fluidattacks.com/wek/022/) | Como UDP sin TLS responde unos milisegundos más rápido que HTTPS, AdGuard elegía casi siempre UDP plano y el ISP podía seguir viendo las consultas DNS. | Dejar en `upstream_dns` únicamente rutas cifradas (DoH/DoT) y relegar las IPs planas solo a `bootstrap_dns`. |
| **Paneles LAN (`AdGuard` / `Immich`)** | `AdGuard` corría en `192.168.1.193:80` (`tls: enabled: false`) con sesiones de 30 días (`session_ttl: 30d`), e `Immich` en `192.168.1.193:2283` por HTTP. | `CWE-319` · `CWE-613` · [WEK-372](https://db.fluidattacks.com/wek/372/) | Dentro del Wi-Fi de la casa, las credenciales y cookies viajaban sin cifrar (expuestas a captura por *ARP spoofing* desde un dispositivo invitado o IoT comprometido). | Publicarlos detrás de `127.0.0.1` + `tailscale serve` o un proxy inverso local con TLS, y bajar el tiempo de sesión. |
| **Firewall (`UFW` + Docker)** | `ufw/after.rules` no filtraba la cadena `DOCKER-USER` de `iptables`, y `ufw/user.rules` aceptaba todo el tráfico en `tailscale0` (`1–65535`). | `CWE-284` · [WEK-392](https://db.fluidattacks.com/wek/392/) | Si un contenedor publica un puerto en `0.0.0.0` (como pasó con Syncthing `:8384`), Docker modifica `iptables` antes que UFW y abre el puerto sin permiso. En Tailscale quedaban accesibles todos los puertos en vez de solo `22` y `443`. | Bloquear `DOCKER-USER` en `after.rules` y permitir en `tailscale0` únicamente `22/tcp` y `443/tcp`. |
| **DHCP (`AdGuard`)** | La IP estática del servidor (`192.168.1.193`) estaba dentro de su propio rango dinámico DHCPv4 (`192.168.1.10–200`), y quedó encendido `dhcpv6` con el prefijo de ejemplo `2001:db8::10` y puertos `546:547/udp` abiertos. | `RFC 2131` · `RFC 3849` | Riesgo de choque de IP con el propio servidor si fallaba la verificación ICMP, y puertos IPv6 abiertos para un servicio sin uso real. | Recortar el rango DHCPv4 a `192.168.1.10–180`, apagar `dhcpv6` y eliminar la regla `546:547/udp` en `ufw6`. |
| **Cadena de suministro Docker** | `adguard` y `vaultwarden` usaban `:latest`, e `immich-server` / `machine-learning` usaban etiqueta móvil (`v2`) sin digest `@sha256:` (solo Postgres y Valkey estaban fijados por hash). | `CIS Docker 4.7` · `OWASP Docker` · [WEK-120](https://db.fluidattacks.com/wek/120/) | Un `docker compose pull` podía descargar una actualización rota o una imagen comprometida sin verificación criptográfica de integridad. | Fijar todas las imágenes con versión exacta y huella `@sha256:...`. |
| **Privilegios en contenedores y host** | Solo Vaultwarden tenía `no-new-privileges:true`; Immich y AdGuard corrían como `root` sin `cap_drop: [ALL]`. En Ubuntu, el usuario pertenecía a los grupos `docker` y `lxd`. | `CIS Docker 5.4, 5.25` · `CWE-250` · [WEK-266](https://db.fluidattacks.com/wek/266/) | Pertenecer al grupo `docker` o `lxd` equivale a tener `root` sin contraseña (basta montar `-v /:/host`). Dentro de contenedores sin `no-new-privileges`, un fallo facilita escalar permisos. | Aplicar `no-new-privileges:true` y `cap_drop: [ALL]` en todos los servicios, y exigir `sudo` en vez del grupo `docker`/`lxd` directo. |
| **Recursos y logs en Docker** | Ningún contenedor tenía topes `mem_limit` / `cpus` sobre los `7,1 GiB` de RAM, y no existía `/etc/docker/daemon.json` para limitar el tamaño de logs. | `CIS Docker 2.12, 5.10` · `CWE-770` · [WEK-067](https://db.fluidattacks.com/wek/067/) | Un pico del contenedor de IA de Immich podía agotar la RAM y tumbar el DNS (`AdGuard`), o llenar la partición `/` con logs JSON sin rotación. | Definir límites `mem_limit` / `cpus` en Compose y configurar `max-size: 10m` / `max-file: 3` en `daemon.json`. |
| **Sistema, disco y SSH** | El servidor corría el kernel `7.0.0-38` teniendo `7.0.0-42` y `7.0.0-43` pendientes de reinicio; las particiones `ext4` en `fstab` no tenían cifrado LUKS (`/dev/sda2` sin `UUID=` ni `nosuid,nodev,noexec`); en `sshd_config` seguían `X11Forwarding yes` y `#PermitRootLogin prohibit-password`; y dos `docker-compose.yml` tenían permisos `664`. | `CWE-311` · `CWE-732` · [WEK-435](https://db.fluidattacks.com/wek/435/) · [WEK-250](https://db.fluidattacks.com/wek/250/) | Parches de kernel descargados pero inactivos; ante un robo físico de la torre en casa, cualquiera podía leer el HDD conectándolo a otro PC (a diferencia del backup en Drive, que sí estaba cifrado). | Reinicios programados de mantenimiento, cifrado LUKS al migrar a SSD, `UUID=` + `nosuid,nodev,noexec` en datos, `PermitRootLogin no` + `X11Forwarding no` + `AllowUsers`, y `chmod 600`. |
| **Continuidad y monitoreo** | No había UPS ni alerta externa de disponibilidad (*dead-man's switch*), y `/usr/local/bin/backup-3-2-1.sh` no se copiaba a sí mismo dentro de `staging/exports/config/system/`. | `CWE-778` · [WEK-399](https://db.fluidattacks.com/wek/399/) | El script avisaba a Telegram si fallaba una corrida, pero al quemarse la fuente el equipo murió en silencio; y al restaurar solo la carpeta `exports`, faltaba el propio `.sh` actualizado. | Añadir ping diario a un monitor externo (ej. Healthchecks), UPS para apagado ordenado y auto-copia del script en `exports`. |

---

## Referencias

[^1]: <https://www.xataka.com/aplicaciones/google-fotos-golpe-para-quienes-llevaban-anos-subiendo-su-vida-fotos-a-nube>
[^2]: <https://www.elespanol.com/elandroidelibre/aplicaciones/20260515/gmail-cambia-reglas-acabaron-gb-gratis-espacio-sin-condiciones-cuentas-google/1003744247119_0.html>
[^3]: <https://forbes.co/editors-picks/un-ciberataque-sin-precedentes-utilizo-anuncios-con-malware-para-espiar-a-periodistas-segun-informe>
[^4]: <https://github.com/dani-garcia/vaultwarden/wiki>
[^5]: <https://docs.immich.app/overview/quick-start/>
[^6]: <https://tailscale.com/docs/concepts/what-is-tailscale>
[^7]: <https://restic.readthedocs.io/en/stable/100_references.html>
[^8]: <https://rclone.org/drive/>
[^9]: <https://github.com/gabriellabradord-dot/BOT-TELEGRAM.git>
[^10]: <https://docs.immich.app/developer/architecture/>
[^11]: <https://github.com/AdguardTeam/AdGuardHome/wiki/Docker>
[^12]: <https://man7.org/linux/man-pages/man5/systemd.exec.5.html>
[^13]: <https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html>
[^14]: <https://cwe.mitre.org/>
[^15]: <https://www.cisecurity.org/benchmark/docker>
[^16]: <https://db.fluidattacks.com/wek/>
