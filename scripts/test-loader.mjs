import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && context.parentURL?.startsWith(root)) {
      const url = new URL(specifier, context.parentURL);
      const p = fileURLToPath(url);
      if (!existsSync(p) && existsSync(p + '.ts')) return {url: url.href + '.ts', shortCircuit: true};
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith(root)) {
      const p = fileURLToPath(url);
      if (p.endsWith('.ts')) return {format: 'module', source: stripTypeScriptTypes(readFileSync(p, 'utf8')), shortCircuit: true};
      if (p.endsWith('.json')) return {format: 'module', source: 'export default ' + readFileSync(p, 'utf8'), shortCircuit: true};
      if (p.endsWith('.test.js')) return {format: 'module', source: readFileSync(p, 'utf8'), shortCircuit: true};
    }
    return nextLoad(url, context);
  }
});
