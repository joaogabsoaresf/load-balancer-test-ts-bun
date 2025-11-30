import { serve } from "bun";

let ports = process.env.BACKENDS!.split(",").map(Number);
let index = 0;

function nextBackend() {
  const port = ports[index];
  index = (index + 1) % ports.length;
  return `http://localhost:${port}`;
}

serve({
  port: 3000,
  async fetch(req) {
    const target = nextBackend();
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
