# BlipIt voices

Recorded announcers for BlipIt games. This package is the code: the names of made-up players, finding and playing takes, saving them for offline games, and the format of a voice pack. It holds no audio.

The announcers are Walt Brannigan, who calls the play, and Jim Calder, who adds color.

## Voices made by AI

Walt and Jim are fictional, and AI made their voices. Say so wherever a game lists its credits, for example:

> The announcers' voices are made by AI. Performed with the VibeVoice model, copyright © Microsoft Corporation, in voices invented with Qwen3-TTS by the Qwen team (Walt) and Maya1 by Maya Research, with the SNAC decoder by Hubert Siuzdak (Jim). No real person's voice is copied.

| Tool                                                                                 | Used for                                 | License    |
| ------------------------------------------------------------------------------------ | ---------------------------------------- | ---------- |
| [VibeVoice-1.5B](https://huggingface.co/microsoft/VibeVoice-1.5B)                    | Performs our lines in the two voices     | MIT        |
| [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) | Invented Walt's voice from a description | Apache-2.0 |
| [Maya1](https://huggingface.co/maya-research/maya1)                                  | Invented Jim's voice from a description  | Apache-2.0 |
| [SNAC](https://huggingface.co/hubertsiuzdak/snac_24khz)                              | Turns Maya1's output into sound          | MIT        |

None of these licenses treats npm differently from Git, and no model is shipped. Microsoft's model card describes VibeVoice as meant for research, doesn't recommend it for commercial use without further testing, and rules out copying a real person's voice and passing audio off as genuine. Don't use these voices for either.

The code and the existing Walt and Jim recordings in Baseball Legends are GPL-3.0-only. Use `--legends-gpl` only for these recordings. Each of the three packs includes the license. Without that flag the script leaves the terms unset (`UNLICENSED`). Generated audio packs default to `private: true`. Only the separate baseball release command below prepares public audio archives.

## Why packs come from npm

A web page can't read the files of a GitHub release: GitHub sends no `Access-Control-Allow-Origin` header, so the browser blocks them. A game therefore copies its voices to its own site while it is built. npm packages do that with checksums and a lockfile. Players get the files from the game's own address, which also works offline.

A game's recordings are split by what changes together:

| Pack                                    | Contents                                        |
| --------------------------------------- | ----------------------------------------------- |
| `@gumlark/blipit-voices-baseball`       | Calls, conversations and scores                 |
| `@gumlark/blipit-voices-baseball-names` | Calls with a player's last name                 |
| `@gumlark/blipit-voices-baseball-extra` | More takes of lines that are in the other packs |

Other games can have their own packs. A call such as "Home run, Adams!" is one performance, so most name recordings belong to one game. The list of names and how to say them is shared.

A new batch of recordings is a new version of the packs it touches. npm keeps every version for good, so collect recordings into batches.

## Put voices into a game

Copy the installed packs while the game is built:

```js
import { copyVoices } from "@gumlark/blipit-voices/build";

await copyVoices({
  packs: [
    "node_modules/@gumlark/blipit-voices-baseball",
    "node_modules/@gumlark/blipit-voices-baseball-names",
    "node_modules/@gumlark/blipit-voices-baseball-extra",
  ],
  to: "public/broadcast/booth",
});
```

It checks that every listed file is there, builds a complete `manifest.json` and a small `starter.json` and deletes nothing. It stops if a file would change under the same name, because players keep a file for good. It also stops if the folder has lines that no pack has, for a forgotten pack would silence them. Pass `allowFewer: true` to drop lines on purpose.

Play them:

```js
import { createRecordedVoice, createSavedVoices, createVoiceLibrary } from "@gumlark/blipit-voices";

const saved = createSavedVoices({ cacheName: "ballgame-broadcast-booth" });
const library = createVoiceLibrary("/broadcast/booth/", { saved: saved.has });
const voice = createRecordedVoice(library, saved, () => mixerInput);

await library.ready();
const clips = library.find("play_by_play", "Home run, Adams!");
if (clips) await voice.speak({ clips, within: 900 }, signal);
```

- `find` gives null for words that nobody recorded. Pick another line then. A live voice in between would sound like another person.
- A line with several takes changes take each time it is heard, also from one game to the next.
- After twelve lines the rest is saved on the device while nobody talks: common calls first, names last. It stops for a full device, a lost connection or a browser that saves data.
- The service worker has to answer from the same cache. **Keep the cache's name and the files' addresses** when a game moves to this package, or its players download all voices again.
- A player with an open page may still have the last release's list, and ask for a take that is gone. A missing extra take falls back to the first one. A missing first take leaves out its line, which isn't offered again. The page has the new list the next time it loads.
- Both lists load together. If the full list fails or takes more than three seconds, common calls can start from the starter. Names and extra takes join when the full list arrives. Older installations with only the full list still work.
- Saving keeps the common calls and their list first. Only a complete list permits pruning. A 408, 429 or 5xx leaves the pass incomplete so another line can retry the missing audio without repeating successful downloads. A 404 does not block completion.
- Give each folder of voices its own cache. Recordings that a new list no longer has are removed from it.

## Names

`@gumlark/blipit-voices/names` has `FIRST_NAMES`, `LAST_NAMES`, `MORE_LAST_NAMES` and `HOCKEY_LAST_NAMES`. Games deal them from a seed, so a shipped list never changes. New names go into a new list. `SAY_AS` holds spellings that made Walt or Jim say a name right.

## The format

A folder of recordings has mono MP3 files and two lists. A file's name is 12 characters from 0 to 9 and a to f, and a new take always gets a new one.

```json
{
  "format": 1,
  "styles": ["television", "radio"],
  "clips": {
    "play_by_play": { "home run adams": "0a1b2c3d4e5f" },
    "color": { "what a swing": "5f4e3d2c1b0a" }
  },
  "alternates": { "color": { "what a swing": ["a1b2c3d4e5f6"] } },
  "names": ["0a1b2c3d4e5f"]
}
```

- `clips` has the first take of each line. The key is the line as `keyOf` writes it: small letters, digits and apostrophes, with single spaces.
- `alternates` has more takes of exactly the same words.
- `names` lists files that one game needs only a few of. They are saved last.
- `format` may be missing, as in Baseball Legends' list. A game ignores a list with a later format.

In a pack the list is `voices.json` and the files are in `audio/`. In a game's folder the full list is `manifest.json` and the common calls are in `starter.json`, next to the files.

## Make packs

[Create and review baseball recordings](https://github.com/gumlark/blipit-core/tree/main/packages/voices/recorded/baseball) for the full workflow, from reconstructing the installed packs to publishing a reviewed update. The tools and reference audio stay out of the player package.

```sh
npm run build
node scripts/voice-packs.mjs baseball 1.0.0 <folder of recordings> <empty folder> --legends-gpl
```

This splits the recordings and prints the compressed sizes. Keep each archive under 50 MB. For a reviewed Baseball Legends release, append `--release-baseball` after `--legends-gpl`. This prepares three public package manifests. Neither command publishes anything. Verify the installed tarballs against the source recordings before staging them. The audio versions advance independently of Core.
