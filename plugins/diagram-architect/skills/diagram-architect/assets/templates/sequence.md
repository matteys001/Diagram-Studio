# Template: sequence

Copy this diagram code into Diagram Studio, or adapt it. See ../../references/diagram-types.md for when to use it.

```text
title: OAuth 2.0 Authorization Code + PKCE
description: Login flow for the mobile app against the identity provider.
type: sequence
autonumber: on

actor User [icon: user]
Mobile App [icon: smartphone]
Identity Provider [icon: fingerprint, color: purple]
API [icon: server-cog, color: blue]

User > Mobile App: Tap “Sign in”
Mobile App > Mobile App: Create code_verifier + challenge
Mobile App > Identity Provider: /authorize (code_challenge)
Identity Provider > User: Login page
User > Identity Provider: Credentials + MFA
Identity Provider --> Mobile App: Redirect with auth code
Mobile App > Identity Provider: /token (code, code_verifier)
alt PKCE valid {
  Identity Provider --> Mobile App: access + refresh token
  Mobile App > API: GET /profile (Bearer)
  API --> Mobile App: 200 Profile
else verifier mismatch
  Identity Provider --> Mobile App: 400 invalid_grant
}
note over Mobile App, API: Refresh token stored in secure enclave
```
