import { buildApp } from "./app";
import { config } from "./config";
import { attachRealtime } from "./plugins/events";

const app = buildApp();

await app.listen({ port: config.PORT, host: "0.0.0.0" });
attachRealtime(app.server);
