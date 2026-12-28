import { createChatModel } from "./config/llm.js";
import { createMemoryService } from "./services/memory.service.js";
import { createTutorService } from "./services/tutor.service.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const memory = createMemoryService();
const chat = createTutorService({ llm, memory });
const app = createApp({ chat, memory });

const PORT = Number(process.env.PORT) || 3011;
app.listen(PORT, () => {
  console.log(`Memory-Enabled Tutor running on http://localhost:${PORT}`);
});
