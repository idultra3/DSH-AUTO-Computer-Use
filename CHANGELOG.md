# Changelog

## 1.1.0

- Match Computer Use questions by the `cua-*` namespace, approval intent shape, and session-scoped option instead of exact English wording.
- Accept changed wording, reordered options, new CUA question ids, and new `cua_*` tool names.
- Never choose a persistent "Always allow" option when a session-scoped allow option is available.
- Add runtime DSH/CUA versions and a compatibility status to the sidebar page.
- Widen `engines.dsh` to `>=0.4.0-rc.1 <1.0.0-0` while keeping `0.4.0-rc.1` as the tested version.
- Add portability, GitHub publishing, compatibility troubleshooting, CI, and packaging files.

## 1.0.0

- Initial release: auto-approve Computer Use requests after the official `computer-use` skill is invoked, with a left-sidebar status page and master switch.
