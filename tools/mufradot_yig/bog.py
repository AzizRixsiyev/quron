# So'z joyi -> Mufradot bandlari (morph.txt bo'yicha aniq)
import json,re,collections,sys
M='/mnt/project-files/mufradot/manba/morph.txt'
X=json.load(open('/home/user/mufradot/data/royxat.json'))
st=lambda t:re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]','',t.replace('ٱ','ا').replace('آ','ا')).strip()
by=collections.defaultdict(list)
for i,e in enumerate(X):
    if e.get('r'): by[e['r']].append(i)
less={e['ar']:i for i,e in enumerate(X) if not e.get('r')}
ID={e['i']:i for i,e in enumerate(X)}
words=collections.defaultdict(list) # loc->[(root,lem,tag,feat)]
for l in open(M,encoding='utf8'):
    p=l.rstrip('\n').split('\t')
    if len(p)<4: continue
    s,a,w,_=map(int,p[0].split(':'))
    r=re.search(r'ROOT:([^|]+)',p[3]);m=re.search(r'LEM:([^|]+)',p[3])
    words[(s,a,w)].append((r and r.group(1),m and m.group(1),p[2],p[3],p[1]))
if __name__=='__main__':
    nr=collections.Counter();n=ok=0;lem=collections.Counter()
    for k,v in words.items():
        n+=1
        h=[x for x in v if x[0] in by]
        if h: ok+=1;continue
        rs=[x[0] for x in v if x[0]]
        if rs: nr[rs[0]+' '+v[-1][1] if v[-1][1] else rs[0]]+=1
        for x in v:
            if not x[0] and x[1] and 'PREF' not in x[3] and 'SUFF' not in x[3]: lem[x[1]]+=1
    print(n,ok,len(nr),sum(nr.values()),nr.most_common(60))
    print(lem.most_common(160))
