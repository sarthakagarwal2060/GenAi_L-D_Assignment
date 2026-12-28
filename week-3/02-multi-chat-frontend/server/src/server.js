import { createChatModel } from "./config/llm.js";
import { createMemoryService } from "./services/memory.service.js";
import { createApp } from "./app.js";

const app = createApp({ llm: createChatModel(), memory: createMemoryService() });
const PORT = Number(process.env.PORT) || 3012;
app.listen(PORT, () => console.log(`Multi-Chat Map Server running on http://localhost:${PORT}`));
