---
title: A2UI catalog
order: 4
---

# A2UI catalog

::: fw react

<p class="neba-lede">The package ships an A2UI catalog and a renderer to go with it. The catalog tells an agent which Neba components it may describe; the adapter turns what the agent writes back into those components. An agent writes a surface as JSON and it comes out as your design system.</p>

```ts
// What the agent is handed.
import catalog from 'neba/a2ui/catalog.json' with { type: 'json' };

// What draws what it writes back.
import { createNebaCatalog } from 'neba/a2ui';
```

The catalog is also served from the URL it names itself by:

```
https://neba.cdget.com/a2ui/catalog.json
```

## What A2UI is

[A2UI](https://a2ui.org) is a protocol for an agent describing an interface as JSON that the **host** renders with the host's own design system. The agent never writes markup and never writes CSS: it writes a flat map of components with IDs, and the renderer turns each one into whatever that design system calls it.

A catalog is how the two sides agree on the vocabulary. It is a single JSON Schema file with a `catalogId`, a set of `components`, a set of `functions` the renderer will execute, and `instructions` written for the model rather than for a reader. There is no registry: the `catalogId` is an identifier that only looks like a URL, and the spec says it does not have to point at anything. This one does anyway, and it names the minor version it belongs to: the catalog in `neba` 1.19 is `https://neba.cdget.com/a2ui/1.19/catalog.json`, served at that address, while `/a2ui/catalog.json` is always the latest release. Hand an agent the copy that matches the adapter you have installed — `neba/a2ui/catalog.json`, or your minor's URL. A surface that names another minor's id is refused by the adapter rather than drawn against a schema it was not written for.

## Two halves, and you can take one

**`neba/a2ui/catalog.json` costs nothing.** It is a file you hand an agent, not a module you import, and whether you render what comes back with this library's adapter or with a renderer of your own is your decision. Take it alone and the mapping is yours.

**`neba/a2ui` is the adapter**, and it needs three packages this library does not install for you:

```bash
npm install @a2ui/react @a2ui/web_core zod
```

They are **optional peer dependencies**, which is safe here because `neba/a2ui` is not re-exported from `neba`: a bundler walking the package never reaches it, so a project that imports `Button` and has never heard of A2UI resolves nothing new. Only the import below pulls them in. The adapter itself is about 97 kB gzipped with those three external: its own code is about 32 kB, and the rest is the Base UI behind the eighteen components. It reads a copy of the catalog with the descriptions taken out, since the renderer never reads the prose a model is given, so the file an agent reads does not travel into the page.

`zod` can be 3.25 or any later 3.x, or 4. The adapter builds its schemas with the Zod 3 API at `zod/v3`, which both serve, and in a project on Zod 4 `@a2ui/web_core` installs a Zod 3 of its own, so the project's version does not have to change.

```tsx
import { MessageProcessor } from '@a2ui/web_core/v1_0';
import { A2uiSurface, type ReactComponentImplementation } from '@a2ui/react/v0_9';
import { createNebaCatalog } from 'neba/a2ui';

const processor = new MessageProcessor<ReactComponentImplementation>([createNebaCatalog()]);

processor.processMessages(whateverTheAgentSent);

// …then render each surface the agent created.
<A2uiSurface surface={surface} />;
```

The type argument is what makes the surfaces the processor creates ones `A2uiSurface` takes, since `MessageProcessor` does not work it out from the catalog. The messages it draws are v1.0's by default, each with `"version": "1.0"`. An agent that writes v0.9's, each with `"version": "v0.9"`, needs `createNebaCatalog({ protocolVersion: 'v0.9' })`. `@a2ui/web_core` refuses a surface whose messages name another version than its catalog, and one with no version at all. One catalog draws one version, and so does the processor holding it, because a surface finds its catalog by id alone; a host whose agents write both keeps a processor for each and hands every message to the one its `version` names.

That is the whole of it. The adapter registers the eighteen components and the fourteen functions, and the `catalogId` a surface names is the one in the file the agent was given — so the two halves cannot drift apart.

### What the adapter does, and does not

The renderer does the work: a prop the agent wrote as a literal, as a path into the data model or as a function call arrives at the component already resolved; a field's edits are written back to the data model when its value is bound to a path, and a field given a literal or nothing still takes the reader's input but keeps it to itself; an action arrives as a function with its context gathered; a `checks` rule is evaluated as the data changes. What this package adds is the rename — `Alert`'s `child` is its children, `Select`'s `options` are its `items` and a multiple one's `values` its `value` — and putting a failed check's message where the field draws its own error.

A component's `accessibility` is read where a root can go without a name. On a `Flex` and a `Card`, `label` makes the root a `group` by that name; on a `Button` it names the button only when it has no `text`, since a name that differs from the text on it is one a voice user cannot say. `description` describes a `Flex`, a `Card`, a `Button` and an `Image`. Every other component already names itself from a prop it draws — a field's `label`, a `Chip`'s text, an `Image`'s required `alt` — and ignores it.

An `Image`'s and an `Avatar`'s `src` is written by the agent, and an `<img>` fetches whatever it is given as soon as it is drawn. So the adapter loads a picture only from `http`, `https`, a relative address or an inline `data:image/`, and draws the component without its picture otherwise: an `Image` stays empty and an `Avatar` shows the name's initials. `createNebaCatalog({ imageSource })` replaces that rule with your own. It is handed the `src` and returns the address to load, which may be another one such as a proxy of yours, or `undefined` to refuse it; `nebaImageSource` is the default, for a rule that adds to it. Which hosts a picture may come from is the page's to say, so give the page a Content Security Policy `img-src` as well.

```ts
import { createNebaCatalog, nebaImageSource } from 'neba/a2ui';

const catalog = createNebaCatalog({
  imageSource: (src) => {
    const kept = nebaImageSource(src);

    return kept && new URL(kept, location.href).host === 'images.example.com' ? kept : undefined;
  }
});
```

The Zod schemas the renderer binds against are **derived from `catalog.json` at load time** rather than written a second time. That is the point: a hand-written mirror is a mirror that drifts, and the copy that drifts is the one the agent was never told about — a model writing exactly what the JSON allows, and a renderer rejecting it.

## The eighteen

The standard Basic Catalog is eighteen components and calls itself "intentionally sparse". This one is eighteen too, and the number is the decision rather than an accident: a model chooses badly from a list of a hundred and thirty-eight, and the components left out are the ones whose useful props are functions, React nodes or render props — things a JSON schema cannot describe at all.

| Group | Components |
| --- | --- |
| Layout and surface | `Flex` `Card` `Divider` `Alert` |
| Display | `Typography` `Image` `Chip` `Avatar` `Statistic` `DataList` |
| Inputs | `Button` `TextField` `NumberField` `Checkbox` `Switch` `RadioGroup` `Select` `Slider` |

`Table` is the most obvious absence and the clearest example of the rule: its columns are objects carrying render functions, so a catalog entry for it would be a schema the adapter had to invent rather than one the component already has.

The names are Neba's own rather than the Basic Catalog's, which is what makes the mapping on your side a lookup instead of a translation.

## What the model is told

`instructions` is the field the specification sets aside for design guidance, written for the model. This catalog's says the four things a screen gets wrong without them:

- **Nothing has a margin.** Two components sit beside each other only inside a `Flex`, and the gutter is that `Flex`'s `spacing`.
- **Colour is semantic.** Six families, each meaning something; `danger` is for what failed or what destroys, and none of them is a way of making a screen more varied. One `solid` control in a view.
- **One ladder.** `size` is the same five steps everywhere, so a row of controls lines up.
- **Fields carry their own words.** A `TextField` draws its own label and its own error; a `Typography` above it is a second label, and one below it is an error the field does not know about.

## Functions

Fourteen, with the specification's own names and call signatures: `required`, `length`, `regex`, `numeric`, `email`, `formatString`, `formatNumber`, `formatCurrency`, `formatDate`, `pluralize`, `openUrl`, `and`, `or` and `not`.

Declaring one is a claim that your renderer implements it. Five check a value, three are one `Intl` call each, `formatString` and `formatDate` build a string, three are boolean arithmetic, and `openUrl` is the only one that does anything to the page — which is why it is declared `rendererOnly` and needing a user activation. The adapter holds it to the second: it opens an address only while a press is being handled, so a call an agent wrote into a label does nothing when the label is drawn. A browser without `navigator.userActivation` (Firefox before 120) leaves that to its popup blocker.

`formatNumber`, `formatCurrency`, `formatDate` and `pluralize` write in the language the catalog was built with, `createNebaCatalog({ locale: 'ko' })`, which for `formatDate` means the names of months and weekdays in a TR35 pattern such as `MMM d, yyyy`. Pass the `locale` your `NebaProvider` has; left out, the components follow the provider and those four write American English (`en-US`), on a server and in every browser alike.

`formatString` is the one to know about: A2UI has no operators, so it is the only way to put a value into a sentence.

## Versions

The catalog is written against **A2UI v1.0**, which the file states in its own `protocolVersion`. The v0.9 catalog had a `theme` key and wrapped every component in a `ComponentCommon`; v1.0 has neither, and adds `instructions` and a `$defs` holding `anyComponent` and `anyFunction`.

**The adapter draws v1.0 by default.** A v1.0 message carries `"version": "1.0"`, binds a prop with `{ "@path": … }` and calls a function with `{ "@call": … }`:

```json
{
  "version": "1.0",
  "updateComponents": {
    "surfaceId": "profile",
    "components": [
      {
        "id": "root",
        "component": "TextField",
        "label": "Email",
        "value": { "@path": "/email" },
        "checks": [
          {
            "condition": { "@call": "email", "args": { "value": { "@path": "/email" } } },
            "message": "Enter an email address"
          }
        ]
      }
    ]
  }
}
```

Under v1.0 the adapter uses the schemas and the functions of `@a2ui/web_core`'s v1.0 as they are. A check returns a validation result, as the catalog declares, and one written without a `message` shows the message the function returns, in English, or "Validation failed" for `and`, `or` and `not`. A v1.0 component may also carry `accessibility.live`, `accessibility.hidden` and a `metadata` object; no component reads them, and the component is drawn all the same. `@a2ui/web_core` refuses a `metadata.extensions` key that is not a Unicode identifier, such as one with a `:` in it.

**`protocolVersion: 'v0.9'` draws v0.9's messages**, which carry `"version": "v0.9"` and bind and call with `path` and `call`, through v0.9's own schemas and functions. The catalog spells v1.0, so an agent that writes v0.9 has its format from somewhere other than this file. Three things the catalog allows and v0.9 refuses are let through: `accessibility` on a component, which v1.0 moved into the envelope; a check without a `message`, where the field shows "Validation failed"; and an `Action`'s `userMessage`, which the action a host receives carries, resolved, beside the event's `name` and `context`.

**The adapter imports `@a2ui/react/v0_9`.** `@a2ui/react` has no entry point per version past v0.9: its root is one renderer for both versions, and `v0_9` re-exports it. The `@a2ui/*` packages are on 0.15.x while the specification is at 1.0, and each of 0.13, 0.14 and 0.15 changed how v1.0 is read, so expect the tooling to keep moving before the format settles.

## Next

- The protocol: [a2ui.org](https://a2ui.org), and the [Basic Catalog](https://github.com/google/A2UI/blob/main/specification/v1_0/catalogs/basic/catalog.json) it is modelled on.
- What the props mean on the components themselves is under [Components](../components/).

:::

::: fw flutter

The A2UI catalog and the renderer that goes with it are part of the React package. The Flutter package has no renderer for it.

:::
