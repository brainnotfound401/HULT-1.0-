// Starts the dev server and shares it through an ngrok tunnel, then prints the public link.
// Needs your ngrok token in the NGROK_AUTHTOKEN environment variable
// (find it at https://dashboard.ngrok.com/get-started/your-authtoken). Press Ctrl+C to stop sharing.
import { createServer } from "vite";
import ngrok from "@ngrok/ngrok";

if (!process.env.NGROK_AUTHTOKEN) {
  console.error("Set your ngrok token first, then run this again:");
  console.error('  macOS / Linux:  export NGROK_AUTHTOKEN="your-token"');
  console.error('  Windows (PowerShell):  $env:NGROK_AUTHTOKEN="your-token"');
  process.exit(1);
}

const server = await createServer({ server: { host: true } });
await server.listen();
const port = server.httpServer.address().port;
const listener = await ngrok.forward({ addr: port, authtoken_from_env: true });

console.log(`\n  Local:  http://localhost:${port}`);
console.log(`  Share:  ${listener.url()}\n`);
console.log("  Anyone with the Share link can open the site while this runs. Press Ctrl+C to stop.\n");

const stop = async () => {
  await ngrok.disconnect();
  await server.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
