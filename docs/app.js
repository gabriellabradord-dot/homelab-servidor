// ==========================================================================
// homelab-familialabrador · Interactividad visual y diagramas
// Todo es breve y visual; el detalle redirige a la documentación oficial.
// ==========================================================================

const REPO = "https://github.com/gabriellabradord-dot/homelab-servidor";

// --------------------------------------------------------------------------
// 1. MAPA INTERACTIVO DE RED Y PERÍMETRO (CONECTORES SVG EXACTOS)
// --------------------------------------------------------------------------
const NETWORK_EDGES_SPEC = [
  {
    id: "edge-wan-ts",
    from: "wan",
    to: "tailscale",
    fromSide: "right",
    toSide: "left",
  },
  {
    id: "edge-wan-ufw",
    from: "wan",
    to: "ufw",
    fromSide: "right",
    toSide: "left",
  },
  {
    id: "edge-ts-ufw",
    from: "tailscale",
    to: "ufw",
    fromSide: "bottom",
    toSide: "top",
  },
  {
    id: "edge-ufw-adguard",
    from: "ufw",
    to: "adguard",
    fromSide: "right",
    toSide: "left",
  },
  {
    id: "edge-ufw-immich",
    from: "ufw",
    to: "immich",
    fromSide: "right",
    toSide: "left",
  },
  {
    id: "edge-ufw-loop",
    from: "ufw",
    to: "loopback",
    fromSide: "right",
    toSide: "left",
  },
];

function updateNetworkSvgLines() {
  const canvas = document.getElementById("net-canvas");
  const svg = document.getElementById("net-svg");
  if (!canvas || !svg) return;

  const cRect = canvas.getBoundingClientRect();
  if (cRect.width < 520) return;

  svg.setAttribute("viewBox", `0 0 ${Math.round(cRect.width)} ${Math.round(cRect.height)}`);

  const anchor = (nodeName, side) => {
    const el = canvas.querySelector(`.net-node[data-node="${nodeName}"]`);
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    const left = r.left - cRect.left;
    const top = r.top - cRect.top;
    if (side === "right") return { x: left + r.width, y: top + r.height / 2 };
    if (side === "left") return { x: left, y: top + r.height / 2 };
    if (side === "bottom") return { x: left + r.width / 2, y: top + r.height };
    return { x: left + r.width / 2, y: top };
  };

  NETWORK_EDGES_SPEC.forEach((spec) => {
    const path = document.getElementById(spec.id);
    if (!path) return;
    const p1 = anchor(spec.from, spec.fromSide);
    const p2 = anchor(spec.to, spec.toSide);

    if (spec.fromSide === "bottom" && spec.toSide === "top") {
      path.setAttribute("d", `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`);
    } else {
      const dx = Math.max(28, (p2.x - p1.x) * 0.52);
      path.setAttribute(
        "d",
        `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`
      );
    }
  });
}

const NETWORK_NODES = {
  wan: {
    badge: "Perímetro externo",
    title: "Internet & Módem cerrado",
    ports: ["0 puertos WAN", "Sin Port Forwarding"],
    summary: "Ningún puerto abierto hacia internet. Todo escaneo externo muere afuera.",
    edges: ["edge-wan-ts", "edge-wan-ufw"],
    docUrl: `${REPO}#1-red-y-per%C3%ADmetros`,
    docLabel: "Leer Red y perímetros",
  },
  tailscale: {
    badge: "Red privada Mesh",
    title: "Tailscale (WireGuard P2P)",
    ports: ["100.x.x.x/32", "UDP 41641", "HTTPS :443"],
    summary: "Única puerta desde fuera de casa y encargado del HTTPS hacia Vaultwarden.",
    edges: ["edge-wan-ts", "edge-ts-ufw", "edge-ufw-loop"],
    docUrl: `${REPO}#5-acceso-desde-fuera-de-casa-sin-exponer-el-router`,
    docLabel: "Ver acceso remoto en la doc",
  },
  ufw: {
    badge: "Cortafuegos activo",
    title: "Firewall UFW + OpenSSH",
    ports: ["TCP 22 (solo llave)", "LAN 192.168.1.0/24"],
    summary: "Solo responde a la red de casa y Tailscale; SSH sin contraseñas.",
    edges: ["edge-ts-ufw", "edge-ufw-adguard", "edge-ufw-immich", "edge-ufw-loop"],
    docUrl: `${REPO}/tree/main/security`,
    docLabel: "Ver reglas UFW y SSH",
  },
  adguard: {
    badge: "IP fija 192.168.1.193",
    title: "AdGuard Home (Modo Host)",
    ports: ["DNS :53", "DHCP :67", "Web :80"],
    summary: "DHCP y filtro DNS (DoH configurado; pendiente en v2.0 quitar mezcla con UDP plano).",
    edges: ["edge-ufw-adguard"],
    docUrl: `${REPO}#2-adguard`,
    docLabel: "Ver sección AdGuard",
  },
  immich: {
    badge: "Bridge 172.19.0.1/16",
    title: "Clúster Immich (Fotos)",
    ports: ["192.168.1.193:2283", "4 contenedores"],
    summary: "Retirado de 0.0.0.0 y fijado a la IP LAN, guardando fotos en partición propia.",
    edges: ["edge-ufw-immich"],
    docUrl: `${REPO}#1-immich`,
    docLabel: "Ver sección Immich",
  },
  loopback: {
    badge: "Aislado en 127.0.0.1",
    title: "Vaultwarden & chrony",
    ports: ["127.0.0.1:8080", "NTP :323"],
    summary: "Invisible en el Wi-Fi local; solo abre con certificado HTTPS por Tailscale.",
    edges: ["edge-ufw-loop", "edge-ts-ufw"],
    docUrl: `${REPO}#3-vaultwarden`,
    docLabel: "Ver sección Vaultwarden",
  },
};

const TRAFFIC_MODES = {
  remote: {
    label: "Ruta activa: Fuera de casa → túnel cifrado Tailscale → UFW → bóveda HTTPS (:443 → 127.0.0.1:8080).",
    activeEdges: ["edge-wan-ts", "edge-ts-ufw", "edge-ufw-loop"],
    blockedEdges: [],
    focusNode: "tailscale",
    blockedNode: null,
  },
  lan: {
    label: "Ruta activa: Dispositivo en casa (Wi-Fi LAN) → pasa por UFW hacia DNS (:53) y Fotos (:2283).",
    activeEdges: ["edge-ufw-adguard", "edge-ufw-immich"],
    blockedEdges: [],
    focusNode: "adguard",
    blockedNode: null,
  },
  intruder: {
    label: "Simulación bloqueada: Intento directo desde internet → 0 puertos abiertos en el módem.",
    activeEdges: [],
    blockedEdges: ["edge-wan-ufw"],
    focusNode: "wan",
    blockedNode: "wan",
  },
};

function selectNetworkNode(nodeId, customEdges = null, blockedEdges = []) {
  const data = NETWORK_NODES[nodeId];
  if (!data) return;

  document.querySelectorAll(".net-node").forEach((el) => {
    const isTarget = el.dataset.node === nodeId;
    el.classList.toggle("is-selected", isTarget);
    el.classList.remove("is-blocked-node");
  });

  const activeList = customEdges !== null ? customEdges : data.edges;
  document.querySelectorAll(".net-edge").forEach((edge) => {
    const id = edge.id;
    const isAct = activeList.includes(id);
    const isBlk = blockedEdges.includes(id);
    edge.classList.toggle("is-active", isAct);
    edge.classList.toggle("is-blocked", isBlk);
    edge.classList.toggle("is-dimmed", !isAct && !isBlk);
  });

  const panel = document.getElementById("net-inspector");
  if (!panel) return;
  panel.classList.remove("stage-fade");
  void panel.offsetWidth;
  panel.classList.add("stage-fade");

  document.getElementById("net-badge").textContent = data.badge;
  document.getElementById("net-title").textContent = data.title;
  document.getElementById("net-summary").textContent = data.summary;

  const portsBox = document.getElementById("net-ports");
  portsBox.innerHTML = data.ports
    .map(
      (p) =>
        `<span class="px-2.5 py-1 rounded-full text-xs font-mono bg-alabaster border border-[#D8CFC2] text-olive">${p}</span>`
    )
    .join("");

  const link = document.getElementById("net-doc-link");
  link.href = data.docUrl;
  document.getElementById("net-doc-label").textContent = data.docLabel;
}

function setTrafficSimulation(modeKey) {
  const mode = TRAFFIC_MODES[modeKey];
  if (!mode) return;

  document.querySelectorAll(".sim-btn").forEach((btn) => {
    const active = btn.dataset.sim === modeKey;
    btn.className = active
      ? "sim-btn px-4 py-2 rounded-full text-xs font-semibold bg-olive text-alabaster shadow-sm transition"
      : "sim-btn px-4 py-2 rounded-full text-xs font-medium bg-alabaster text-muted border border-[#D8CFC2] hover:border-olive hover:text-ink transition";
  });

  selectNetworkNode(mode.focusNode, mode.activeEdges, mode.blockedEdges);

  if (mode.blockedNode) {
    const blkEl = document.querySelector(`.net-node[data-node="${mode.blockedNode}"]`);
    if (blkEl) blkEl.classList.add("is-blocked-node");
  }

  const caption = document.getElementById("sim-caption");
  if (caption) caption.textContent = mode.label;
  updateNetworkSvgLines();
}

// --------------------------------------------------------------------------
// 2. DIAGRAMA INTERACTIVO DE SERVICIOS Y CONTENEDORES
// --------------------------------------------------------------------------
const SERVICES_DATA = {
  immich: {
    tag: "4 contenedores Docker · Fotos y videos",
    title: "Immich · Nube fotográfica familiar",
    short: "Supera los 15 GB por persona de Google Fotos para una familia de 4.",
    entry: "Red LAN → 192.168.1.193:2283",
    docUrl: `${REPO}#1-immich`,
    codeUrl: `${REPO}/blob/main/compose/immich/docker-compose.yml`,
    codeLabel: "compose/immich",
    nodes: [
      { icon: "🖼️", name: "immich_server", detail: "API REST y miniaturas" },
      { icon: "🧠", name: "immich_ml", detail: "Modelos IA locales" },
      { icon: "⚡", name: "valkey:9", detail: "Cola (@sha256)" },
      { icon: "🐘", name: "postgres:14", detail: "Checksums (@sha256)" },
    ],
    storage: "Partición separada /mnt/almacenamiento",
  },
  adguard: {
    tag: "1 contenedor en modo host · Red",
    title: "AdGuard Home · DNS, DHCP y AdBlock",
    short: "Protege toda la casa 24/7 contra anuncios maliciosos y rastreadores.",
    entry: "Modo host → 192.168.1.193 (:53 / :67 / :80)",
    docUrl: `${REPO}#2-adguard`,
    codeUrl: `${REPO}/blob/main/compose/adguard/docker-compose.yml`,
    codeLabel: "compose/adguard",
    nodes: [
      { icon: "🛡️", name: "4 listas activas", detail: "AdGuard · OISD · AdAway · StevenBlack" },
      { icon: "🔒", name: "DoH configurado", detail: "v2.0: quitar mezcla UDP plano" },
      { icon: "📡", name: "DHCPv4 activo", detail: "Reparte .10–.200 en enp3s1" },
      { icon: "🧱", name: "network_mode: host", detail: "Ve IPs reales bajo UFW" },
    ],
    storage: "Carpetas locales ./workdir y ./confdir",
  },
  vaultwarden: {
    tag: "1 contenedor aislado · Contraseñas",
    title: "Vaultwarden · Bóveda privada",
    short: "Claves fuertes sincronizadas sin abrir la bóveda a internet público.",
    entry: "Tailscale HTTPS (:443) → 127.0.0.1:8080",
    docUrl: `${REPO}#3-vaultwarden`,
    codeUrl: `${REPO}/blob/main/compose/vaultwarden/docker-compose.yml`,
    codeLabel: "compose/vaultwarden",
    nodes: [
      { icon: "🔐", name: "Solo loopback", detail: "Cerrado al Wi-Fi en HTTP" },
      { icon: "🌐", name: "Tailscale Serve", detail: "TLS válido para Bitwarden" },
      { icon: "🚫", name: "Signups cerrados", detail: "SIGNUPS_ALLOWED=false" },
      { icon: "🛡️", name: "no-new-privileges", detail: "Contenedor endurecido" },
    ],
    storage: "Base SQLite exportada a diario en caliente",
  },
  bot: {
    tag: "Servicio 24/7 · Python + SQLite",
    title: "casa-bot · Asistente de Telegram",
    short: "Migrado de Node.js a Python para organizar el día a día de la casa.",
    entry: "Conexión saliente (0 puertos abiertos)",
    docUrl: `${REPO}#4-bot-de-telegram`,
    codeUrl: `${REPO}#4-bot-de-telegram`,
    codeLabel: "Repo privado en desarrollo",
    nodes: [
      { icon: "💸", name: "Gastos y compras", detail: "Listas compartidas en SQLite" },
      { icon: "🔔", name: "Recordatorios", detail: "Facturas fijas y basura" },
      { icon: "☀️", name: "Resumen diario", detail: "Clima y noticias automáticas" },
      { icon: "📶", name: "Wi-Fi con PIN", detail: "Red principal e invitados" },
    ],
    storage: "Código recuperado intacto tras el corto eléctrico",
  },
};

function renderServiceDiagram(key) {
  const s = SERVICES_DATA[key];
  if (!s) return;

  document.querySelectorAll(".srv-tab").forEach((btn) => {
    const active = btn.dataset.srv === key;
    btn.className = active
      ? "srv-tab text-left p-4 rounded-2xl border-2 border-olive bg-sand shadow-sm transition"
      : "srv-tab text-left p-4 rounded-2xl border border-[#DFD6C9] bg-white hover:border-olive/50 transition";
  });

  const stage = document.getElementById("srv-stage");
  stage.classList.remove("stage-fade");
  void stage.offsetWidth;
  stage.classList.add("stage-fade");

  document.getElementById("srv-tag").textContent = s.tag;
  document.getElementById("srv-title").textContent = s.title;
  document.getElementById("srv-short").textContent = s.short;
  document.getElementById("srv-entry").textContent = s.entry;
  document.getElementById("srv-storage").textContent = s.storage;

  document.getElementById("srv-doc-link").href = s.docUrl;
  document.getElementById("srv-code-link").href = s.codeUrl;
  document.getElementById("srv-code-label").textContent = s.codeLabel;

  const grid = document.getElementById("srv-nodes-grid");
  grid.innerHTML = s.nodes
    .map(
      (n) => `
      <div class="p-3.5 rounded-2xl bg-alabaster border border-[#E2D9CC] flex items-start gap-3">
        <span class="text-xl leading-none mt-0.5">${n.icon}</span>
        <div>
          <p class="font-mono text-xs font-semibold text-ink">${n.name}</p>
          <p class="text-xs text-muted mt-0.5">${n.detail}</p>
        </div>
      </div>`
    )
    .join("");
}

// --------------------------------------------------------------------------
// 3. PIPELINE ANIMADO DEL RESPALDO CIFRADO 3-2-1
// --------------------------------------------------------------------------
const BACKUP_STEPS = [
  {
    step: "Etapa 01 · 3:00 PM",
    title: "Reloj y jaula systemd",
    transform: "backup-3-2-1.timer → ProtectHome=read-only · Nice=10",
    desc: "Prioridad baja para no frenar el servidor del 2010 y bloqueo de escritura sobre /home.",
    url: `${REPO}/tree/main/systemd`,
  },
  {
    step: "Etapa 02 · Consistencia",
    title: "Volcados limpios en caliente",
    transform: "Postgres & SQLite vivos → pg_dump + backups íntegros",
    desc: "Exporta bases limpias en staging/exports en vez de copiar archivos abiertos con cp.",
    url: `${REPO}#3-automatizaci%C3%B3n-y-protecci%C3%B3n-del-respaldo-systemd`,
  },
  {
    step: "Etapa 03 · Deduplicación",
    title: "Troceo por contenido + IDs SHA-256",
    transform: "Fotos y configs → trozos únicos identificados con SHA-256",
    desc: "Divide archivos en trozos variables por contenido, identifica cada bloque con SHA-256 y descarta duplicados.",
    url: `${REPO}#6-respaldo-cifrado-autom%C3%A1tico-por-si-el-servidor-muere`,
  },
  {
    step: "Etapa 04 · Cifrado autenticado",
    title: "AES-256-CTR + Poly1305-AES",
    transform: "scrypt → AES-256-CTR + sello Poly1305-AES (16 B)",
    desc: "Cifra cada bloque con AES-256-CTR y autentica su integridad con Poly1305-AES; si un byte cambia, restic lo detecta.",
    url: `${REPO}#6-respaldo-cifrado-autom%C3%A1tico-por-si-el-servidor-muere`,
  },
  {
    step: "Etapa 05 · Nube aislada",
    title: "rclone + Google Drive API",
    transform: "Doble copia (local + nube) → OAuth permiso drive.file",
    desc: "Client ID propio que solo ve la carpeta cifrada del respaldo y nada más de Google Drive.",
    url: `${REPO}#3-automatizaci%C3%B3n-y-protecci%C3%B3n-del-respaldo-systemd`,
  },
];

let backupTimer = null;

function selectBackupStep(index) {
  const item = BACKUP_STEPS[index];
  if (!item) return;

  document.querySelectorAll(".pipe-step").forEach((el, idx) => {
    el.classList.toggle("is-current", idx === index);
  });

  const bar = document.getElementById("pipe-progress");
  if (bar) bar.style.width = `${((index + 1) / BACKUP_STEPS.length) * 100}%`;

  const box = document.getElementById("pipe-detail");
  box.classList.remove("stage-fade");
  void box.offsetWidth;
  box.classList.add("stage-fade");

  document.getElementById("pipe-step-tag").textContent = item.step;
  document.getElementById("pipe-title").textContent = item.title;
  document.getElementById("pipe-transform").textContent = item.transform;
  document.getElementById("pipe-desc").textContent = item.desc;
  document.getElementById("pipe-link").href = item.url;
}

function playBackupAnimation() {
  if (backupTimer) {
    clearInterval(backupTimer);
    backupTimer = null;
  }
  const btn = document.getElementById("pipe-play-btn");
  let idx = 0;
  selectBackupStep(0);
  btn.textContent = "⏳ Simulando 3:00 PM…";

  backupTimer = setInterval(() => {
    idx += 1;
    if (idx >= BACKUP_STEPS.length) {
      clearInterval(backupTimer);
      backupTimer = null;
      btn.textContent = "▶ Simular respaldo 3:00 PM";
      return;
    }
    selectBackupStep(idx);
  }, 1450);
}

// --------------------------------------------------------------------------
// 4. POSTMORTEM (PASOS DR) Y RADAR DE LOS 9 HALLAZGOS
// --------------------------------------------------------------------------
const DR_STEPS = [
  {
    title: "1. rclone en modo solo lectura",
    cmd: "Google Cloud OAuth · protección contra escritura",
    text: "Evitó cualquier riesgo de borrar o pisar por error el único respaldo vivo.",
    anchor: `${REPO}#1-autenticaci%C3%B3n-con-rclone`,
  },
  {
    title: "2. Llave maestra respaldada en papel",
    cmd: "Sin depender de Vaultwarden apagado",
    text: "La copia física en papel (y caché offline) permitió abrir restic con el servidor muerto.",
    anchor: `${REPO}#2-autenticaci%C3%B3n-en-restic`,
  },
  {
    title: "3. Verificación matemática (0 errores)",
    cmd: "restic snapshots && restic check",
    text: "Confirmó copias íntegras hasta el 4 de diciembre sin ningún bloque dañado.",
    anchor: `${REPO}#3-verificar-el-estado-del-backup`,
  },
  {
    title: "4. Restauración selectiva al instante",
    cmd: "restic restore latest --include /var/lib/backup-3-2-1/staging/exports --include /home/gaboadmin/casa-bot",
    text: "Recuperó solo las dos rutas livianas (configs/bases de datos y código Python) sin descargar gigas de más.",
    anchor: `${REPO}#4-restauraci%C3%B3n-selectiva`,
  },
];

function selectDrStep(idx) {
  const step = DR_STEPS[idx];
  if (!step) return;

  document.querySelectorAll(".dr-btn").forEach((b, i) => {
    b.className =
      i === idx
        ? "dr-btn px-3.5 py-2 rounded-full text-xs font-semibold bg-olive text-alabaster transition"
        : "dr-btn px-3.5 py-2 rounded-full text-xs font-medium bg-white text-muted border border-[#D8CFC2] hover:border-olive hover:text-ink transition";
  });

  const card = document.getElementById("dr-card");
  card.classList.remove("stage-fade");
  void card.offsetWidth;
  card.classList.add("stage-fade");

  document.getElementById("dr-title").textContent = step.title;
  document.getElementById("dr-cmd").textContent = step.cmd;
  document.getElementById("dr-text").textContent = step.text;
  document.getElementById("dr-link").href = step.anchor;
}

const AUDIT_FINDINGS = [
  {
    cat: "red",
    area: "DNS AdGuard",
    code: "CWE-319 · WEK-022",
    issue: "Mezcla DoH con UDP plano en fastest_addr.",
    fix: "Solo rutas cifradas DoH/DoT.",
  },
  {
    cat: "red",
    area: "Paneles LAN",
    code: "CWE-319 · WEK-372",
    issue: "AdGuard (:80) e Immich (:2283) en HTTP local.",
    fix: "Proxy TLS local o Tailscale Serve.",
  },
  {
    cat: "red",
    area: "UFW + Docker",
    code: "CWE-284 · WEK-392",
    issue: "Falta filtro DOCKER-USER y tailscale0 amplio.",
    fix: "Cerrar DOCKER-USER y limitar a 22/443.",
  },
  {
    cat: "red",
    area: "Rango DHCP",
    code: "RFC 2131 · RFC 3849",
    issue: "IP fija .193 dentro de .10–.200 y dhcpv6 activo.",
    fix: "Recortar pool a .10–.180 y apagar dhcpv6.",
  },
  {
    cat: "docker",
    area: "Imágenes Docker",
    code: "CIS 4.7 · WEK-120",
    issue: "Etiquetas :latest y v2 sin digest @sha256.",
    fix: "Fijar todas con huella @sha256.",
  },
  {
    cat: "docker",
    area: "Privilegios",
    code: "CIS 5.4 · CWE-250",
    issue: "Sin cap_drop y usuario en grupos docker/lxd.",
    fix: "cap_drop: [ALL] y sudo explícito.",
  },
  {
    cat: "docker",
    area: "RAM y Logs",
    code: "CIS 5.10 · CWE-770",
    issue: "Sin topes mem_limit ni rotación daemon.json.",
    fix: "Limitar recursos y rotar logs 10 MB.",
  },
  {
    cat: "sistema",
    area: "Disco y SSH",
    code: "CWE-311 · WEK-435",
    issue: "HDD sin LUKS, kernel pendiente y X11 activo.",
    fix: "SSD con LUKS2 y endurecer sshd.",
  },
  {
    cat: "sistema",
    area: "Continuidad",
    code: "CWE-778 · WEK-399",
    issue: "Sin UPS, sin alerta externa y .sh sin exportar.",
    fix: "Monitor externo, UPS y auto-copia.",
  },
];

function renderAudit(filter = "todos") {
  document.querySelectorAll(".audit-filter").forEach((btn) => {
    const active = btn.dataset.filter === filter;
    btn.className = active
      ? "audit-filter px-3.5 py-1.5 rounded-full text-xs font-semibold bg-olive text-alabaster transition"
      : "audit-filter px-3.5 py-1.5 rounded-full text-xs font-medium bg-white text-muted border border-[#D8CFC2] hover:border-olive hover:text-ink transition";
  });

  const list =
    filter === "todos"
      ? AUDIT_FINDINGS
      : AUDIT_FINDINGS.filter((item) => item.cat === filter);

  const grid = document.getElementById("audit-grid");
  grid.innerHTML = list
    .map(
      (f) => `
      <a href="${REPO}#5-autoevaluaci%C3%B3n-de-seguridad-auditor%C3%ADa-postmortem"
         target="_blank" rel="noopener noreferrer"
         class="card-lift group p-4 rounded-2xl bg-white border border-[#E2D9CC] hover:border-olive flex flex-col justify-between gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold text-sm text-ink group-hover:text-sage transition">${f.area}</span>
          <span class="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#FCECE8] text-[#B54D34] border border-[#F3CEC5]">${f.code}</span>
        </div>
        <div class="text-xs space-y-1">
          <p class="text-muted"><strong class="text-ink">Detectado:</strong> ${f.issue}</p>
          <p class="text-sage"><strong>Mejora v2.0:</strong> ${f.fix}</p>
        </div>
        <span class="text-[11px] font-medium text-oliveMid inline-flex items-center gap-1">
          Ver fila en doc oficial ↗
        </span>
      </a>`
    )
    .join("");
}

// --------------------------------------------------------------------------
// INICIALIZACIÓN
// --------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".net-node").forEach((node) => {
    node.addEventListener("click", () => selectNetworkNode(node.dataset.node));
  });
  document.querySelectorAll(".sim-btn").forEach((btn) => {
    btn.addEventListener("click", () => setTrafficSimulation(btn.dataset.sim));
  });
  setTrafficSimulation("remote");
  window.addEventListener("resize", updateNetworkSvgLines);
  setTimeout(updateNetworkSvgLines, 80);

  document.querySelectorAll(".srv-tab").forEach((btn) => {
    btn.addEventListener("click", () => renderServiceDiagram(btn.dataset.srv));
  });
  renderServiceDiagram("immich");

  document.querySelectorAll(".pipe-step").forEach((step, idx) => {
    step.addEventListener("click", () => {
      if (backupTimer) {
        clearInterval(backupTimer);
        backupTimer = null;
        document.getElementById("pipe-play-btn").textContent = "▶ Simular respaldo 3:00 PM";
      }
      selectBackupStep(idx);
    });
  });
  document
    .getElementById("pipe-play-btn")
    .addEventListener("click", playBackupAnimation);
  selectBackupStep(0);

  document.querySelectorAll(".dr-btn").forEach((btn, idx) => {
    btn.addEventListener("click", () => selectDrStep(idx));
  });
  selectDrStep(2);

  document.querySelectorAll(".audit-filter").forEach((btn) => {
    btn.addEventListener("click", () => renderAudit(btn.dataset.filter));
  });
  renderAudit("todos");

  document.documentElement.classList.add("js-ready");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
});
