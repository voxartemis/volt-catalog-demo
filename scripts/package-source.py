"""Package tracked/nonignored project files; exclude local state and this archive."""
from pathlib import Path
import subprocess, zipfile
root=Path(__file__).resolve().parent.parent
files=subprocess.check_output(['git','ls-files','--cached','--others','--exclude-standard','-z'],cwd=root).decode().split('\0')
target=root/'public/volt-catalog-source.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
    for name in sorted(set(files)):
        if not name or name=='public/volt-catalog-source.zip':continue
        p=root/name
        if p.is_file():z.write(p,'volt-catalog-demo/'+name)
print(f'Source archive: {target.stat().st_size} bytes')
