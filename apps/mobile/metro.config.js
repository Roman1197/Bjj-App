// Monorepo + pnpm setup for Metro.
//
// Two things matter here:
//  1. watchFolders must include the workspace root so @bjj/shared (a symlinked workspace
//     package) is watched and bundled.
//  2. hierarchical lookup must stay ENABLED. The usual monorepo advice is to set
//     `disableHierarchicalLookup = true`, but that is for npm/Yarn hoisting. pnpm nests each
//     package's dependencies under .pnpm, so Metro has to walk up from the importing file to
//     find them — disabling that breaks transitive deps (e.g. whatwg-fetch via
//     @expo/metro-runtime) with "Unable to resolve module".
const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

module.exports = config;
