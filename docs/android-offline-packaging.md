# Android packaging: offline reading, optional recitation downloads

Owner decision, 6 December 2026: reduce the initial download by separating reading content from recitation recordings. iOS remains deferred.

| Content | Requested delivery | Current implementation boundary |
| --- | --- | --- |
| Quran reading and its matching fonts | Included in the initial Android installation; readable on first launch without internet | Not yet completed. Current scripts/fonts still need their network source; exact-source bundling rights and data verification remain unresolved. |
| Existing hadith collections | Included in the initial installation | The internal hadith build includes 10 collections and 64 existing editions. The public APK/QR has not been updated to this draft. |
| Owned articles and topics | Included in the initial installation | Text is already copied into the native bundle. The Android base now includes the byte-identical v18 quotation font and its complete notice, independently of optional translation/tafsir archives. |
| Human recitation by the existing three reciters | Excluded from the installer; explicit user-selected downloads | Existing Downloads supports per-surah downloads, local playback, resume, integrity checks and deletion. Internet is required for the chosen download, then completed saved recordings can play offline. The current quota is 200 MiB. |
| Other study features and account sync | Preserve their current behavior | Translations, tafsir, prayer calendars and account services must not be described as offline merely because their pages are installed. |

Do not add any complete reciter library, recording preload or automatic first-launch audio download to the base APK. Users should be able to begin offline reading without selecting a reciter download. Retain the same reciter choices and the existing controls for downloaded recordings.

This design removes the multi-gigabyte recitation payload from the initial APK. It does not establish an exact smaller APK size: fonts, Quran data, hadith resources and installer compression still have to be packaged and measured. Device storage and network data used by optional recordings grow only as the user chooses downloads.

The earlier all-reciter bundled-audio size research is no longer a release blocker for the base installer. Reliable original text, matching fonts, permissions and a real network-disabled first-launch test remain necessary before claiming the Quran reading requirement is complete.

The current public APK and QR destination remain unchanged. This document records the revised scope; it is not a release announcement.

## Implemented base build

`npm run build:android` includes all existing hadith editions, owned articles, local language dictionaries and the exact v18 quotation font. It excludes recitation files and does not require a bulk QuranEnc archive. `npm run build:android:study` remains an explicit developer-only option requiring its own reviewed source lock. Neither command implies the Quran reader has become offline.

The internal CI build compiles a trial APK, verifies its real packaged files, checks all 13 preserved reading-file hashes, and records actual installer bytes. No public download/QR is updated by draft CI. The common 180-file interface/source checkpoint remains unchanged.

## Internal trial evidence

The base trial passed build, native unit checks and actual APK inspection in [run 47688378018](https://github.com/mirkhel1380/getfurqan.online/actions/runs/47688378018), using source `a01161d54b59399e5d3e565cf22fc7ef5729260e`. Its APK is **84,510,551 bytes** (84.5 MB / 80.6 MiB), with no recordings. This is the current hadith/article preparation size, **not the final size with all Quran scripts and fonts included**. [The saved report](android-base-build-verification.json) explicitly records Quran reading as not offline and physical-device testing as pending.
