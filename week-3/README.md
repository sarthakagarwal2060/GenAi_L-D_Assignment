# Week 3 Assignments — Conversation Memory & Persistence

Three progressive implementations showing why LLMs are stateless and how applications manage conversation memory across RAM and MongoDB.

| # | Folder | Milestone | Storage |
| --- | --- | --- | --- |
| 01 | [01-memory-enabled-tutor](01-memory-enabled-tutor/README.md) | Stateless → Global Array → `Map`-backed tutor | In-memory (`Map`) |
| 02 | [02-multi-chat-frontend](02-multi-chat-frontend/README.md) | Multi-conversation React UI using `crypto.randomUUID()` | React state + Server `Map` |
| 03 | [03-persistent-conversation-memory](03-persistent-conversation-memory/README.md) | Persistent `Conversation` & `Message` collections + history API | MongoDB (Mongoose) |

## Security & Architecture Limitations (Documented Across Week 3)

- **ID partitioning is not authentication:** Anyone knowing a `conversationId` can read or append to it in these single-user local classroom apps.
- **RAM lifetime (01 & 02):** `Map`-backed histories disappear on process restart.
- **Concurrency:** Simultaneous turns on the same `conversationId` can interleave reads/writes (race condition) without per-conversation locking or versioning.
- **Unbounded context:** Full message history is replayed on every request; very long threads will eventually hit model token limits (sliding windows / summarization are reserved for future modules).
- **Non-atomic MongoDB writes (03):** Upserting `Conversation` metadata and inserting `Message` documents are separate operations; production systems should wrap them in a transaction or handle partial failure cleanup.
