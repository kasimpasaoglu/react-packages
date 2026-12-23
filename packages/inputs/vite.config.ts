import { defineLibrary } from '../../vite.library.ts';
import pkg from './package.json' with { type: 'json' };

export default defineLibrary(pkg, { index: 'src/index.ts', internal: 'src/internal.ts' });
