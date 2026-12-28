"""dist/ を作る: 題名をえらぶページと、題材ごとのページ

  python tools/build.py            dist/ に、公開する形で作る
  python tools/build.py --alone    題名をえらぶページなしで、題材だけを作る
"""
import argparse, hashlib, json, os, re, shutil
import content, font, furigana

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
read = lambda *p: open(os.path.join(ROOT, *p), encoding='utf-8').read()


def write(path, s):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)


def stamp(out, *names):
    """names のファイルの中の、同じ場所のファイルへの参照に、中身から作った印を付ける。
    更新したあと、ブラウザに残った古いファイルと新しいファイルが混ざらないようにするため"""
    for name in names:
        path = f'{out}/{name}'
        s = open(path, encoding='utf-8').read()

        def mark(m):
            f = f'{out}/{m[2]}'
            return m[0] if not os.path.exists(f) else f"{m[1]}{m[2]}?v={hashlib.sha256(open(f, 'rb').read()).hexdigest()[:8]}{m[3]}"
        write(path, re.sub(r"""(["'(])([\w/-]+\.(?:js|css|woff2))(["')])""", mark, s))


def data_js(d):
    era = lambda e: '{' + J({k: v for k, v in e.items() if k != 'ev'})[1:-1] + ',"ev":[\n' + ',\n'.join(map(J, e['ev'])) + '\n]}'
    return ('// tools/build.py が content/ から作る。直接は直さない\nconst ERAS=[\n' + ',\n'.join(map(era, d['eras'])) + '\n];\n'
            'const QUIZ=' + J(d['quiz']) + ';\n// ことば: [語と別の書き方, よみ, カード, 説明]\nconst TERMS=[\n' + ',\n'.join(map(J, d['terms'])) + '\n];\n'
            'const SOURCES=' + J(d['sources']) + ';\n')


def art_js(d):
    return ('// 自作の絵。f1/f2/f3 と s1/s2/s3 の色は style.css で決まる\nconst ICON={\n' + ',\n'.join(J(k) + ':' + J(v) for k, v in d['icons'].items()) + '\n};\n'
            '// 海岸線は Natural Earth (パブリックドメイン) を簡略化したもの\nconst MAP=' + J(d['map']) + ';\n')


def heading_chars(d, app, html):
    """見出しの字体で使う字"""
    s = app + html + '0123456789前後年世紀約ごろ〜・、。?!！？「」…%+'
    for e in d['eras']:
        s += e['hook'] + e['name'] + e['next'] + e['span'] + ''.join(e.get('hk', [0, ''])[1])
        for v in e['ev']:
            s += v['y'] + v['t'] + ''.join(v['h']) + ''.join(x[1] for x in v['n'])
    s += ''.join(x['q'] + ''.join(x.get('o', [])) for x in d['quiz']) + ''.join(t[0][0] for t in d['terms'])
    return s


def subject(t, out, top):
    root = os.path.join(ROOT, 'content', t['id'])
    d = content.load(root)
    app = read('app/app.js').replace('/*@theme*/', read(root, 'theme.js')).replace('/*@figures*/', read(root, 'figures.js'))
    css = read('app/style.css').replace('/*@figures*/', read(root, 'figures.css'))
    html = (read('app/index.html').replace('{{title}}', f"それで？ {t['name']}").replace('{{description}}', t['description'])
            .replace('{{top}}', ' data-top="../"' if top else ''))
    for name, s in (('index.html', html), ('style.css', css), ('app.js', app), ('data.js', data_js(d)), ('art.js', art_js(d))):
        write(f'{out}/{name}', s)
    kana, truth = furigana.build(d, app, html, root)
    write(f'{out}/kana.js', kana)
    write(os.path.join(ROOT, 'build', t['id'], 'truth.json'), J(truth))
    font.subset(heading_chars(d, app, html), f'{out}/fonts')
    if top:
        stamp(out, 'style.css', 'app.js', 'index.html')
    print(t['name'], len(d['by']), '枚')
    return d


def tile(t, icons):
    pic = f'<svg viewBox="0 0 100 100" aria-hidden="true">{t.get("svg") or icons[t["icon"]]}</svg>'
    text = f'<span><b><ruby>{t["name"]}<rt>{t["yomi"]}</rt></ruby></b><small>{t["note"]}</small></span>'
    if t.get('soon'):
        return f'<div class="t soon" style="--c:{t["color"]}">{pic}{text}</div>'
    return f'<a class="t" href="{t["id"]}/" style="--c:{t["color"]}">{pic}{text}</a>'


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--out', default=os.path.join(ROOT, 'dist'))
    a.add_argument('--alone', action='store_true')
    a = a.parse_args()
    shutil.rmtree(a.out, ignore_errors=True)
    titles = json.loads(read('content/titles.json'))
    tiles = []
    for t in titles:
        icons = {} if t.get('soon') else subject(t, f"{a.out}/{t['id']}", not a.alone)['icons']
        tiles.append(tile(t, icons))
    if not a.alone:
        html = read('top/index.html').replace('{{tiles}}', '\n'.join(tiles))
        write(f'{a.out}/index.html', html)
        write(f'{a.out}/top.css', read('top/top.css'))
        font.subset('それで？' + ''.join(t['name'] for t in titles), f'{a.out}/fonts')
        stamp(a.out, 'top.css', 'index.html')


if __name__ == '__main__':
    main()
