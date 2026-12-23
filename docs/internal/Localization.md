# Localization Guide

This document describes how user-facing text works in the Spaceship Idle client, and how to add or change it.

## Quick Reference

| Item | Location |
|------|----------|
| Source files to localize | `packages/client/src/**/*.ts` and `packages/client/src/**/*.tsx` |
| Language files and ownership | See [Language Registry](#language-registry) |
| Languages available in the game | `packages/client/src/game/Languages.ts` |
| Translation runtime | `packages/client/src/utils/i18n.ts` |
| Language switching | `packages/client/src/utils/Global.tsx` (`setLanguage`) |
| HTML rendering helper | `packages/client/src/ui/components/RenderHTMLComp.tsx` |
| Format helpers | `@project/shared/src/utils/Helper` (`formatNumber`, `formatDelta`, `formatPercent`) |
| Validation & sync script | `scripts/Translate.js` (run via `pnpm run translate` at repo root) |

## Language Registry

This registry is the single source of truth for language files and their ownership. All files are in `packages/client/src/languages`.

| Language | File | Ownership | Available in the game |
|----------|------|-----------|-----------------------|
| English | `en.ts` | **Base** | Yes |
| Simplified Chinese | `zh-CN.ts` | **External** | Yes |
| Russian | `ru.ts` | **External** | Yes |
| German | `de.ts` | **Placeholder** | No |
| Spanish | `es.ts` | **Placeholder** | No |
| French | `fr.ts` | **Placeholder** | No |
| Japanese | `ja.ts` | **Placeholder** | No |
| Korean | `ko.ts` | **Placeholder** | No |
| Brazilian Portuguese | `pt-BR.ts` | **Placeholder** | No |

- **Base** is the source of truth for keys, English content, and validation.
- **External** text is reserved for external translators or contributors: keys may be synchronized mechanically, but the text must not be translated, corrected, or otherwise revised unless explicitly asked to.
- **Placeholder** files mostly contain English text. Do not translate them unless explicitly asked to.

## Workflow

For each hardcoded user-facing string:

1. **Decide** whether the string should be localized (see [Scope](#scope) below). If unsure, flag it and skip.
2. **Search** `en.ts` for an existing key with the same content. Reuse it if found.
3. **Add** a new entry to `en.ts`. **Always append new keys at the end of the file** - this keeps review diffs focused on the actual additions.
4. **Replace** the hardcoded string in source with `$t(L.KeyName, ...args)`.
5. **Add imports** if the file does not already import `$t` and `L` from `utils/i18n`.
6. **Run `pnpm run translate --write`**. This adds the new keys to the other language files, using the English text as a placeholder.
7. **Run all checks** (see [Verification](#verification)).

### Example

**Before**:

```tsx
<div>{`${amount} Modules Selected`}</div>
```

**After**:

1. Add to `en.ts`: `Selected$1Modules: "$1 Modules Selected",`
2. Replace in source:

```tsx
import { $t, L } from "../utils/i18n";

<div>{$t(L.Selected$1Modules, formatNumber(amount))}</div>
```

## Scope

### Localize

- User-facing text shown in the UI: labels, titles, tooltips, descriptions, button text, notifications, etc.
- Strings in `.ts` and `.tsx` files under `packages/client/src/`.

### Do NOT Localize

- Icon names inside `<div className="mi">icon_name</div>` - these are lookup identifiers, not display text.
- Element symbols (e.g. `H`, `Fe`).
- Debug output: `console.log`, `console.warn`, `console.error`.
- Developer errors: `throw new Error(...)`.
- Code identifiers: enum keys, property names, file paths, CSS class names, React component names.
- Keys starting with `$$` in `en.ts` (e.g. `$$Language`) - these are language metadata, not translatable UI strings.
- Strings in `packages/shared/` or `packages/electron/` (the client localization system does not cover them).

When not sure whether a string is user-facing, **do not touch it** and **flag it** for human review.

## Core API

### `$t` and `L`

- `L` is a clone of the `EN` object from `en.ts`. At runtime, `setLanguage()` resets it to English and then applies the active language, so a text missing from a language is shown in English.
- `$t(L.SomeKey)` returns the text in the active language.
- `$t(L.SomeKey, arg1, arg2, ...)` substitutes `$1`, `$2`, ... tokens with the arguments (by token number, not by position in the string).
- `$t` always receives a direct `L.KeyName`, never a string, a variable or a conditional expression. Put conditionals outside `$t`: `condition ? $t(L.KeyA, ...) : $t(L.KeyB, ...)`, so that the validator can check both calls.
- Missing arguments render as `⚠️<token number>` (e.g. missing `$1` → `⚠️1`).
- `L` changes when the player switches language. Do not call `$t` at module level: definitions use functions instead, e.g. `name: () => $t(L.CriticalStrike)`.

### Placeholders

Use `$1`, `$2`, `$3`, ... for every runtime substitution. Tokens must start from `$1` and be consecutive with no gaps. A token can be used more than once to repeat a value.

```ts
// en.ts
AlertDiscoveredElements$1$2: "Discovered $1 element(s) ($2 total this run)",

// usage
$t(L.AlertDiscoveredElements$1$2, formatNumber(discovered), formatNumber(total))
```

A token followed directly by a digit is read as a longer token: `$1` followed by `0` is `$10`. Reword the text if this happens.

### `html()` for Inline HTML

When localized text contains HTML tags (e.g. `<b>`, `<em>`, `<small>`, `<br>`), render it with `html()`:

```tsx
import { html } from "./components/RenderHTMLComp";

html($t(L.PirateDescHTML$1, planet.name), { className: "render-html" })
```

The second argument is optional and accepts `className`, `style` and `element` (`"div"` by default). Use `html()` only when the string contains HTML tags. Plain text does not need it.

If the text is passed to something else that renders the HTML later, mark it with `htmlText()` from `utils/i18n`, which returns the string unchanged. In `.ts` files neither is needed, because the caller renders the text.

## Parameters

- Extract numbers, signs, and units into parameters when it makes a key reusable.
- Do **not** put signs (`+`, `-`) or `%` in new strings when they belong to the value. Pass the formatted value instead, using `formatNumber`, `formatDelta` or `formatPercent`. Some existing strings do not follow this rule.
- When a variable holds an entity (building, tech, add-on, etc), pass its localized **display name**, not the raw key.

## Key Naming

- Keys use **UpperCamelCase**, and should match their English content when the resulting key is **≤ 64 characters**. If longer, choose a short but descriptive name.
- Tokens in the key name must match the tokens in the content, in the same order. Put them where the values appear, or at the end if the name is only a description:

| Content | Key |
|---------|-----|
| `Unlock when discover $1` | `UnlockWhenDiscover$1` |
| `+$1 XP Multiplier for $2 Variant Weapons` | `Plus$1XPMultiplierFor$2VariantWeapons` |
| `Batch Operation Result: $1/$2 Succeeded` | `BatchOperationResult$1$2` |

- When non-entity keys share identical content, reuse one key. **Never merge** the names of different kinds of entities, even if the text is identical: they can need different translations.
- When the English content changes, update the key to match, or verify that it is still descriptive.

## Translating to Other Languages

- Translate only the **text** in double quotes. **Do not rename keys.**
- **Keep every token** (`$1`, `$2`, ...) that appears in the English text, and do not renumber them. You **may change their order** when the grammar of your language requires it: `"$1 of $2"` can become `"$2: $1"`.
- **Preserve HTML tags** and keep their structure intact.
- **Do not translate** `$$` metadata values. `$$Language` is the name of the language, in that language.
- Before translating a new key, search the file for existing translations of the same gameplay terms. **Never translate the same English term differently in different keys.**

## Verification

Run these commands from the **repository root** after making changes:

```sh
pnpm run build      # TypeScript compile check and client build
pnpm run check      # Formatting, linting, import sorting
pnpm run translate  # Validate translations
```

### What `pnpm run translate` Does

By default it only validates, and **never changes files**. It fails if:

1. Tokens in `en.ts` do not start from `$1` or have gaps.
2. Tokens in a key do not match the tokens in its English text.
3. A translation does not use the same tokens as the English text (in any order).
4. A `$t()` call does not use a direct `L.KeyName`, uses a key that does not exist, or has the wrong number of arguments.
5. A text containing HTML is used in a `.tsx` file without `html()` or `htmlText()`.

It also lists how many keys are unused, missing, or not in English. These are not errors.

These flags change files. Nothing is changed if validation fails:

| Flag | Effect |
|------|--------|
| `--write` | Add keys missing from other languages, using the English text |
| `--prune` | Same as `--write`, and **delete** keys that are not used in the code or not in English. Review the list of keys first: this also deletes their translations |
| `--sort` | Same as `--write`, and sort the keys in `en.ts` alphabetically |
| `--reset` | Same as `--write`, and **replace all translations** with the English text, including external ones |

Do not use `--prune` or `--reset` unless explicitly asked to.
