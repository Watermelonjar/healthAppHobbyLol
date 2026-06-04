# PulsePair

A dependency-free MVP for journaling daily supplement intake alongside Fitbit
health signals. The UI ships with demo data and persists journal changes in
`localStorage`.

## Run locally

```sh
python3 -m http.server 4173
```

Then open `http://localhost:4173`.

## Fitbit integration boundary

The current MVP intentionally uses demo stats in `app.js`. To connect a real
Fitbit account, add a small backend service that:

1. Implements Fitbit OAuth 2.0 authorization code flow with PKCE.
2. Stores access and refresh tokens server-side.
3. Pulls daily sleep, activities, resting heart rate, and optionally HRV data.
4. Normalizes the response into the `stats` shape used in `demoState`.
5. Exposes only that normalized daily summary to this frontend.

Do not place a Fitbit client secret or refresh token in browser code.

## Interpretation note

The Insights view compares tracked days when a supplement was logged against
other tracked days. It surfaces possible patterns; it does not establish that
a supplement caused a health change.

## Caffeine model

The Caffeine tab estimates caffeine load using a simple model:

- caffeine absorbs linearly over 30 minutes after consumption
- after absorption, remaining caffeine decays with a 6-hour half-life
- prior-day caffeine can carry into the selected day

This is an estimate for personal pattern tracking, not a clinical measurement.
