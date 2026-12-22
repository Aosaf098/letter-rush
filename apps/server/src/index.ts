import { loadConfig } from "./config";
import { createServer } from "./server";

const config = loadConfig(process.env);
const { httpServer } = createServer(config);

httpServer.listen(config.port, () => {
  console.log(`Letter Rush server listening on http://localhost:${config.port}`);
  console.log(
    config.supabase
      ? "Accounts: on"
      : "Accounts: off (SUPABASE_URL or SUPABASE_SECRET_KEY not set; everyone plays as a guest)",
  );
});
