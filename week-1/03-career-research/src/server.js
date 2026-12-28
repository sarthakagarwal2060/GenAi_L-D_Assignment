import { createAgentDependencies } from "./config/clients.js";
import { createCareerService } from "./services/career.service.js";
import { createApp } from "./app.js";

const deps = createAgentDependencies();
const analyzeCareer = createCareerService(deps);
const app = createApp({ analyzeCareer });

const PORT = Number(process.env.PORT) || 3003;
app.listen(PORT, () => {
  console.log(`Career Research Assistant running on http://localhost:${PORT}`);
});
