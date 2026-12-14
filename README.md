# veeva-clm-demo

A demonstration Veeva CLM presentation and an approved email template, built on invented content. It shows how a presentation is split into key messages, how navigation and clickstream tracking call the CLM library, how each key message is packaged as its own zip, and what an approved email template must contain. The product, text and numbers are invented; nothing here is a client or employer deliverable.

## What is in it

- `presentation/`: four key messages (`home`, `mechanism`, `evidence`, `safety`), each a 1024 by 768 page with a `thumb.png`, and a `shared/` folder.
- `presentation/shared/clm.js`: moves between key messages with `com.veeva.clm.gotoSlide(<key message>.zip, <presentation id>)` and writes a `Call_Clickstream_vod__c` record with `Track_Element_Description_vod__c` for each view and click. It does nothing, without throwing, when the library is absent.
- `presentation/shared/veeva-library.js`: a stand-in with the same call shapes that logs to the console, so the pages can be opened in a browser. Replace it with the official library when packaging for CRM. It is not Veeva's code.
- `email/approved-email.html`: a 600 px table layout with the `{{userName}}`, `{{customText}}` and `{{insertEmailFragment}}` tokens and an unsubscribe link that uses `{{unsubscribe_product_link}}`.
- `scripts/build.mjs`: checks every slide and the email, then writes one zip per key message (`index.html` at the zip root, with `shared/` and `thumb.png`) and a copy of the email to `dist/`.

## Run

Needs Node.js 20 or later and the `zip`, `unzip` and `zipinfo` commands. CI runs the tests on Node 22. There is no install step.

```sh
npm test          # checks, tracking calls and a real build into a temporary folder
npm run build     # writes dist/
npm run thumbs    # regenerates the thumbnails with headless Chrome (macOS path; set CHROME to override)
```

## What the tests check

- Each slide has a 1024 px viewport, no external resource, the library loaded before `clm.js`, alt text on images, and navigation only to key messages that exist.
- `go()` asks the library for `LUM_EN_DEMO_2026_<name>.zip`; `track()` writes the clickstream record; an unknown key message throws; a missing library is tolerated.
- The email has its three tokens and an unsubscribe link, no script and no external stylesheet; each rule has a test that breaks it.
- The build produces one zip per key message with the files each needs and no path that points outside the package.

## What this does not show

- No Vault, no CRM and no Salesforce org: the zips are not uploaded anywhere and the pages were not opened in a CLM viewer or on a tablet.
- The library is a stand-in, so the real library's behavior, such as callbacks and error cases, is not exercised.
- No review or approval workflow, no regulatory content and no real product claims.
- The email was not rendered in email clients, and the tokens are not resolved by anything here.

## Licence

MIT. See `LICENSE`.
