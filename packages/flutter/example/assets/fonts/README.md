# The gallery's fonts

The gallery ships its own fonts so that a Flutter preview on the documentation site fetches nothing from another host. Without them, every preview fetched Roboto from `fonts.gstatic.com`, and a Noto font from the same host for every script Roboto lacks: a request to a third party from every reader's browser.

## Inter, Latin subset

Inter v4.1 at weights 400 and 600, subset to Latin (`U+0000-00FF` and the common punctuation and symbol ranges), about 130 KB for the two. These files are the same subset the `plass-ui` gallery ships.

Inter is the face every demo is drawn in. It has a real 600, where the engine's own Roboto has one face and Flutter thickens it for every other weight, so a label at 600 came out smeared rather than semibold. Of the open families it is the nearest to the `system-ui` the React previews are drawn in.

## Roboto Mono, Latin subset

Roboto Mono at weights 400 and 600, instanced from the variable font in Google's `google/fonts` repository and subset to the same Latin ranges, about 55 KB for the two. Its family is one of the names in `NebaScale.monoFonts`, so a code block, a key cap and a tool's name are drawn in it with nothing else to set; before it, the site drew them in Inter.

## Noto Sans KR, JP, TC and Arabic, the demos' characters only

Each at weights 400 and 600, instanced from the variable fonts in `google/fonts` and cut down to the characters the demos draw in that script: the Hangul in the demos' own source, and the words the `spoiler` and `empty` namespaces say in Korean, Japanese, Traditional Chinese and Arabic, which the `locale` demos show. About 85 KB for the eight. `galleryFallbackFonts` in `lib/main.dart` puts them after Inter.

## Noto Sans Math, Symbols 2 and Symbols, the key caps' symbols only

A key cap writes a modifier as a symbol (`⌘`, `⌥`, `⇧`, `⌃`, `⌫`, `⌦`, `⎋`, `⇥`, `↩`, `⇪` and the arrows), and neither Inter nor Roboto Mono has them. No one Noto font has all of them either, so three carry them between them, at 400 and about 18 KB for the three: Math has the arrows, Symbols 2 the Mac's modifiers and erase keys, Symbols the control key and Escape. They come last in `galleryFallbackFonts`, which a run in the monospaced stack reaches after its own faces.

## Adding a character

A demo that draws another character in one of these scripts, or another symbol, needs it added here, or a web build fetches the whole font again. Cut them again with fontTools, from the same sources: `fontTools.varLib.instancer` at `wght` 400 and 600 (and `wdth` 100 for Arabic), then `fontTools.subset` with every layout feature kept, so Arabic keeps its joined forms. Symbols 2 and Math have one weight and are subset as they are.

## Licences

Every face here is licensed under the SIL Open Font License 1.1, and each licence travels with its files:

| Files                    | Copyright                                                                   | Licence                    |
| ------------------------ | --------------------------------------------------------------------------- | -------------------------- |
| `Inter-*.ttf`            | The Inter Project Authors (https://github.com/rsms/inter)                   | `OFL-Inter.txt`            |
| `RobotoMono-*.ttf`       | The Roboto Mono Project Authors (https://github.com/googlefonts/robotomono) | `OFL-RobotoMono.txt`       |
| `NotoSansKR-*.ttf`       | Adobe, with Reserved Font Name 'Source'                                     | `OFL-NotoSansKR.txt`       |
| `NotoSansJP-*.ttf`       | Adobe, with Reserved Font Name 'Source'                                     | `OFL-NotoSansJP.txt`       |
| `NotoSansTC-*.ttf`       | Adobe, with Reserved Font Name 'Source'                                     | `OFL-NotoSansTC.txt`       |
| `NotoSansArabic-*.ttf`   | The Noto Project Authors (https://github.com/notofonts/arabic)              | `OFL-NotoSansArabic.txt`   |
| `NotoSansMath-*.ttf`     | The Noto Project Authors (https://github.com/notofonts/math)                | `OFL-NotoSansMath.txt`     |
| `NotoSansSymbols2-*.ttf` | The Noto Project Authors (https://github.com/notofonts/symbols)             | `OFL-NotoSansSymbols2.txt` |
| `NotoSansSymbols-*.ttf`  | The Noto Project Authors (https://github.com/notofonts/symbols)             | `OFL-NotoSansSymbols.txt`  |

The subsets are modified versions under the licence. None of them is named with the reserved name.
