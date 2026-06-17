---
name: Replit AI proxy model names
description: Correct model IDs and API parameter quirks for Replit's OpenAI proxy (AI Integrations)
---

## Model IDs

- `gpt-5.4` — highest quality (GPT-5 Pro tier)
- `gpt-5-mini` — fast, lower cost

**Why:** `gpt-5` (without `.4`) does not exist on the Replit proxy and returns 400. The correct name is `gpt-5.4`.

## Parameter quirks

- Use `max_completion_tokens` instead of `max_tokens` when calling these models.
- `max_tokens` causes a 400 error: `"Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead."`

**How to apply:** Any `openai.chat.completions.create({...})` call targeting `gpt-5.4` or `gpt-5-mini` must use `max_completion_tokens`, not `max_tokens`.
