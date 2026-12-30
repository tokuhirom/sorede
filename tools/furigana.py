"""ふりがな: ページに出る全部の文の漢字に読みを付け、ページで使う辞書 kana.js を作る

読みは janome の自動の読みを元に、content/<題材>/ の原稿で直す:
  terms.txt      ことばの読み
  yomi_fix.txt   自動の読みが外れる語(語 読み)
  yomi_one.txt   1字の語の読み
  cards/ の yomi  題の読み
"""
import collections
import json
import re

from janome.tokenizer import Tokenizer

KJ = re.compile(r'[一-龥々]')
# 自動では分け方をまちがえるもの
SPL = {'国分寺建立の詔': ['こくぶんじこんりゅう', 'みことのり']}
TK = Tokenizer()


def sentences(d, app, html):
    """ページに出る文を、重なりなしで全部"""
    S = []
    for e in d['eras']:
        S += [e[k] for k in ('name', 'span', 'who', 'change', 'end', 'next', 'edge', 'ez', 'one')] + [''.join(e['hook'].split('/'))] + e['hook'].split('/') + [x[0] for x in e['rc']] + e.get('hk', [])[1:3]
        for v in e['ev']:
            S += [v['y'], v['t'], *v['h'], *v['x'].values(), v['ez'], v.get('real', ''), v.get('src', ''), v.get('go', ''), *v.get('old', [])]
            S += [y for x in v.get('th', []) + v.get('mo', []) for y in x] + [y for x in v['n'] for y in x[1:3]]
    S += [x['q'] for x in d['quiz']] + [y for x in d['quiz'] for y in x.get('o', [])] + [x['w'] for x in d['quiz'] if 'w' in x]
    for x in d['terms']:
        S += [x[0][0], x[3]]
    for x in d['sources']:
        S += x[:2]
    app = re.sub(r'/\*.*?\*/|//[^\n]*', '', app, flags=re.S)
    S += re.findall(r"[^<>'\"`{}$\n;=]*[一-龥][^<>'\"`{}$\n;=]*", app) + re.findall(r'>([^<>]*[一-龥][^<>]*)<', html)
    return [s for s in dict.fromkeys(S) if KJ.search(s)]


class Lex(dict):
    """決めておいた読み: 語 → 読み。- は、ふりがなを付けない"""
    def __init__(self, d, root):
        lines = lambda f: [l.split() for l in open(f'{root}/{f}', encoding='utf-8') if l.strip() and l[0] != '#']
        L = {t[0][0]: t[1] for t in d['terms']}
        L.update((a[0], a[1]) for a in lines('yomi_fix.txt'))
        for i in sorted(d['by']):  # 題がまるごと漢字(と「の」)で、読みが一つのもの
            v = d['by'][i]
            t = v['t'].split(' 「')[0]
            if re.fullmatch(r'[一-龥々の]+', t) and len(t) > 3 and ' ' not in v['yo']:
                L.setdefault(t, v['yo'])
        super().__init__((k, v) for k, v in L.items()
                         if len(k) > 1 and (v == '-' or split(k, v)) and KJ.search(k) and not re.search(r'[「」『』()、。]', k))
        self.one = dict(lines('yomi_one.txt'))


def merge(a, b):
    """2つの題材の読みを合わせる。ぶつかれば、あとの題材のほう"""
    c = Lex.__new__(Lex)
    dict.__init__(c, {**a, **b})
    c.one = {**a.one, **b.one}
    return c


def fix(L, path):
    for l in open(path, encoding='utf-8'):
        if l.strip() and l[0] != '#':
            w, y = l.split()
            (L if len(w) > 1 else L.one)[w] = y


def hira(s): return ''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in s)


def split(s,r):
    """語 s と読み r を、漢字の部分だけのふりがなに分ける: [(文字列, 読み or None)]。分け方が何通りもあるときは、1字あたりの長さがそろうもの"""
    parts=re.findall(r'[一-龥々ヶ]+|[^一-龥々ヶ]+',s); out=[]
    def go(i,p,a):
        if i==len(parts):
            if p==len(r): out.append(a)
            return
        w=parts[i]
        if not KJ.search(w):
            if r.startswith(hira(w),p): go(i+1,p+len(w),a+[(w,None)])
            return
        for q in range(p+1,len(r)+1):
            if r[q-1:q] and r[p] not in 'ぁぃぅぇぉゃゅょっんー' and (q==len(r) or r[q] not in 'ぁぃぅぇぉゃゅょー'): go(i+1,q,a+[(w,r[p:q])])
    if s in SPL: g=iter(SPL[s]); return [(p,next(g) if KJ.search(p) else None) for p in parts]
    go(0,0,[])
    if not out: return None
    cost=lambda a:sum((len(y)/len(w)-1.9)**2*len(w) for w,y in a if y)
    out.sort(key=cost)
    return out[0]


def annotate(s, L, R):
    """[(始まり,終わり,読み)] ふりがなが要る所すべて"""
    out=[];p=0;rest=[]
    for m in R.finditer(s): 
        if m.start()>p: rest.append((p,m.start()))
        if L[m.group()]!='-': out.append((m.start(),m.end(),L[m.group()],1))
        p=m.end()
    if p<len(s): rest.append((p,len(s)))
    for a,b in rest:
        q=a
        for t in TK.tokenize(s[a:b]):
            w=t.surface; pos=t.part_of_speech; q=max(q,s.find(w,q)) # 空白は飛ばされる
            if KJ.search(w): # 総ルビ: 漢字にはすべて付ける
                prev=s[q-1:q]; num=re.search(r'(\d+)$',s[:q])
                y=L.one.get(w) or (hira(t.reading) if t.reading!='*' else '?')
                if w=='人' and num: y='り' if num.group(1) in('1','2') else 'にん'
                if w=='日' and num: n=num.group(1); y='か' if n in('2','3','4','5','6','7','8','9','10','14','20','24') else 'にち'
                if w=='月' and num: y='がつ'
                if w=='年' and num: y='ねん'
                if w=='日' and num and num.group(1)=='1' and s[q-2:q-1]=='月': y='ついたち'
                if num and w in '本階軒分' and len(w)==1:
                    e=num.group(1)[-1]
                    if w=='本': y='ぼん' if e=='3' else 'ぽん' if e in '1680' else 'ほん'
                    if w=='階': y='がい' if e=='3' else 'かい'
                    if w=='軒': y='げん' if e=='3' else 'けん'
                    if w=='分': y='ぶん' if s[q+1:q+2]=='の' else 'ぷん' if e in '134680' else 'ふん'
                if w=='人' and not num and q and s[q-1:q] in '一二': y='り'
                if w=='後' and q and s[q-1:q] in '年月日間': y='ご'
                pv=s[q-1:q] if q else ' '
                if w=='年' and re.match('[ぁ-ん]',pv): y='とし'
                if w=='者' and re.match('[ぁ-んァ-ヶ]',pv): y='もの'
                nx=s[q+len(w):q+len(w)+1]
                if w=='石' and (num or pv in '百千'): y='こく'
                if w=='石' and pv=='万': y='ごく'
                if w=='市': y='いち' if pv in 'の、お' else 'し'
                if w=='元' and nx in '役隊': y='もと'
                if w=='戦': y='たたか' if nx=='い' else 'せん' if KJ.match(pv or ' ') else 'いくさ'
                if w=='後' and s[q:q+3]=='後に「' and pv not in '年月日間': y='のち'
                if w=='物' and pv=='ル': y='もの'
                if w=='清' and s[q:q+7]=='清」を「穢」に': y='きよ'
                if y=='-': q+=len(w); continue
                proper='固有名詞' in pos
                out.append((q,q+len(w),y,2 if proper else 0))
            q+=len(w)
    # もとの文にかっこ書きの読みがある所は、二重にしない
    out.sort()
    for m in re.finditer(r'[(]([ぁ-んー、・ ]+)[)]',s):
        z=[i for i,x in enumerate(out) if x[1]==m.start()]
        if z:
            i=z[0]; del out[i]
            while i and out[i-1][1]==s_start(s,out,i,m.start()): i-=1; del out[i]
    return out
def s_start(s,out,i,e):
    p=e
    while p and re.match('[一-龥々ヶ]',s[p-1]): p-=1
    return next((x[1] for x in reversed(out[:i]) if x[0]>=p),-1)
def regex(L):
    """かなのまざる鍵(前後の文つき)は、ほかの漢字にくっついた所には当てない"""
    J='[一-龥々ヶ]'
    def one(k):
        p=re.escape(k)
        if re.search('[ぁ-ん]',k) or len(k)<2:
            if KJ.match(k[0]): p=f'(?<!{J})'+p
            if KJ.match(k[-1]): p+=f'(?!{J})'
        return p
    return re.compile('|'.join(map(one,sorted(L,key=len,reverse=True))))


def build(d, app, html, root, outer=(), lex=None):
    """kana.js の中身と、文ごとの正しい読み(検査用)を返す。
    文の中で読みが変わる語は、前後の字をふくめた長い鍵にする"""
    S = sentences(d, app, html)
    L = Lex(d, root)
    R = regex(L)
    bad = []
    A = {s: annotate(s, L, R) for s in S}
    R2 = regex(lex) if lex else None  # 別の題材のことも書いてある文
    for s in dict.fromkeys(outer):
        if KJ.search(s) and s not in A:
            S.append(s)
            A[s] = annotate(s, lex, R2)

    def truth(s):  # {位置: (長さ, 読み)}
        o = {}
        for a, b, r, _ in A[s]:
            z = split(s[a:b], r)
            if not z:
                bad.append((s[a:b], r))
                z = [(s[a:b], r)]
            p = a
            for w, y in z:
                if y:
                    o[p] = (len(w), y)
                p += len(w)
        return o

    segs = lambda tr, a, b: tuple((p - a,) + tr[p] for p in sorted(tr) if a <= p and p + tr[p][0] <= b)
    TR = {s: truth(s) for s in S}
    D = collections.defaultdict(collections.Counter)
    for s in S:
        for a, b, _, _ in A[s]:
            D[s[a:b]][segs(TR[s], a, b)] += 1
    KEY = {w: c.most_common(1)[0][0] for w, c in D.items()}
    for line in open(f'{root}/yomi_extra.txt', encoding='utf-8'):  # ことばのボタンで切れて残る字など: 漢字《かんじ》
        if line.strip() and line[0] != '#':
            w, g = '', []
            for t, y in re.findall(r'([^《》]+)(?:《(.+?)》)?', line.strip()):
                m = re.search(r'[一-龥々ヶ]+$', t)
                if y:
                    g.append((len(w) + m.start(), len(m[0]), y))
                w += t
            KEY.setdefault(w, tuple(g))

    def index():
        F = collections.defaultdict(list)
        for k in KEY:
            F[k[0]].append(k)
        for v in F.values():
            v.sort(key=len, reverse=True)
        return F

    def run(s, F):
        o, i = {}, 0
        while i < len(s):
            n = next((n for n in F.get(s[i], ()) if s.startswith(n, i)), None)
            if n:
                for p, l, y in KEY[n]:
                    o[i + p] = (l, y)
            i += len(n) if n else 1
        return o

    for it in range(40):
        F, more = index(), {}
        for s in S:
            t, g = TR[s], run(s, F)
            for p in [p for p in set(t) | set(g) if t.get(p) != g.get(p)]:
                n = (t.get(p) or g.get(p))[0]
                a = max(0, p - (it + 1) // 2 - (0 if p in t else 1))
                b = min(len(s), p + n + it // 2 + 1)
                for q in t:  # ふりがなの途中で切らない
                    if q < a < q + t[q][0]:
                        a = q
                    if q < b < q + t[q][0]:
                        b = q + t[q][0]
                more[s[a:b]] = segs(t, a, b)
        if not more:
            break
        KEY.update(more)
    F = index()
    ng = [s for s in S if run(s, F) != TR[s]]
    if bad or ng:
        raise SystemExit(f'ふりがなを付けられません: 分けられない語 {sorted(set(bad))} 合わない文 {ng[:5]}')

    def enc(k):  # 前の字にふりがなの漢字が続くと、もとの区切りが消えるので、｜で始まりを示す
        o, p = '', 0
        for a, l, y in KEY[k]:
            o += k[p:a] + ('｜' if a and re.match(r'[一-龥々ヶ]', k[a - 1]) else '') + k[a:a + l] + '《' + y + '》'
            p = a + l
        return o + k[p:]

    js = '// ふりがなの辞書: 漢字《かんじ》。tools/furigana.py が作る\nKANA(' + json.dumps('\n'.join(sorted(map(enc, KEY))), ensure_ascii=False) + ');\n'
    return js, {s: sorted((p,) + v for p, v in t.items()) for s, t in TR.items()}
