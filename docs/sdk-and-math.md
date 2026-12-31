# Python SDK (`depcred`) & TypeScript Math Kernel (`@depcred/math`)

## 1. Pure-Stdlib Python SDK & CLI (`pip install depcred`)

Published on PyPI via GitHub Actions OIDC with PEP 740 digital attestations ([https://pypi.org/project/depcred/](https://pypi.org/project/depcred/)). Zero third-party runtime dependencies.

```bash
pip install depcred

# Terminal 3-second credibility audit
depcred score pydantic fastapi six
depcred search bs4
depcred audit pyproject.toml
```

```python
from depcred import DepCredClient

client = DepCredClient()
card = client.get_package_credibility("pydantic")
print(card["depcred_score"], card["verdict_tier"], card["dc_seal_v1"])
```

## 2. Dual-Engine Bit-Identical TypeScript Math Kernel (`@depcred/math`)

Published on JSR with a **100% quality score (9/9)** and `isolatedDeclarations: true` ([https://jsr.io/@depcred/math](https://jsr.io/@depcred/math)). Compatible across Cloudflare Workers, Deno, Node.js, Bun, and browsers.

```ts
import {
  auditDependencyManifest,
  parseDependencyManifest,
  recomputeWeightedDepcredScore,
} from "jsr:@depcred/math";

const parsed = parseDependencyManifest("fastapi>=0.115\npydantic>=2.10\nsix>=1.16");
console.log(parsed); // ["fastapi", "pydantic", "six"]
```
