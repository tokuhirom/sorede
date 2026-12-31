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
    elif y.startswith('前') and num is not None:
        k = -num
    elif num is None:
        k = fixed if fixed is not None else -3000
    else:
        k = num
    return fixed if fixed is not None else k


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
                cur = dict(i=i, y=y, t=t, x={}, k=order_of(y, tags), n=[])
                kind = 'd' if 'd' in tags else 'r' if 'r' in tags else ''
                if kind:  # d 伝説、r 諸説
                    cur['kd'] = kind
                for x in 'sp':  # s 諸説あり、p 人物
                    if x in tags:
                        cur[x] = 1
                by[i] = cur
                era['ev'].append(cur)
            elif line[0] == ' ':
                s = line.strip()
                if s[0] == '>':
                    a = s[1:].strip().split('|')
                    if ':' in a[0]:  # 題材:番号 は、別の題材のカードへ
                        cur.setdefault('o', []).append([a[0].split(':')[0], int(a[0].split(':')[1])] + a[1:])
                        assert len(a) == 3, at
                        continue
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
                elif key == 'at':  # 場所の印,…|画面に出す場所の名
                    a = v.split('|')
                    cur['at'] = [a[0].split(','), a[1]]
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
    return dict(eras=eras, by=by, terms=terms, icons=icons, quiz=read('quiz.json'), sources=read('sources.json'), map=read('map.json'))


def span(v):
    """題の年を、始まりと終わりの年にする。「〜」で終わる年は、始まりだけ"""
    y, k = v['y'], v['k']
    n = [int(x) for x in re.findall(r'\d+', y)]
    if '世紀' in y:
        if '前' in y:
            return -n[0] * 100, -n[0] * 100 + 99
        return n[0] * 100 - 99, n[-1] * 100
    m = re.match(r'(\d+)年?(?:ごろ)?〜(\d+)', y)
    if m and k > 0:
        a, b = m[1], m[2]
        return int(a), int(a[:len(a) - len(b)] + b)
    if k > 0 and n and not re.search('約|前', y):  # 並び順の年ではなく、題に出ている年
        k = n[0]
    return k, k


def nearby(path, by, home, eras):
    """「このころ日本では?」: 番号 題 | 別の題材の番号,…。書き方は README を参照。
    返すのは {番号: [時代の名, 離れているか, [[番号, 同じ年か], …]]} と、先の題材と、使ったカード"""
    out, used, d, ng = {}, set(), {}, []
    for no, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.strip()
        if not line or line[0] == '#':
            continue
        at = f'{path}:{no}: {line}'
        m = re.match(r'(title|none|eras): (.*)', line)
        if m:
            d[m[1]] = m[2]
            continue
        a, b = line.rsplit('|', 1)
        i, ids = int(a.split()[0]), [int(x) for x in b.split(',') if x.strip()]
        v = by[home].get(i)
        if not v or v['t'] != a.split(' ', 1)[1].strip():
            ng.append(at + ' 番号と題が合わない')
            continue
        E = [(int(x.split()[0]), x.split()[1]) for x in d['eras'].split('|')]
        name = lambda y: next((n for s, n in reversed(E) if s <= y), '')
        p, q = span(v)
        there = [by[d['title']].get(x) for x in ids]
        if None in there or len(ids) > 3:
            ng.append(at + ' カードがない、または多すぎる')
            continue
        if ids and not name(p) or not ids and name(p):
            ng.append(at + ' カードの有る無しが、時代と合わない')
        gap = min([max(s - q, p - e, 0) for s, e in map(span, there)] or [0])
        far = gap > (8 if p >= 1500 else 15 if p >= 1000 else 25 if p >= 600 else 60)
        exact = not re.search('約|世紀|ごろ|話', v['y'])
        out[i] = [name(p) + (f'〜{name(q)}' if name(q) != name(p) else ''), int(far),
                  [[x['i'], int(exact and span(x)[0] == p and not re.search('約|世紀|ごろ|話', x['y']))] for x in there]]
        used |= set(ids)
    ng += [f"{path}: {i} {v['t']} の行がない" for i, v in by[home].items() if i not in out]
    first = {n: s for s, n in E}
    ng += [f"{path}: {e['name']} の始まりが {e['a']} とちがう" for e in eras if first.get(re.sub(r'[(・].*', '', e['name'])) not in (e['a'], None) and '(' not in e['name']]
    if ng:
        raise SystemExit('別の題材への入口の検査で止まりました\n' + '\n'.join(ng))
    return out, d['title'], d['none'], used


def event(s, t, where):
    """対比クイズの出来事: 年 言い方 >カード。年は 1543、前44、約1000、約前950(前10世紀ごろ) のように書く"""
    m = re.fullmatch(r'(?:(約?)(前?)(\d+)(?:\((.+?)\))? )?(.*?) ?>(\d+)', s.strip())
    assert m, where
    about, bc, num, label, name, card = m.groups()
    e = dict(t=t, i=int(card))
    if name:
        e['n'] = name
    if num:
        e['q'] = -int(num) if bc else int(num)
        e['y'] = label or f"{bc}{num}年{'ごろ' if about else ''}"
        if about:
            e['g'] = 1
    return e


def inside(y, q):
    """題の年が「1894〜95年」のような幅、「1685年ごろ〜」のような続きで、q がその中か"""
    m = re.match(r'(\d+)年?(?:ごろ)?〜(\d*)', y)
    if not m:
        return False
    a, b = int(m[1]), m[2]
    return a <= q <= (int(m[1][:len(m[1]) - len(b)] + b) if b else a + 10)


def pairs(path, by):
    """対比クイズ。by は {題材: {番号: カード}}。年がカードの本文にあるかも確かめる"""
    d, ng = dict(same=[], like=[], tf=[]), []
    for no, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.strip()
        if not line or line[0] == '#':
            continue
        at = f'{path}:{no}: {line}'
        if line.startswith('titles:'):
            d['ids'] = [x.strip() for x in line[7:].split('|')]
            continue
        f = [x.strip() for x in line[1:].split('|')]
        if line[0] == '?':
            q, v, a, b, w = f[:5]
            assert v in '○×', at
            x = dict(q=q, v=int(v == '○'), a=event(a, d['ids'][0], at), b=event(b, d['ids'][1], at), w=w)
        else:
            x = dict(a=event(f[0], d['ids'][0], at), b=event(f[1], d['ids'][1], at), w=f[2])
        if f[-1] == 'k' and len(f) == (6 if line[0] == '?' else 4):
            x['k'] = 1
        d[{'=': 'same', '~': 'like', '?': 'tf'}[line[0]]].append(x)
        for e in (x['a'], x['b']):
            v = by[e['t']].get(e['i'])
            if not v:
                ng.append(at + ' カードがない')
                continue
            e['c'], e['m'] = v['t'], v['m']
            if 'q' in e and 'g' not in e and str(abs(e['q'])) not in json.dumps(v, ensure_ascii=False) and not inside(v['y'], e['q']):
                ng.append(f"{at} カード {e['i']} に {e['q']} 年が出てこない")
            if line[0] == '=' and 'q' not in e:
                ng.append(at + ' 年がない')
        if line[0] == '=':
            gap = abs(x['a']['q'] - x['b']['q'])
            if gap > (150 if x['a']['q'] < 0 else 25):
                ng.append(f'{at} {gap}年はなれている')
    if ng:
        raise SystemExit('対比クイズの検査で止まりました\n' + '\n'.join(ng))
    return d
