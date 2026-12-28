"""content/<題材>/ の原稿を読んで、ページが使うデータにまとめる。書き方は README を参照"""
import glob, json, re


def order_of(y, tags):
    """並び順に使う年。題の年から決め、印 k<年> があればそちらを使う"""
    m = re.search(r'\d+', y)
    num = int(m.group()) if m else None
    fixed = next((int(x[1:]) for x in tags if re.fullmatch(r'k-?\d+', x)), None)
    if '世紀' in y:
        k = -num * 100 if y.startswith('前') else num * 100 - 50
    elif y.startswith('約'):
        a = re.search(r'(\d+)(万?)(\d*)', y)
        k = 2000 - (int(a[1]) * (10000 if a[2] else 1) + int(a[3] or 0))
    elif num is None:
        k = fixed if fixed is not None else -3000
    else:
        k = num
    return k, (fixed if fixed is not None else k)


def cards(root):
    eras, by = [], {}
    for path in sorted(glob.glob(f'{root}/cards/*.txt')):
        era = cur = None
        for no, line in enumerate(open(path, encoding='utf-8'), 1):
            line = line.rstrip('\n')
            if not line.strip():
                continue
            at = f'{path}:{no}: {line}'
            if line[0] == '@':
                a = [x.strip() for x in line[1:].split('|')]
                era = dict(id=a[0], name=a[1], span=a[2], a=int(a[3]), b=int(a[4]), g=a[5], ev=[])
                eras.append(era)
            elif line[0] == '*':
                a = [x.strip() for x in line[1:].split('|')]
                tags = (a[3] if len(a) > 3 else '').split()
                i, y, t = int(a[0]), a[1], a[2]
                assert i not in by, f'番号が重なっています {at}'
                year, k = order_of(y, tags)
                own = k == year
                cur = dict(i=i, y=y, t=t, x={}, k=k, n=[])
                if re.match(r'^\d+(〜\d+)?年$', y) and 'p' not in tags and own:
                    cur['q'] = year  # 「どっちが先?」に使う年
                kind = 'd' if 'd' in tags else 'r' if 'r' in tags else ''
                if kind:  # d 伝説、r 諸説
                    cur['kd'] = kind
                    cur.pop('q', None)
                for x in 'sp':  # s 諸説あり、p 人物
                    if x in tags:
                        cur[x] = 1
                by[i] = cur
                era['ev'].append(cur)
            elif line[0] == ' ':
                s = line.strip()
                if s[0] == '>':
                    a = s[1:].strip().split('|')
                    cur['n'].append([int(a[0])] + a[1:])
                    assert len(a) in (3, 4), at
                    continue
                key, v = s.split(': ', 1)
                if key == 'yomi':
                    a = v.split('|')
                    cur['yo'] = a[0]
                    if len(a) > 1:
                        cur['ys'] = 1
                elif key == 'head': cur['h'] = v.split('/')
                elif key == 'icon': cur['m'] = v
                elif key == 'rare': cur['r'] = int(v)
                elif key == 'first': cur['d'] = v
                elif key == 'goro': cur['go'] = v
                elif key == 'old':
                    cur['old'] = v.split('|')
                    assert len(cur['old']) == 2, at
                elif key == 'th':
                    cur.setdefault('th', []).append(v.split('|'))
                    assert len(cur['th'][-1]) == 3, at
                elif key == 'mo':
                    cur.setdefault('mo', []).append(v.split('|'))
                    assert len(cur['mo'][-1]) == 2, at
                elif key in ('ez', 'real', 'src', 'fig'): cur[key] = v
                else: cur['x'][key] = v
            elif line[0] == '>':
                a = line[1:].strip().split('|')
                era['hk'] = [int(a[0])] + a[1:]
            else:
                key, v = line.split(': ', 1)
                if key == 'chips':
                    era['rc'] = [[x.split('>')[0], int(x.split('>')[1])] for x in v.split(',')]
                else:
                    era[key] = v
    for e in eras:
        e['ev'].sort(key=lambda v: (v.get('p', 0), v['k']))  # 出来事を年の順に、そのあとに人物
    return eras, by


def check(eras, by, terms, icons):
    """つながりと抜けの検査。だめなら、ここで止まる"""
    ng = []
    def need(ok, *a):
        if not ok:
            ng.append(' '.join(map(str, a)))
    for v in by.values():
        n = f"{v['i']} {v['t']}"
        for k in ('h', 'm', 'r', 'yo', 'ez'):
            need(k in v, n, k, 'がない')
        need(v['x'], n, '切り口の文がない')
        need(v['n'], n, 'ヒキがない')
        need(v.get('m') in icons, n, '絵がない', v.get('m'))
        need(len({x[0] for x in v['n']}) == len(v['n']), n, '同じ先へのヒキが重なる')
        for x in v['n']:
            need(x[0] == 0 or x[0] in by, n, 'ヒキの先がない', x[0])
            need(len(x) < 4 or x[0] in by and x[3] in by[x[0]]['x'], n, 'ヒキの切り口がちがう', x)
        if 'kd' in v:
            need('leg' in v['x'] and v.get('src'), n, '伝説・諸説には leg と src が要る')
            need(v.get('real') if v['kd'] == 'd' else len(v.get('th', [])) > 1, n, '伝説には real、諸説には th が要る')
    for e in eras:
        for k in ('hook', 'who', 'change', 'end', 'next', 'edge', 'ez', 'one', 'rc'):
            need(k in e, e['name'], k, 'がない')
        for i in [x[1] for x in e.get('rc', [])] + e.get('hk', [])[:1]:
            need(i in by, e['name'], 'つなぐ先がない', i)
    for t in terms:
        need(all(i in by for i in t[2]), 'ことば', t[0][0], 'のカードがない')
    if ng:
        raise SystemExit('原稿の検査で止まりました\n' + '\n'.join(ng))


def load(root):
    read = lambda f: json.load(open(f'{root}/{f}', encoding='utf-8'))
    eras, by = cards(root)
    terms = []  # 語=別の書き方|よみ|カード|説明|*(くわしく書く値打ちのある語)
    for line in open(f'{root}/terms.txt', encoding='utf-8'):
        a = line.rstrip('\n').split('|')
        terms.append([a[0].split('='), a[1], [int(x) for x in a[2].split(',')], a[3]] + ([1] if len(a) > 4 else []))
    icons = read('icons.json')
    check(eras, by, terms, icons)
    for v in by.values():
        del v['k']
    return dict(eras=eras, by=by, terms=terms, icons=icons, quiz=read('quiz.json'), sources=read('sources.json'), map=read('map.json'))
