import { createChatModel } from "./config/llm.js";
import { createHelpdeskService } from "./services/helpdesk.service.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const answerHelpdesk = createHelpdeskService(llm);
const app = createApp({ answerHelpdesk });

const PORT = Number(process.env.PORT) || 3004;
app.listen(PORT, () => {
  console.log(`University Helpdesk Agent running on http://localhost:${PORT}`);
});
