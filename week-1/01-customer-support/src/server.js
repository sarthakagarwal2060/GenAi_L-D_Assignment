import { createGeminiClient } from "./config/gemini.js";
import { createSupportService } from "./services/support.service.js";
import { createApp } from "./app.js";

const client = createGeminiClient();
const generateReply = createSupportService(client);
const app = createApp({ generateReply });

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => {
  console.log(`Customer Support Assistant running on http://localhost:${PORT}`);
});
