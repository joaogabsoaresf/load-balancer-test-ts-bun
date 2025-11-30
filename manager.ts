import { spawn } from "bun";

let instanceCount = 3;
let lbProcess: any = null;

interface Instance {
  port: number;
  proc: ReturnType<typeof spawn>;
}

const instances: Instance[] = [];

async function startInstances() {
  for (let i = 0; i < instanceCount; i++) {
    await createInstance();
  }
}

async function createInstance() {
  const port = 4000 + instances.length;
  const proc = spawn({
    cmd: ["/opt/homebrew/bin/bun", "run", "backend.ts"],
    env: {
      PORT: String(port),
    },
    stdout: "pipe",
    stderr: "pipe",
  });

  instances.push({ port, proc });

  readStream(proc.stdout, `[Backend ${port}]`);
  readStream(proc.stderr, `[Backend ${port} ERROR]`);

  console.log(`Instância criada → Porta ${port}`);
}

async function dropInstance() {
  const inst = instances.pop();
  if (!inst) {
    console.log("Nenhuma instância para remover.");
    return;
  }

  inst.proc.kill();
  console.log(`Instância na porta ${inst.port} finalizada.`);
}

function readStream(stream: ReadableStream, prefix: string) {
  (async () => {
    for await (const chunk of stream) {
      console.log(prefix, new TextDecoder().decode(chunk).trim());
    }
  })();
}

async function startLoadBalancer() {
  const ports = instances.map((i) => i.port).join(",");
  lbProcess = spawn({
    cmd: ["/opt/homebrew/bin/bun", "run", "load-balancer.ts"],
    env: {
      BACKENDS: ports,
    },
    stdout: "pipe",
    stderr: "pipe",
    stdin: "pipe",
  });

  readStream(lbProcess.stdout, "[LB]");
  readStream(lbProcess.stderr, "[LB ERROR]");

  console.log("Load balancer iniciado.");
}

async function updateLoadBalancer() {
  console.log("Atualizando portas do load balancer...");
  const ports = instances.map((i) => i.port);
  lbProcess.stdin.write(JSON.stringify(ports) + "\n");
}

async function main() {
  console.clear();
  console.log("Inicializando instâncias...");

  await startInstances();
  await startLoadBalancer();

  console.log("\nComandos disponíveis:");
  console.log("  add → iniciar nova instância");
  console.log("  rm  → remover última instância");
  console.log("");
  console.log("Use Ctrl+C para sair.");

  for await (const chunk of Bun.stdin.stream()) {
    const cmd = new TextDecoder().decode(chunk).trim();
    if (cmd === "add") {
      createInstance();
      updateLoadBalancer();
    } else if (cmd === "rm") {
      dropInstance();
      updateLoadBalancer();
    }
  }
}

main();
