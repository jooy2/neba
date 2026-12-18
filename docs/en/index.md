---
layout: home

title: Neba
titleTemplate: Components for React and Flutter
description: About 140 components for React and Flutter that already agree with each other. Accessible, dark-mode ready and typed, with one design language across both.

hero:
  name: Neba
  text: Every piece a screen needs, in React and Flutter
  tagline: About 140 components that look and behave alike in both packages. One install, and no theme to assemble.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: All components
      link: /components/
    - theme: alt
      text: Examples
      link: /examples/overview
  image:
    src: /logo-32.png
    alt: Neba

features:
  - title: About 140 components
    details: Buttons and fields through Dialog, Table, DatePicker, Toast and the charts. Enough to finish a screen.
    link: /components/
    linkText: Browse
  - title: Typed in both languages
    details: The npm package ships its TypeScript declarations and the Dart package is typed throughout, so your editor knows every prop and the values it takes.
  - title: Dark mode built in
    details: It follows the system, and the provider turns it either way for the whole library. There is nothing to redeclare.
  - title: One shared vocabulary
    details: size, color, variant, density, elevation. An md is the same md everywhere.
    link: /design/prop-conventions
    linkText: Prop conventions
---

## Why Neba

<div class="neba-why">
  <div class="neba-why-card">
    <h3>Tested on every change</h3>
    <p>Every component ships with its own tests. The React package runs them in three browser engines and the Flutter package on its oldest and newest supported releases, each on three operating systems.</p>
  </div>
  <div class="neba-why-card">
    <h3>Accessible by default</h3>
    <p>Roles, labels, keyboard operation and focus management are inside the components, not left to you.</p>
  </div>
  <div class="neba-why-card">
    <h3>One design, two packages</h3>
    <p>Both packages draw from the same tokens and take the same props, and a test fails the build when the tokens drift apart.</p>
  </div>
  <div class="neba-why-card">
    <h3>Runs wherever your app does</h3>
    <p>The React package runs on the web, server-rendered or not, in hybrid apps and in Electron. The Flutter package runs on iOS, Android, the web and the desktop.</p>
  </div>
  <div class="neba-why-card">
    <h3>Only what you use</h3>
    <p>The npm package is ESM and tree-shakeable, and a Flutter release build leaves out every widget it never builds. An app that uses five components ships five.</p>
  </div>
  <div class="neba-why-card">
    <h3>Ready for coding agents</h3>
    <p>Prop names are consistent and every component has a structured page, so an agent has little left to guess.</p>
  </div>
</div>

## See it running

This is not a screenshot. Type into it, and press save.

<Demo src="showcase/app" />

[Getting started](./guide/getting-started) installs it in one page. [Components](./components/) has the props and examples for each one, and [Examples](./examples/overview) explains the screen above, block by block.
