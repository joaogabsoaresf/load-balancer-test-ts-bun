import { serve } from "bun";

let ports: number[] = [];
let index = 0;

function nextBackend() {
  if (ports.length === 0) {
    return null;
  }

  const port = ports[index];
  index = (index + 1) % ports.length;
  return `http://localhost:${port}`;
}

if (process.env.BACKENDS) {
  ports = process.env.BACKENDS.split(",").map(Number);
  console.log("[LB] Inicial → backends:", ports.join(", "));
}

(async () => {
  for await (const chunk of Bun.stdin.stream()) {
    const msg = new TextDecoder().decode(chunk).trim();
    try {
      ports = JSON.parse(msg);
      index = 0;
      console.log("[LB] Backends atualizados:", ports.join(", "));
    } catch (e) {
      console.log("[LB] Erro ao atualizar backends:", e);
    }
  }
})();

serve({
  port: 3000,
  async fetch(req) {
    const target = nextBackend();

    if (!target) {
      return new Response("Nenhum backend disponível", { status: 503 });
    }

    const url = new URL(req.url);
    const proxyUrl = target + url.pathname + url.search;

    return fetch(proxyUrl, {
      method: req.method,
      headers: req.headers,
      body: req.body,
    });
  },
});

console.log(`Load balancer ativo → backends: ${ports.join(", ")}`);
