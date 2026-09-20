// Bundles the real screens for a browser: react-native-web in place of react-native, and
// hand-written stand-ins for the native modules (router, video, secure store, purchases).
import * as esbuild from 'esbuild';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const app = resolve(here, '..');

await esbuild.build({
  absWorkingDir: here,
  entryPoints: ['entry.tsx'],
  bundle: true,
  outfile: 'bundle.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  define: { 'process.env.NODE_ENV': '"development"', __DEV__: 'true', global: 'globalThis' },
  // React Native and Metro both provide a `process` shim, and Metro inlines EXPO_PUBLIC_* at
  // build time. A bare browser bundle has neither, so any process.env read throws. Shim it
  // once rather than chasing each variable with a `define`.
  banner: { js: 'globalThis.process ||= { env: {} }; globalThis.process.env ||= {};' },
  alias: {
    // One copy of React, or every hook throws "Invalid hook call".
    react: resolve(app, 'node_modules/react'),
    'react-dom': resolve(app, 'node_modules/react-dom'),
    'react-native': 'react-native-web',
    'expo-router': './stubs/expo-router.tsx',
    'expo-video': './stubs/expo-video.tsx',
    'expo-secure-store': './stubs/expo-secure-store.ts',
    'expo-constants': './stubs/expo-constants.ts',
    'expo-status-bar': './stubs/expo-status-bar.tsx',
    'react-native-purchases': './stubs/react-native-purchases.ts',
    '@react-native-async-storage/async-storage': './stubs/async-storage.ts',
  },
  nodePaths: [resolve(app, 'node_modules'), resolve(app, '../../node_modules')],
  logLevel: 'warning',
});

console.log('screenshots: bundle built');
