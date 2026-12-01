# What leaves the computer

Nothing leaves this computer for the app's author about how the app is used or what it works on.
This fork removed Diagnostics (anonymous usage events with a random install ID), the update check's `Infinitary-Active` mark and the dormant Contribution switch, along with the Settings → General → Sharing section, the first-launch notice and the payload viewer.
No build-time analytics host is configured.

`tests/author-hosts.test.ts` holds the line: it scans every source file under `src/` and the scripts and fails on a `getinfinitary.com` host that is not allowed below.

## The author hosts that remain

| Host | Why | What it receives |
| --- | --- | --- |
| `downloads.getinfinitary.com` | The update check of an installed copy reads the release feeds (`docs/alpha.md`, "Update channels") and downloads the build | The request itself: the feed's address and the platform the library names. No header, ID or mark is added; the Mac updater library's own per-install ID is neither sent nor kept |
| `push.getinfinitary.com` | The phone relay (`docs/phone-push.md`): a paired phone's push address, and cards sealed to that phone's key for its notifications while the app is closed | The phone's push address and sealed cards, which the relay cannot open. The computer reads its letters there once a day |
| `getinfinitary.com` pages | Links a person opens in the browser (privacy policy, downloads, alpha downloads, home page) | Nothing from the app: the browser makes the request |

A copy run from a source checkout updates with git and never reads the download host.

## The contract keeps its old requests

The contract stays at major 16 so a paired phone or another computer on an older version still connects.
The `inf:settings:sharing:*` requests stay in it and answer inertly: `INERT_SHARING_VIEW` and `INERT_SHARING_PREVIEW` (`src/shared/sharing.ts`) say everything is off and nothing is recorded or waiting.
A phone's `inf:settings:sharing:phone` hand-over is accepted and dropped, and the `inf:sharing` push is never sent.
A saved `sharing` settings row from an earlier build is never read and stays on disk.

## Other outbound calls

These are not the author's and are unchanged: model providers and their quota endpoints, Pi's model catalog, GitHub and GitLab reads and writes (including a `/feedback` report, which the person reads whole and publishes themselves, `docs/feedback.md`), usage reports to a collector the person set up, and the voice-model and Git for Windows downloads.
`docs/architecture.md`, "Outbound network", lists them.
