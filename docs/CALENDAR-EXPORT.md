# Calendar export — local review

Scope: calendar page only. No deployment, git switch, database or ingestion changes. Existing calendar extraction can infer dates and contains estimated system events; exports retain the title/source and explicitly ask readers to check official notices. This change does not certify event dates.

Each valid event exposes a Google Calendar template and an RFC 5545 all-day ICS download. Android user agent prioritizes Google; Apple devices label the ICS choice for Apple Calendar; other/unknown devices prioritize ICS. Both links remain usable without JavaScript. No permissions, automatic downloads, alarms or calendar writes occur on page load. The user confirms in their calendar application. Exports are one-time snapshots, not subscriptions.

Apple Calendar may show a preview rather than an import action depending on iOS/browser. The page explains the Mail attachment fallback; Google remains available. Native Apple/Android calendar import was not tested on physical devices. See https://support.apple.com/en-euro/guide/iphone/ipha0d932e96/27/ios/27 and https://support.google.com/calendar/answer/37118?hl=en.

Validation: npm run check and npm run test:article passed; npm run test:calendar covers invalid/leap/year-boundary dates, exclusive all-day end, UTF-8 byte folding, text escaping/injection, stable event UID, Google parameters, rendering and execution of device-selection script. Chromium local checks: 1440px light, 390px dark, 320px light, no horizontal overflow, 44px action targets, Be Vietnam Pro loaded, actual ICS download succeeded. Android/iPhone user agents choose expected buttons. These are renderer fixtures, not production calendar data or native-device certification.

Review artifacts are in workspace outputs/calendar-save-1440-light.png, calendar-save-390-dark.png, calendar-save-320-light.png and calendar-export-sample.ics.
