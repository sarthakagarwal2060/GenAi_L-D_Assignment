import "dotenv/config";
import { connectDB } from "./config/db.js";
import { createChatModel } from "./config/llm.js";
import Conversation from "./models/Conversation.js";
import Message from "./models/Message.js";
import { createPersistentMemoryService } from "./services/memory.service.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const memory = createPersistentMemoryService({
  ConversationModel: Conversation,
  MessageModel: Message,
});
const app = createApp({ llm, memory });

try {
  await connectDB();
  const port = Number(process.env.PORT) || 3013;
  app.listen(port, () => console.log(`Persistent Memory API listening on http://localhost:${port}`));
} catch (err) {
  console.error("Startup failed:", err?.name || "UnknownError");
  process.exit(1);
}
