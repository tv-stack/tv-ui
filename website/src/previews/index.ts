import type { Component } from "solid-js";

// Every named export of ./base/*.tsx, ./component/*.tsx, ./block/*.tsx and ./app/*.tsx (@tv-ui/app's opt-in parts) is a preview, keyed "<group>/<page>/<export>",
// e.g. "component/button/variants"; docs pages show one with <tv-preview name="component/button/variants">.
const modules = import.meta.glob<Record<string, Component>>(["./base/*.tsx", "./component/*.tsx", "./block/*.tsx", "./app/*.tsx"], { eager: true });

export const previews: Record<string, Component> = Object.fromEntries(
  Object.entries(modules).flatMap(([path, mod]) =>
    Object.entries(mod).map(([name, preview]) => [`${path.slice(2, -4)}/${name}`, preview]),
  ),
);
