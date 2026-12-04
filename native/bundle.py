"""Compile Study CAS's restricted module syntax for WebKit and JavaScriptCore."""
import json
import posixpath
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
IMPORT = re.compile(r"^import \{ ([\w, ]+) \} from '([./a-z-]+\.mjs)';$", re.M)
EXPORT = re.compile(r"^export (const|function) (\w+)", re.M)


def bundle(entry, ending):
    modules = {}

    def compile_module(name):
        if name in modules:
            return
        modules[name] = ''
        source = (ROOT / 'src' / name).read_text()

        def resolve(match):
            names, relative = match.groups()
            dependency = posixpath.normpath(posixpath.join(posixpath.dirname(name), relative))
            compile_module(dependency)
            if (name, dependency) == ('core/collections.mjs', 'core/values.mjs'):
                # Both modules share arithmetic. Collections only calls these bindings after initialization.
                return '\n'.join(f'const {symbol} = (...args) => load("{dependency}").{symbol}(...args);'
                                 for symbol in names.split(', '))
            return f'const {{ {names} }} = load("{dependency}");'

        source = IMPORT.sub(resolve, source)
        names = [match[1] for match in EXPORT.findall(source)]
        source = EXPORT.sub(r'\1 \2', source)
        if re.search(r'^(import |export )', source, re.M) or 'import.meta' in source:
            raise ValueError(f'Unsupported module syntax in {name}')
        modules[name] = f'definitions[{json.dumps(name)}] = (load) => {{\n{source}\nreturn {{{", ".join(names)}}};\n}};'

    compile_module(entry)
    return ("(() => {\n'use strict';\nconst definitions=Object.create(null), loaded=Object.create(null);\n"
            "function load(name) { return Object.hasOwn(loaded, name) ? loaded[name] : (loaded[name] = definitions[name](load)); }\n"
            + '\n'.join(modules.values()) + '\n' + ending + '\n})();\n')


target = Path(sys.argv[1])
target.mkdir(parents=True, exist_ok=True)
html = (ROOT / 'index.html').read_text().replace('<script type="module" src="./src/ui/app.mjs"></script>', '')
css = (ROOT / 'workbench.css').read_text()
workbench = bundle('ui/app.mjs', 'load("ui/app.mjs");')
html = html.replace('<link rel="stylesheet" href="./workbench.css">', '<style>\n' + css + '\n</style>')
html = html.replace('</body>', '<script>\n' + workbench + '\n</script>\n</body>')
(target / 'index.html').write_text(html)
(target / 'LICENSE').write_bytes((ROOT / 'LICENSE').read_bytes())
(target / 'calculation.js').write_text(bundle('core/engine.mjs', """
const { calculate } = load('core/engine.mjs');
globalThis.studyCalculate = (payload) => {
  const request = JSON.parse(payload);
  try { return JSON.stringify({ id: request.id, ...calculate(request) }); }
  catch (error) { return JSON.stringify({ id: request.id, error: error.message }); }
};
"""))
