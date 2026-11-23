# Product decisions

Updated through 23 November 2026. This document describes product requirements rather than claiming the whole platform is implemented. See [current state](../project/CURRENT-STATE.md) and [the six-phase template workflow](../workflow/README.md).

## Experience

The service sells owner-designed 3DWII invitations for festivals and other occasions. Customers browse and personalise prepared experiences. The owner performs managed production. The initial browser app uses mobile interfaces throughout, with later mobile packaging planned.

The guest follows an owner-directed camera journey and taps at planned moments. Christmas also supports optional free exploration through a guided/manual navigation switch. Hands lead actions such as reaching, picking up, holding, carrying, placing, opening and revealing. Each prop requires suitable grip/contact anchors. Character media are chosen according to viewing requirements. A paid character service is an option requiring a separate decision.

Crisp Pixel is the established direction for the Christmas scene. The eight-reference environment succeeded for its intended experiment, using existing furniture and decorations. Its smooth stationery frame/medallions follow separate supplied references. This is not blanket production approval or selection of one treatment for every future design.

## Customer journey

1. Browse occasions and owner-created designs without login.
2. Play complete public sample previews.
3. Select a design and enter information for one event.
4. Choose its supported palette and music.
5. Complete the survey and optional floor-plan reference.
6. Review scope, price, deposit, balance, delivery estimate and included changes.
7. Sign in or create an account to save/submit the order.
8. Follow payment instructions and submit a payment reference or proof.
9. Await owner verification, then track production.
10. Open a private ready-for-inspection version in My invitations.
11. Comment, submit consolidated changes and approve the appropriate version.
12. Pay the balance and await verification and owner release.
13. Share released links and view invitation-specific RSVPs.

Authentication placement may preserve a draft before submission. The account flow must not discard preferences when sign-in interrupts ordering.

## Catalogue and allowed personalisation

| Item | Rule |
|---|---|
| Designs | Created and approved by the owner |
| Public preview | Complete sample experience with fictional/sample details |
| Colours | Select an approved palette from the design's gallery |
| Music | Select a track from the owner's collection or upload a file through the survey |
| Objects and scene details | Controlled by the owner |
| Visual references | Selected from the owner's gallery |
| Hands | Reusable stylised articulated hands/forearms with neutral defaults; skin and sleeve settings exist in component work. Customer-facing option limits and jewellery remain to be defined |
| First complete design | Christmas is the current developed review template; release and catalogue approval remain pending |
| Catalogue taxonomy | Occasions and design tags to be finalised |

## Floor plans

Each displayed design includes an owner-approved top-down 2D plan of its 3D setting. The optional survey feature lets customers select an available simple plan or draw a top-down reference using lines, shapes and labels.

A submitted custom layout is reviewed using the selected catalogue design's colours and visual language. Custom-drawn layouts belong to a Signature enquiry and need feasibility and quote confirmation before production. The exact standard drawing tools and the available prebuilt plans remain to be selected.

The owner personally specifies the camera route around the approved space and the customer's desired sights. A 2D plan also needs sufficient scale, height and reference information for production. Avoid interpreting it as a complete automatic 3D specification.

## Languages

Requested languages are English, French, Hindi, Sanskrit, Mauritian Creole and Russian. Coverage of app interface versus invitation content remains open. Confirm script fonts, line breaking and translated copy before shipping a language.

## Accounts

Customers have drafts, orders, payment submissions, private previews, comments, approval history, released links and RSVP dashboards. Customer profile information includes appropriate contact details and preferred notification method.

The sole owner-admin manages catalogue publication, orders, quotes, payments, production progress, preview versions, comments, release and hosting. Owner setup, login and recovery require a secure design. Email/password, verified email, password reset and owner two-factor authentication are the starting account proposal. Provider and final sign-in method remain to be confirmed.

Guest accounts were proposed as unnecessary. Final guest identity and response editing are part of RSVP discovery.

## Mobile screen proposal

Customer navigation can start with Home, Designs, My invitations and Account. One order detail screen connects its progress, payment actions, preview/comments and released links. Forms use manageable steps with saved progress and clear errors.

Owner navigation can start with Overview, Orders and Designs. Payment review, production, preview and release actions live within order details.

These navigation labels are implementation proposals that the owner can review in a prototype.

## Notifications and hosting

Account updates and email are the accepted baseline. The owner may contact customers manually by message or phone. Automatic WhatsApp notifications have not been authorised or selected. Separately, the Christmas guest response card can open a prefilled WhatsApp message for the guest to send manually; that is not automatic messaging or stored RSVP.

Three-, six- and twelve-month hosting options are requested. Their package mapping and renewal rules are open.

Hosts should be able to retain a recording of the invitation after hosting. Recording generation, delivery, format, audio and retention are open requirements for a later stage.

## Occasion shortlist

An initial 14-item planning catalogue combined nine occasions on Mauritius's 2026 holiday calendar with five additional Hindu birth/appearance celebrations.

- Thaipoosam Cavadee
- Maha Shivaratree
- Chinese Spring Festival
- Ugaadi
- Eid-ul-Fitr
- Assumption of the Blessed Virgin Mary
- Ganesh Chaturthi
- Divali
- Christmas
- Krishna Janmashtami
- Rama Navami
- Hanuman Jayanti
- Narasimha Jayanti
- Parashurama Jayanti

This is a development shortlist, not a complete count of festivals or a promise that all designs will launch. Ganesh Chaturthi is counted once. Confirm relevant dates, terminology and practices with the event host. Birthdays, weddings, engagements and anniversaries are also possible design categories.

## Invitation and wish configuration

The same template foundation may deliver an invitation or a simple wish. Client content and supported configuration are separate from scene geometry and choreography.

Clients will choose WhatsApp response or a built-in form with storage in the survey. WhatsApp is implemented in the Christmas experiment; storage and the survey implementation are deferred. Response-card heading, introduction, enabled fields and choices should follow an invitation or wish preset rather than forcing attendance questions onto every message.

The business branding direction is discreet, with emblem above wordmark. Use final supplied assets and selected ornament references, preserving the template's own identity. The latest configuration, branding and audio-fade requirements are described in [Phase 5](../workflow/05-PRESENTATION-AND-FUNCTIONS.md); they are not all implemented yet.
