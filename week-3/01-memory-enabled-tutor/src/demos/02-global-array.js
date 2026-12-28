/**
 * Stage 2 Demo — Single module-level Array (unsafe shared history).
 * Demonstrates cross-conversation leakage when two users/chats share one global array.
 */
import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";

const sharedHistory = [];

function recordTurn(user, assistant) {
  sharedHistory.push({ role: "user", content: user }, { role: "assistant", content: assistant });
}

console.log("=== STAGE 2: GLOBAL SHARED ARRAY (LEAKAGE RISK) ===");
recordTurn(
  "[Chat A] My preferred language is JavaScript.",
  "Great! I'll use JavaScript examples.",
);
const chatBPrompt = "[Chat B] Which language do I prefer?";
const messagesSeenForChatB = [
  { role: "system", content: TUTOR_SYSTEM_PROMPT },
  ...sharedHistory,
  { role: "user", content: chatBPrompt },
];
console.log("\nMessages sent for Chat B:", JSON.stringify(messagesSeenForChatB, null, 2));
console.log("\nObservation: Chat A's JavaScript preference leaked into Chat B because both share one global array! Stage 3 fixes this with Map<conversationId, messages[]>.");
