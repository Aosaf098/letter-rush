import { loadConfig } from "./config";
import { createServer } from "./server";

const config = loadConfig(process.env);
const { httpServer } = createServer(config);

httpServer.listen(config.port, () => {
  console.log(`Letter Rush server listening on http://localhost:${config.port}`);
});
