"""見出しの字体(Dela Gothic One)を、使う字だけに絞る"""
import glob, os, shutil, tempfile
from fontTools import subset as sub
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = os.path.join(HERE, 'node_modules/@fontsource/dela-gothic-one/files')


def subset(text, out):
    left = {ord(c) for c in text if ord(c) > 31} - {0x9fa5}  # 漢字の範囲の終わりを示す字は、画面に出ない
    src = sorted(glob.glob(f'{FILES}/*-japanese-400-normal-*.woff2')) + [f for k in ('latin', 'extra') for f in glob.glob(f'{FILES}/*-{k}-400-normal.woff2')]
    if not src:
        raise SystemExit('字体がありません。先に npm ci を実行してください')
    os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        used = []
        for f in src:
            t = TTFont(f)
            c = set(t.getBestCmap()) & left
            if not c:
                continue
            left -= c
            o = sub.Options()
            o.layout_features = []
            o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'vhea', 'vmtx', 'VORG', 'BASE']
            o.notdef_outline = True
            o.glyph_names = False
            s = sub.Subsetter(o)
            s.populate(unicodes=c)
            s.subset(t)
            t.flavor = None
            p = f'{tmp}/{len(used)}.ttf'
            t.save(p)
            used.append(p)
        m = Merger().merge(used) if len(used) > 1 else TTFont(used[0])
        m.flavor = 'woff2'
        m.save(f'{out}/dela-subset.woff2')
    shutil.copy(os.path.join(FILES, '../LICENSE'), f'{out}/OFL.txt')
    miss = ''.join(sorted(map(chr, left)))
    if miss:
        print('  この字体にない字:', miss)
