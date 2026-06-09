---
name: react-icons/si v5 icon name changes
description: SiLinkedin is not exported in react-icons/si v5.6.0 — covers what to use instead
---

## Rule

`SiLinkedin` does not exist in `react-icons/si` v5. Attempting to import it causes a TS2724 type error.

**Why:** react-icons v5 renamed or removed several brand icons. LinkedIn's icon is absent from the si (Simple Icons) set in this version.

**How to apply:** When you need a LinkedIn icon in this project, import `Linkedin` from `lucide-react` instead:

```tsx
import { Linkedin } from "lucide-react";
```

This applies to any component using react-icons/si for brand logos. Always verify icon exports before adding new si icons with: grepping the package's index.d.ts or running a quick node import check against `node_modules/react-icons/si/index.mjs`.
