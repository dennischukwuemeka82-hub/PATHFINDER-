# Implementation decisions and unresolved gates

- Initial architecture: NestJS modular monolith, PostgreSQL, explicit domain modules.
- Member identity: internal UUID; unique E.164 phone contact for login.
- Membership activation: payment provider event -> signature validation -> provider-side transaction verification -> idempotent DB transaction -> activation token -> WhatsApp delivery -> token redemption -> first PIN -> profile and agreement completion.
- Do not trust browser return URLs, screenshots, user-submitted references or webhook payload fields without provider verification.
- Clinical data: separate clinical service identity and strict case-assignment/supervision policies. The baseline intentionally denies general runtime access.
- Community: public read only for published, moderated content; writes require active membership and profile completion; moderation actions audited.
- AI: separate non-clinical community guide from AI counselling experience; clear AI disclosure, bounded scope, no diagnosis/prescribing, human escalation.
- International launch: country-specific professional registration, privacy, child safeguarding, emergency pathways, payment availability and data residency require legal/clinical review.
