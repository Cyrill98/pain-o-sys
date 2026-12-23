# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Clients (guests, no account):** a broad mix of homeowners, landlords and agents, and shop and office owners anywhere in Malaysia, mostly on a phone. English or Bahasa Melayu. They want to see a color on their own wall and ask for a quote without a long exchange.
- **The painter (single admin):** the owner's father. Comfortable with a phone and computer. Receives requests, replies on WhatsApp, and maintains the paint color list.

## Product Purpose

PakManCat's own quote-request app. A client says what needs painting, previews colors on a photo of their own wall, and sends the request to the painter's WhatsApp. Success is a request that arrives with enough detail and photos to plan a site visit, and that turns into a job.

## Positioning

One experienced painter with over 20 years of work, covering all of Malaysia, known for careful, clean, and on-time work. Clients can try his actual paint colors on their own wall before asking for a price.

## Operating Context

- The quote conversation happens in WhatsApp; no prices are shown in the app.
- A site visit comes before a firm price or schedule.
- The client link is shared directly or as a link on WhatsApp and social pages.

## Capabilities and Constraints

- Guest flow: property type, areas, per-area color, size and condition, contact details, WhatsApp hand-off.
- Photo visualizer with in-browser wall selection (SlimSAM) and a color-based fallback. Live camera preview is deferred.
- Admin: requests, color catalog (no fixed paint brand; he enters or imports colors), settings, deletion and retention.
- English and Bahasa Melayu throughout.
- PWA built with React, Tailwind and shadcn/ui; strict content security policy.
- Preview colors are indicative only; the app says so and offers a physical sample.
- Open: domain, WhatsApp number, final business registration name.

## Brand Commitments

- Name: **PakManCat** (chosen by the owner; availability and trademark not checked).
- No logo, van or signboard design, or existing colors.
- Stated strengths, which may be claimed: over 20 years of experience; careful and clean; fast and reliable. Area served: all of Malaysia.

## Evidence on Hand

- No photos of past jobs, testimonials, client names, certifications or ratings. Do not invent any, and do not present stock interior photos as his work.
- The 20 test photos in `apps/web/phase0-photos/` are third-party images for testing only and must not appear in the product.

## Product Principles

- Paint colors must read true: the interface never competes with the swatches.
- One hand, one phone: nothing a client enters is lost by Back, a call or a refresh.
- Claim only what is real.
- The painter's tasks stay as simple as replying to a WhatsApp message.

## Accessibility & Inclusion

Full parity between English and Bahasa Melayu; usable on mid-range phones and mobile data.
