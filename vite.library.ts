import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

type PackageJson = { dependencies: Record<string, string>; peerDependencies: Record<string, string> };

/** Build settings shared by both packages. `entries`: output file name → source file, one per `exports` path. */
export const defineLibrary = (pkg: PackageJson, entries: Record<string, string>) => {
   // Installed next to the package by npm (or provided by the consuming app), never bundled.
   const externalPackages = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)];

   return defineConfig({
      // The components rely on React Compiler for memoization, so the published code must be compiled with it.
      plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
      build: {
         lib: { entry: entries, formats: ['es'] },
         rolldownOptions: {
            external: (id) => externalPackages.some((name) => id === name || id.startsWith(`${name}/`)),
         },
      },
   });
};
