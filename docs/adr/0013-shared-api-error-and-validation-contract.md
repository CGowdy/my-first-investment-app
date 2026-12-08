# Shared API error and validation contract

Application HTTP failures use one envelope, `{error: {code, message}}`, with stable machine-readable codes and human messages safe for UI display. Success responses stay unwrapped payloads. Untrusted JSON bodies are read safely and validated by framework-independent parsers (hand-rolled, not a schema library) before authorization and domain commands run, so mock and Mongo paths share the same rejection semantics without coupling the contract to Zod or similar tooling until the surface stabilizes further.

## Considered Options

- Adopt Zod (or another schema library) at every route now — rejected for this slice because existing domain parsers already encode the product rules and adding a second validation stack would widen the change without changing the error contract.
- Keep ad-hoc `Response.json({error...})` per route — rejected because clients and future mobile consumers need one predictable shape and code vocabulary.
