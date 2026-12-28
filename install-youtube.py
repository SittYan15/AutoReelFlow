"""Install the pinned upstream YouTube skills with the Codex skill installer."""
from pathlib import Path
import os
import subprocess
import sys
import urllib.request

repo = 'Jakeschincariol/chatgpt-youtube-agent-skill'
revision = '6314d3c17dfa1e596096654204e8a09e28cdfd74'
skills = 'yt-script yt-edit yt-shorts yt-package yt-plan yt-seo yt-retention yt-viral yt-audit yt-comment yt-chapters'.split()
home = Path(os.environ.get('CODEX_HOME', Path.home() / '.codex'))
installer = home / 'skills/.system/skill-installer/scripts/install-skill-from-github.py'
if not installer.is_file():
    sys.exit('Codex skill-installer is required.')
dest = Path(__file__).resolve().parent / '.agents/skills'
missing = [name for name in skills if not (dest / name).exists()]
if missing:
    with urllib.request.urlopen(f'https://raw.githubusercontent.com/{repo}/{revision}/LICENSE',timeout=30) as source:
        license_text = source.read()
    dest.mkdir(parents=True,exist_ok=True)
    license_file = dest / 'LICENSE-youtube.txt'
    if not license_file.exists():
        license_file.write_bytes(license_text)
    subprocess.run([sys.executable,str(installer),'--repo',repo,'--ref',revision,'--method','download',
                    '--dest',str(dest),'--path',*[f'skills/{name}' for name in missing]],check=True)
for name in skills:
    if not (dest / name / 'SKILL.md').is_file():
        sys.exit(f'Incomplete skill: {name}. Check existing files before retrying.')
print('YouTube skills installed. Use them on the next Codex turn.')
