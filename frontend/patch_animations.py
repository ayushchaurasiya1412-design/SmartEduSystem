"""
Patch all pages to add FadeIn/FadeInGroup animation imports.
Strategy: add import line after existing imports, then wrap
the outermost return div with the page-enter class (already
handled by Layout.jsx). Then inject FadeIn on stat cards
and content grids by targeting specific patterns.
"""
import re, os

PAGES_DIR = os.path.join('src', 'pages')

# Import line to inject (after existing last import line)
ANIM_IMPORT = "import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';\n"

def add_import(content):
    """Add animation import after the last existing import line."""
    if "from '../utils/animations'" in content:
        return content  # already patched
    # Find last import line
    lines = content.split('\n')
    last_import_idx = 0
    for i, line in enumerate(lines):
        if line.startswith('import ') or line.startswith('} from '):
            last_import_idx = i
    lines.insert(last_import_idx + 1, ANIM_IMPORT.strip())
    return '\n'.join(lines)

pages = [f for f in os.listdir(PAGES_DIR) if f.endswith('.jsx') and f != 'LandingPage.jsx' and f != 'Login.jsx']
for page in sorted(pages):
    path = os.path.join(PAGES_DIR, page)
    with open(path, 'r', encoding='utf-8') as f:
        content = f.read()
    new = add_import(content)
    if new != content:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new)
        print(f'  Added import → {page}')
    else:
        print(f'  Already patched → {page}')

print('\nImport injection done.')
