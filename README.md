# Investigating type exports

## Introduction

While migrating a project from one build tool to another, I observed a problem with the generated `.d.ts` file.

I've created this repo to investigate and document how different build tools handle this apparent inconsistency.

## The problem

The original build tool generated something like this:

```ts
export type A = 'alpha';
export {};
```

The new tool generated something like this:

```ts
type A = 'alpha';
export { type A };
```

These might appear equivalent. Both create the same type and then export it.

But they aren't equivalent if the module is used for type augmentation. For the first case, TypeScript will make `A` implicitly available within the augmentation, whereas with the second case the type `A` needs to be imported.

- [TS Playground example](https://www.typescriptlang.org/play/?ts=5.9.3#code/CYUwxgNghgTiAEBbA9sArhBByAZgSxgGcAXLeAbwCh54QAPAB2RmPmIE8GEBBeAXnhYoEBgAsoWSgF9KlUJFgIU6TIPxFSFam04IA6swDWhfvG7TZ86HCSoM2QuGQA7YGSo0OXM6aEjxkjT0TCwUOt68MjJy4NZKdqpYjmAublqeuvAAIsgghAByyMQGMIam5tFAA)

*I would have preferred a more realistic example involving multiple files rather than using `declare module`, but I don't think the Playground supports that. Hopefully you get the idea.*

The implicit importing for the first case is by design, see <https://github.com/microsoft/TypeScript/issues/54042>.

But what about the second case? Why does that behave differently?

I don't know, but I raised a bug in the TypeScript repo:

- https://github.com/microsoft/TypeScript/issues/63061

It was closed. It would appear that this is also by design, but I don't currently understand why.

## Do real libraries care?

Yes.

Vue has code in its build process to re-write the `dts` files to use inline exports:

- <https://github.com/vuejs/core/blob/e0a2719766cbaa74d6c52394cc1e36bca84979e3/rollup.dts.config.js#L46>

It recently switched from rollup to rolldown on the `minor` branch, but this rewriting is still present.

I don't know exactly why it does this rewriting. The comment in the code suggests it's related to VitePress, and it doesn't appear to be related to type augmentation. Perhaps there are other differences between `export type` and `export { type }` beyond augmentation, but I don't know about the specifics.

That said, Vue does also make use of type augmentations, exporting various empty types just for augmentation purposes, e.g. `ComponentCustomProperties` and `ComponentCustomOptions`.

## Investigating build tools

I decided to investigate some build tools that generate `.d.ts` files, to see how they handle this.

These are the tools I investigated:

| Package                     | Monthly npm Downloads                                                                                                  |
|-----------------------------|------------------------------------------------------------------------------------------------------------------------|
| `@microsoft/api-extractor`  | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/@microsoft/api-extractor?color=%235588cc&label=">  |
| `@rollup/plugin-typescript` | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/@rollup/plugin-typescript?color=%235588cc&label="> |
| `dts-bundle-generator`      | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/dts-bundle-generator?color=%235588cc&label=">      |
| `rollup-plugin-dts`         | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/rollup-plugin-dts?color=%235588cc&label=">         |
| `rollup-plugin-typescript2` | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/rollup-plugin-typescript2?color=%235588cc&label="> |
| `tsdown`                    | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/tsdown?color=%235588cc&label=">                    |
| `tsup`                      | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/tsup?color=%235588cc&label=">                      |
| `typescript`                | <img alt="npm monthly downloads" src="https://img.shields.io/npm/dm/typescript?color=%235588cc&label=">                |

These packages aren't all directly comparable, but they do all output `.d.ts` files with exports, which is what matters here.

I don't know whether these are the most popular packages for generating `.d.ts` files, but I've included the monthly downloads to illustrate that they are widely used.

I'll discuss the packages in more detail below, but you can find the `.d.ts` files they generated in the `dist` folder of this repo. If you want to run the builds yourself you can clone this repo, then run `pnpm install` and `pnpm build`.

I used this as my source file (see `src/index.ts`):

```ts
export const a = 'antimony'
const b = 'boron'
export type C = 'copper'
type D = 'dubnium'

export { b, D }
```

I tried to keep the configs as 'default' as I could. It is entirely possible that some of these tools have configuration settings for changing how they handle exports, but I'm not aware of those settings if they exist.

### `tsc`, `@rollup/plugin-typescript` and `rollup-plugin-typescript2`

Emitting a `.d.ts` file with `tsc --declaration` yielded this (see `dist/typescript/index.d.ts`):

```ts
export declare const a = "antimony";
declare const b = "boron";
export type C = 'copper';
type D = 'dubnium';
export { b, D };
```

This has preserved the original usage of `export` from the source file.

I saw the same result with `@rollup/plugin-typescript` and `rollup-plugin-typescript2`. I assume they are just wrappers around `tsc`.

But these tools don't rollup TS modules. To clarify, the term *rollup* has two meanings: there's a build tool called Rollup, but the term also refers to the process of combining multiple `.d.ts` files into a single file. Both are relevant to this discussion, but here I'm referring to the latter.

As the project only contains a single source file, we only get a single `.d.ts` file. But for a real project there would typically be lots of source files, leading to several `.d.ts` files. The other packages I'm investigating will rollup those `.d.ts` files into a single file.

### `@microsoft/api-extractor` and `dts-bundle-generator`

The output from `@microsoft/api-extractor` is:

```ts
export declare const a = "antimony";

export declare const b = "boron";

export declare type C = 'copper';

export declare type D = 'dubnium';

export { }
```

So types for `b` and `D` have been 'promoted' to inline exports.

We get something similar with `dts-bundle-generator`.

### `rollup-plugin-dts`, `tsup` and `tsdown`

For `rollup-plugin-dts` we get:

```ts
declare const a = "antimony";
declare const b = "boron";
type C = 'copper';
type D = 'dubnium';

export { a, b };
export type { C, D };
```

This is the opposite to the previous case. Here `a` and `C` have been 'relegated' to the batch exports at the end.

The output from `tsup` is similar to `rollup-plugin-dts`, though it batches the exports slightly differently:

```ts
export { type C, type D, a, b };
```

`tsdown` is slightly different again:

```ts
export { C, D, a, b };
```

I think these 3 are effectively equivalent from the perspective of the consuming application.

### Summary of the build tools

There seem to be 3 different ways tools handle this:

- **Preserving** exports from the source.
- **Promoting** exports to be inline.
- **Relegating** exports to a batch at the end.

It might seem like *preserving* is the best option, giving control to the author of the code. So why don't the type-rollup tools just do that?

I don't know, but in practice I don't think that would really help. Most large libraries have very little real code in their entry point, they just re-export things from other files. e.g.:

```ts
export * from './utils'
export { Foo, type Bar } from './pseudo-code'
// etc...
```

Re-exporting seems to behave like exports batched at the end, irrespective of how things were exported in the original files. So if the author wants the magical implicit imports for augmentations they'll struggle to achieve that unless the build tool promotes the types to inline exports.

## Closing thoughts

I haven't been able to find any documentation about this beyond the issues linked earlier.

I don't know why different tools chose different approaches. There may be a good technical reason for preferring one approach over another, but it's also possible that the authors of those tools were unaware that it mattered.

It isn't clear to me what the 'correct' approach is. The inconsistent handling of exports in TypeScript appears to be by design, but I don't understand the motivation behind that decision, which makes it difficult to reason about how other tools should handle it.

---

I'd like to thank all the creators, maintainers and contributors for the libraries I've investigated, as well as those on Discord and/or GitHub who have tried to help me understand this. I apologise in advance for any mistakes or oversights I may have made while assessing them.
