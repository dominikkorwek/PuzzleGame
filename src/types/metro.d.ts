// Metro bundler provides require.context() for dynamic directory imports,
// but its types from expo/types/metro-require.d.ts aren't picked up by this
// project's TypeScript config. This file augments NodeRequire so that
// require.context() calls (e.g. in src/db/client.ts) type-check correctly.

interface RequireContext {
  keys(): string[];
  (id: string): any;
}

interface NodeRequire {
  context(directory: string, useSubdirectories?: boolean, regExp?: RegExp): RequireContext;
}
