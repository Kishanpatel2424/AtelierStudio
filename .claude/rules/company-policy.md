# Proposed company engineering policy
- Customer trust: designs and body measurements private by default; access scoped to authorized workspace members. Consent and retention/delete policies must be reviewed before production. Do not log raw measurements or private design content.
- Security: validate authorization on every resource; sanitize SVG and limit uploads; isolate compute workers; least privilege; no secrets in Git or client builds. Report vulnerabilities privately. No production data in fixtures.
- IP: record asset origin, license, permitted derivatives, attribution and redistribution rights. No unlicensed CLO assets or copied competitor UI. Do not publish customer designs without consent.
- Quality: no knowingly misleading results; label previews and estimates. Fit claims need calibrated material and physical sample validation. No production manufacturing export without validation.
- Change management: review changes, require approval for public contracts, irreversible migration, new paid service, legal terms or architecture shift. No unrelated refactors. Never disable security or CI safeguards.
- Cost: local first; quotas and budget alerts before cloud GPUs; authorization for spending. Release via reviewed CI and rollback plan; no deployment by agent without permission.
- These are proposed internal engineering policies, not legal terms or compliance certification; legal/privacy/HR requirements require qualified review.
