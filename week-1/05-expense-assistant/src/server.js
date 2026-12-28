import { createChatModel } from "./config/llm.js";
import { createExpenseService } from "./services/expense.service.js";
import { createApp } from "./app.js";

const llm = createChatModel();
const chatExpenses = createExpenseService(llm);
const app = createApp({ chatExpenses });

const PORT = Number(process.env.PORT) || 3005;
app.listen(PORT, () => {
  console.log(`Smart Expense Assistant running on http://localhost:${PORT}`);
});
