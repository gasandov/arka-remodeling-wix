"""Package the public static site, including every brand asset, for Wix merge upload."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
BRANDING = ['arka-logo-white.png', 'arka-logo.png', 'instagram-white.svg', 'instagram-black.svg', 'favicon.png']

def package(output):
    for name in BRANDING:
        asset = ROOT / 'assets' / name
        if not asset.is_file() or not asset.stat().st_size:
            raise RuntimeError(f'Required brand asset missing: {asset}')
    files = list(ROOT.glob('*.html'))
    for folder in ['assets', 'js/wix']:
        files.extend(p for p in (ROOT / folder).rglob('*') if p.is_file() and not p.name.startswith('.'))
    with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
        for file in sorted(files):
            archive.write(file, file.relative_to(ROOT))
    with ZipFile(output) as archive:
        expected = {'assets/' + name for name in BRANDING}
        if not expected.issubset(archive.namelist()):
            raise RuntimeError('Brand assets missing from release archive')
    print(f'Packaged {len(files)} public files into {output}')

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    package(parser.parse_args().output)
