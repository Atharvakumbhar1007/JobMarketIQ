# Security and privacy status

JobMarketIQ 2.0 is a local-development prototype, not a production service.

- The original main branch contains a tracked .env file. Its contents have not been inspected here. The upgrade branch removes that file from its current tree, adds a blank example and ignores future private files. This does not erase Git history, forks or clones. The owner should privately review the old file, revoke/rotate any exposed credentials, and decide on history cleanup before production.
- The backend now defaults to explicit localhost frontend origins. Override JOBMARKETIQ_CORS_ORIGINS with the exact trusted origins, not '*'. CORS is not authentication.
- Keep the API on loopback for local development. Do not expose resume uploads or LLM endpoints publicly until authentication, authorization, rate limiting, request size enforcement, sandboxed PDF workers with resource/time limits, HTTPS and operational security controls are implemented and tested.
- PDF parsing is bounded by input size, pages and extracted text, but these limits alone cannot prevent every malicious or decompression-heavy document. Use trusted files locally. Never send raw PDF bytes or personal contact data to an LLM.
- Optional AI drafts send job title and selected skill mentions to the configured OpenAI endpoint only after opt-in in the UI. An API client can call the endpoint directly; this is not a server-side identity/consent audit. Store=false requests no response storage but does not guarantee zero retention. Review provider policies and charges. Treat outputs as unverified drafts.
- Job-source data is untrusted. No arbitrary URL fetches, login automation, CAPTCHA bypass, auto-apply, or automated email delivery. HTTPS link syntax and source publication are not independent verification.
- Tracker data lives in browser local storage; private reports stay on local disk. Shared devices and backup/sync systems can expose them. Export or clear tracker records as needed.
- Review dependency advisories and create a reproducible lockfile for deployment. The portable development requirements use bounded ranges and are not a verified production lock.
- The salary model uses pickle; only load locally generated, trusted artifacts. Synthetic metrics do not establish real-world salary accuracy.
