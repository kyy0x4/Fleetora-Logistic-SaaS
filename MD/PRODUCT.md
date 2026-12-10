# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dispatchers monitor active vehicles and trips during daily operations. Operations admins review fleet performance and operational records. Tenko officers record driver and vehicle checks before departure. Managers review summaries and trends.

## Product Purpose

Fleet Monitoring SaaS brings fleet location, trip status, leadtime, eco-driving estimates, emissions estimates, and tenko checksheet records into one operational product. Success means teams can see fleet status promptly and review consistent trip and compliance records.

## Positioning

The product focuses on fleet monitoring and operational performance rather than replacing warehouse management or ERP systems. Its workflows connect trip monitoring with leadtime, driver checks, and operational review.

## Operating Context

The dashboard is used on office monitors by dispatchers and operations teams. Tenko checks may also be completed on tablets or phones. The interface is Indonesian-language and uses WIB for operational times.

## Capabilities and Constraints

- The product includes live fleet monitoring, trip history and summaries, leadtime, eco-driving, emissions, tenko, and tenant/user settings.
- Early eco-driving and emissions values may be estimates; label them honestly.
- Warehouse management, ERP, route optimization, payroll, and full vehicle maintenance are outside scope.
- Use dummy data for this redesign; do not introduce or imply real customer data or unverified product claims.
- Preserve existing navigation and dashboard interactions.

## Brand Commitments

- The existing interface uses the product name Fleetora; the PRD still marks the final product name as undecided.
- For this dashboard redesign, use the user-provided Arctic Harbor palette: #08131F, #16314A, #2E4F6B, #5F7F98, #A9BDC9, and #E8EFF3. Use a restrained frosted-glass treatment and light geometric display typography with a legible workhorse face for data.

## Evidence on Hand

- Product requirements and operational constraints: `PRD.md`.
- Existing screen structure and demo records: `apps/web/src/components/screens.tsx` and `apps/web/src/main.tsx`.
- Demo-only data is available in the existing interface. No verified customer data or performance claims were provided.

## Product Principles

1. Make fleet and trip status easy to scan during live operations.
2. Keep operational records and performance measures consistent across modules.
3. Distinguish estimates and demo content from verified data.
4. Preserve established workflows and avoid claiming unsupported capabilities.

## Accessibility & Inclusion

Maintain readable contrast, provide text or icon support for status colors, show visible keyboard focus, and keep touch targets comfortable on mobile and tablet.
