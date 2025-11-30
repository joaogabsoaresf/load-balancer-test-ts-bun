import { serve } from "bun";

const PORT = Number(process.env.PORT);

serve({
    port: PORT,
    fetch(req) {
        console.log(`hello from backend ${PORT}`); 
        return new Response(`Backend rodando na porta ${PORT}`);
    },
})

console.log(`Backend iniciado na porta ${PORT}`);