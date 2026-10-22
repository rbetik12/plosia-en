# Severity and priorities

## Severity: how bad it is when the bug happens

| Severity | When we use it | Example in Plosia |
|---|---|---|
| **Blocker** | The customer cannot buy or pay, no workaround | Payment fails for everyone |
| **Critical** | A key scenario is broken for a noticeable group, the workaround is not obvious; any money error | The discount is calculated incorrectly; orders cannot be created in one city |
| **Major** | A scenario is broken, but there is a clear workaround | Pickup does not work, but courier delivery does |
| **Minor** | Inconvenient, but the purchase is not affected | A filter resets after going back |
| **Trivial** | Cosmetic | A typo in an email |

Money is always at least **Critical**: a wrong amount, discount or charge.

## Priority: how fast we fix it

| Priority | Rule |
|---|---|
| **P1** — fix today | Blocker; or Critical affecting **≥ 30 users per day**; any payment issues |
| **P2** — next release | Other Critical and Major; errors seen by **≥ 10 users per day** |
| **P3** — when possible | Minor, Trivial; rare errors (**< 10 users per day**) with no impact on money |

If there is no data on the number of users, say so, set the priority by severity and mark it “needs clarification”.

## 5xx in Sentry

- Count only server errors: `http.status_code` 500–599. 4xx (wrong promo code, wrong password) are not server bugs.
- Warnings (`level:warning`) are not 5xx, even if they look scary.
- One Sentry issue ≠ one bug: one cause can produce several issues, and vice versa.
