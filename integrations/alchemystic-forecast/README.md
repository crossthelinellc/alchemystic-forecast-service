# Alchemystic universal forecast engine

This integration calculates Mystic Rebels' universal forecast using the rules in
`docs/alchemystic-universal-forecast-spec.md`.

`engine.mjs` is deliberately independent of any ephemeris package. An ephemeris adapter supplies
timestamped tropical longitudes and apparent longitudinal speeds; the engine owns Alchemystic
direction, OOI, Forced Aspect, Fringe, and Aspect Arc classification.

`forecast-scanner.mjs` samples the complete Universal ecosystem, preserves the seven-day focus
inside the rolling calendar used for 30-day history and the next 30 days, and refines activation,
exactitude, and release timestamps to one minute by default.

`interpretation-engine.mjs` builds the mandatory pre-writing context for each transit. It assesses
both planets separately, their active Channels, sign Through Points, modern rulers and Delegates,
then separates connected **With** layers from concurrent **While** layers. It also groups scanner
events into Aspect Arc records so Activating, Point of Exactitude, the directional handoff, and
Releasing can always be retrieved together.

`interpretation-vocabulary.mjs` is the versioned semantic authority used by that plan. It keeps body
meanings, sign Through Points, ordered from/to aspect roles, contact types, and Aspect Arc phases in
separate machine-readable records. Forecast prose must be derived from this dossier; generic
astrology synonyms are not an accepted fallback.

Mercury and Venus use mandatory dual-rulership fields. Mercury's condition culminates everything
occupying Gemini through Inferior Mercury and everything occupying Virgo through Superior Mercury.
Venus's condition culminates everything occupying Taurus through Inferior Venus and everything
occupying Libra through Superior Venus. Each carried condition retains the occupant's motion,
Through Point, and active Channels; neither ruled-sign field may be omitted before aspect synthesis.

Approved editorial records must carry an `alchemystic-interpretation.v3` method record containing
planet one's assessed condition, planet two's separately assessed condition, and an aspect synthesis
whose body and aspect keys match the calculated arc, plus the exact vocabulary version used to
certify those meanings. The record is locked to the exact occurrence by
the arc's Point of Exactitude, so prose assessed for one occurrence cannot be reused when the same
bodies form the same aspect again under different conditions. Missing or mismatched assessment
records are rejected before prose reaches the feed, preventing an isolated or stale aspect meaning
from being presented as an Alchemystic interpretation.

`foundational-translation.mjs` gives every complete non-lunar Aspect Arc a doctrine-validated
baseline translation from that same three-phase dossier. It assesses Planet One and Planet Two
separately, includes every active Channel, preserves Mercury and Venus dual-rulership fields,
separates With from While layers, applies the ordered aspect, and explains the directional handoff.
These translations are generated during the cached feed build and never call an API from the
storefront. Occurrence-specific approved editorial overrides the foundational layer whenever it is
available; the feed exposes the selected source as `interpretationTier`.

`forecast-feed.mjs` converts complete Aspect Arcs into the versioned JSON contract consumed by the
Shopify sections. The homepage `week` collection includes approved editorial interpretations; the
rolling `calendar` collection retains calculated arcs whether or not editorial copy is available.
Unapproved records are clearly marked as calculated timing only instead of receiving invented
forecast language.

The feed's `dailyForecasts` translation describes the shared pressure or influence creating
situations and conditions for everyone, while allowing each person to meet that field differently.
It may speak directly to recognizable choices, reactions, conversations, and practical or emotional
pressure, but it must not imply natal knowledge or an unsupported life area. Openings vary according
to the calculated bodies, ordered aspect, and phase; no stock phrase such as “what you may notice”
is used as a universal template.

The forecast keeps Moon aspects to every other body in **Moon Transits** and reserves
**Lunar Events** for the complete seven-aspect Sun–Moon cycle: Conjunction/New Moon,
Semi-sextile, Sextile, Square, Trine, Quincunx, and Opposition/Full Moon. Each is a complete
Aspect Arc with Activating, Applying, Point of Exactitude, Separating, contact transitions, and
Releasing—not an isolated exact date. Eclipse orientation comes from the Mean Node nearest the
Moon; within 3° is True, beyond 3° through 10° is Forced, and beyond 10° through 13° is Fringe.
Both Nodes remain in context, while Swiss Ephemeris visual eclipse types stay separate from the
Alchemystic classification. Node and eclipse definitions come only from *I Fixed Astrology*.

`interpretation-dossier.mjs` calculates a private, prose-free editorial dossier for every complete
non-lunar Aspect Arc with an Activating, Exactitude, or Releasing moment inside the current
seven-day focus. Lunar contacts remain reserved for the separate lunar calendar, while active
background arcs are already carried inside the relevant With/While layers. Each dossier records
both planets at Activating, Point of Exactitude, and immediately before Releasing; preserves
contact changes and
the directional handoff; carries Inferior/Superior Mercury and Venus fields; and separates With
from While layers. `generate-editorial-dossiers.mjs` writes that review queue only when given an
explicit `ALCHEMYSTIC_DOSSIER_OUTPUT_PATH`. The queue is not added to the storefront feed or the
GitHub Pages artifact.

`forecast-service.mjs` serves that contract at `/api/alchemystic-forecast`, caches calculations for
six hours, coalesces simultaneous requests, supports ETags, and restricts browser access to Mystic
Rebels storefront origins. It requires `SWETEST_BIN`, `SWISSEPH_PATH`, and
`ALCHEMYSTIC_EDITORIAL_JSON` or `ALCHEMYSTIC_EDITORIAL_PATH`; the editorial JSON is keyed by each
directional Aspect Arc key. Under the current AGPL model, `ALCHEMYSTIC_SOURCE_URL` is also required
and the service refuses to start unless it is a public HTTPS corresponding-source location.

The included `Dockerfile` builds `swetest` from the pinned official 2.10.03 source, downloads the
three required ephemeris files from a pinned official repository revision, and verifies their
SHA-256 checksums. Build it from the repository root so the forecast integration is the only theme
source copied into the runtime image; its Dockerfile-specific ignore rules also keep the rest of
the private theme out of the build context.

`cloudbuild.yaml` builds and publishes that same Dockerfile when `_IMAGE` is set to the full
Artifact Registry image name. The deployed container must receive
`ALCHEMYSTIC_EDITORIAL_PATH=/app/integrations/alchemystic-forecast/editorial.json`,
`ALCHEMYSTIC_SOURCE_URL=https://github.com/crossthelinellc/alchemystic-forecast-service`, and a
secret `NATAL_CALCULATION_TOKEN`. Cloud Run supplies `PORT` automatically.

`generate-static-feed.mjs` runs the same production service contract once and writes a Pages-ready
artifact at `dist/api/alchemystic-forecast.json`. Its Professional build requires the
repository release variable `SWISS_EPHEMERIS_LICENSE_ACKNOWLEDGED=professional` and the
reviewed Swiss source and data revisions. `dist/provenance.json` binds the generated feed
to the source commit and exact native build. The Pages release verifies those files after
deployment. The public source offer continues to cover the historical AGPL service.

The public source repository schedules generation once daily,
just after the Mystic Rebels calendar date changes, using a standard GitHub-hosted runner. Pushes
that change the engine, workflow, or editorial records still regenerate it immediately. Store-approved interpretations belong in
`editorial.json`; until an Aspect Arc has approved copy there, it remains available as factual
calendar timing but is not promoted into the interpreted homepage week.

Run the current contract tests with:

```sh
node --test integrations/alchemystic-forecast/*.test.mjs
```

## Ephemeris licensing boundary

Mystic Rebels selected the AGPL edition for the initial service and intends to activate the Swiss
Ephemeris Professional License when commercial scale warrants it. See `LICENSE-NOTICE.md`.

The service remains separate from the Shopify theme and exposes calculated forecast JSON over
HTTP. `swetest-provider.mjs` calls the official `swetest` executable and refuses output containing
warnings or errors, preventing missing ephemeris files from silently falling back to approximate
or zero-valued positions.

Local integration verification requires the official Swiss Ephemeris 2.10.3 `swetest` binary and
the current `sepl_18.se1`, `semo_18.se1`, and `seas_18.se1` data files:

```sh
SWETEST_BIN=/path/to/swetest \
SWISSEPH_PATH=/path/to/ephe \
node --test integrations/alchemystic-forecast/*.test.mjs
```
