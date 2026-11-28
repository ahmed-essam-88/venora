# AI features

- Product search by sentence (`/api/search`): keyword and rule parser (audience, kind, colour, budget, occasion; English and Arabic). No model.
- Outfit suggestions: colour wheel rules on real colour hex values. No model.
- Recommendations: saved preferences, wishlist, purchases, popularity. No model.
- Chat and description drafting: **Ollama** (local). `GET /api/assistant?kind=status` reports availability. If Ollama or the model is missing the API returns 503 with install instructions. It never returns a canned answer.

Install: https://ollama.com then `ollama pull qwen2.5:1.5b` (about 1 GB download, runs on CPU with 2 GB free RAM, GPU used automatically if present). Change the model with `OLLAMA_MODEL`. The assistant is instructed to talk about clothing, colours, occasions and product attributes only, and never to judge bodies or appearance. This has not been tested against a running model in this build (none was installed), only the unavailable path.
