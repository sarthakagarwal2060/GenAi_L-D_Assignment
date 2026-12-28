import { createShoppingDependencies } from "./config/clients.js";
import { createShoppingService } from "./services/shopping.service.js";
import { createApp } from "./app.js";

const deps = createShoppingDependencies();
const chatShopping = createShoppingService(deps);
const app = createApp({ chatShopping });

const PORT = Number(process.env.PORT) || 3006;
app.listen(PORT, () => {
  console.log(`Shopping Advisor running on http://localhost:${PORT}`);
});
