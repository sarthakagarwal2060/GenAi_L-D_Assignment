import { createChatModel } from "./config/llm.js";
import { createEvaluatorService } from "./services/evaluator.service.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const evaluateAnswer = createEvaluatorService(llm);
const app = createApp({ evaluateAnswer });

const PORT = Number(process.env.PORT) || 3002;
app.listen(PORT, () => {
  console.log(`Interview Evaluator running on http://localhost:${PORT}`);
});
