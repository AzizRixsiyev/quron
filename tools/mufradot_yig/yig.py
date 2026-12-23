# Qur'on O'rgan uchun muf/*.js: python3 yig.py <www papkasi>
import json,re,sys,os,collections,unicodedata
nf=lambda t:unicodedata.normalize('NFD',t)
from bog import *
sys.path[:0]=['/root/w/b']
W=sys.argv[1];os.makedirs(W+'/muf',exist_ok=True)
A={'نسو':'25-36','عصي':'18-51','مول':'24-61','كود':'22-49','صلي':'14-38','زلزل':'11-19','زيل':'11-33','فأي':'20-68','قنطر':'21-42','كوكب':'22-1','كبكب':'22-1','ردي':'10-26','شفي':'13-32','غيث':'19-40','حمأ':'06-73','سنبل':'12-9','زود':'11-30','هدهد':'26-6','ذبذب':'09-1','صفصف':'14-28','سلسل':'12-63','صرصر':'14-16','قسطس':'21-28','كمم':'22-39','كلو':'22-38','هات':'26-33','هاء':'26-40','عرو':'18-34','غلي':'19-32','كين':'22-54','صبأ':'14-5','رمن':'10-64','سنه':'12-83','أود':'01-65'}
Z=10000 # belgi: so'z shu band ichida tushuntirilgan, bosh so'z emas
for k,v in A.items(): by[k]=[ID[v]+Z]
LM={}
def L(ids,ws):
    for w in ws.split(): LM[nf(w)]=[ID[x] for x in ids.split()]
L('01-24','إِذا إِذ إِذًا');L('01-56','إِنّ أَنّ إِن أَن');L('01-61','أَنَّى');L('02-64','بَل');L('04-16','ثُمّ ثَمّ');L('04-14','ثَمُود');L('03-2','تابُوت');L('03-22','تَوْراة');L('05-66 05-38','جالُوت');L('05-56','جَهَنَّم');L('06-8','حَتَّى');L('08-41','داوُد');L('09-18','ذُو ذا');L('10-85','رُوم');L('12-54','سَقَر');L('12-96','سَوْف');L('12-103','سَيْناء سِينِين');L('16-19','طالُوت');L('18-22','عَدْن');L('18-80','عَن');L('18-94','عِيسَى');L('21-46','يَقْطِين');L('22-36','كَلّا');L('22-39','كَم');L('23-14','لَدَى');L('23-22','لَعَلّ');L('23-43','اللّات');L('23-47','لُوط');L('23-54','لَو لَوْلا');L('23-55','لا');L('24-3','مَتَى');L('24-21','مَرْيَم');L('24-36','مَع');L('24-40','مَكَّة');L('02-60','بَكَّة');L('24-64','ما ماذا');L('25-92','نُوح');L('26-10','هارُوت مارُوت');L('26-11','هارُون');L('26-28','هُنا هُنالِك');L('26-34','هَيْهات');L('27-37','مُوسَى');L('27-76','وَيْ');L('27-77','وَيْل');L('01-73','إِي');L('01-66','أَيْكَة');L('01-28','إِرَم');L('01-51','إِلَى إِلّا أَلا');L('01-52','أَمّا أَم');L('26-20','هَل');L('23-35','لَم لَمّا');L('02-69','بَلَى');L('25-58','نَعَم');L('01-72','أَيّان');L('01-70','أَيْن');L('21-10','قَد');L('23-44','لَيْت');L('12-27','سُندُس إِسْتَبْرَق');L('03-4','تُبَّع');L('02-11','بَدْر');L('23-33','لُقْمان');L('24-50','مَن مِن');L('18-72','عَلَى');L('12-63','سَلْسَبِيل');L('20-23','فِرْعَوْن');L('02-66','إِبْلِيس')
for w in 'إِلّا أَلا أَمّا أَم هَل لَم لَمّا بَلَى نَعَم أَيّان قَد سُندُس إِسْتَبْرَق مَن مِن عَلَى سَلْسَبِيل فِرْعَوْن إِبْلِيس بَدْر تُبَّع ذا'.split(): LM[nf(w)]=[x+Z for x in LM[nf(w)]]
# bir ildizga bir nechta band: so'z shakliga qarab tartib
P=[('أخذ','تخذ|اتّخ|اتَّخ','03-8'),('أنس','^ناس','25-94'),('نمل','أنمل|أنامل','01-60'),('نمل','نمل','25-87'),('أول','^ال$|^ءال','01-67'),('أول','.','01-68'),('وتر','تتر','03-5'),('وتر','.','27-6'),('ورث','تراث','03-10'),('ورث','.','27-23'),('وقي','تق|اتق','03-17'),('وقي','.','27-63'),('وكأ','تكأ|متك','03-18'),('وكأ','.','27-68'),('صرط','.','14-20'),('سطر','.','12-42'),('سنو','^سنا$','12-82'),('سنو','.','12-83'),('شطن','.','13-22'),('عين','^معين','24-38')]
used=collections.Counter()
def pick(k):
    out=[]
    for r,l,tag,feat,sf in words.get(k,[]):
        if r in by:
            c=list(by[r])
            if l and st(l)=='ملك' and 'مَلَك' in l and r in('ملك','ألك','لأك'): c=[ID['01-48']]+c
            if len(c)>1:
                t=st(l or sf)
                for R_,p,i in P:
                    if R_==r and re.search(p,t): c.remove(ID[i]);c.insert(0,ID[i]);break
            out+=c
        elif not r and l and nf(l) in LM and 'PREF' not in feat: out+=LM[nf(l)]
        elif not r and tag=='N' and sf.startswith('نَحْنُ'): out.append(ID['25-19'])
    o=[]
    for x in out:
        if x not in o and x%Z not in [y%Z for y in o]:o.append(x)
    return tuple(o[:3])
combos={():0};V=collections.defaultdict(dict)
b36=lambda n:'' if n==0 else (lambda f:f(f,n))(lambda f,n:(f(f,n//36) if n>=36 else '')+'0123456789abcdefghijklmnopqrstuvwxyz'[n%36])
for k in sorted(words):
    c=pick(k)
    if c not in combos: combos[c]=len(combos)
    for x in c: used[x%Z]+=1
    V[k[0]].setdefault(k[1],[]).append(b36(combos[c]))
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
wv='|'.join(';'.join(','.join(V[s][a]) for a in sorted(V[s])) for s in range(1,115))
E=[[e['i'],e['ar'],e['l'],e['g'],e['k'],e.get('r','')] for e in X]
import prep,check
from sayt import uz
open(W+'/muf/list.js','w').write('window.MUF={E:'+J(E)+',C:'+J([list(c) for c in combos])+',W:'+J(wv)+',H:'+J([[uz(a),b] for a,b in prep.LET])+',S:'+J([uz(x) for x in check.SN])+'};\n')
sq=lambda o:J(o).replace('<bdi lang=\\"ar\\" class=\\"ar\\">','\ue000').replace('</bdi>','\ue001').replace('<span class=\\"ref\\">','\ue002').replace('</span>','\ue003')
for n in range(29):
    h=json.load(open(f'/home/user/mufradot/data/harf-{n:02d}.json'))
    open(W+f'/muf/h{n:02d}.js','w').write(f'MUF_H({n},{sq(h)});\n')
n=len(words);z=sum(1 for k in words if pick(k))
print('bog\'langan',z,n,round(z/n*100,1),'bandlar',len(used),'combos',len(combos),'ulanmagan band',len(E)-len(used))
print('hajm',sum(os.path.getsize(W+'/muf/'+f) for f in os.listdir(W+'/muf'))//1024,'KB; list',os.path.getsize(W+'/muf/list.js')//1024)
mis=collections.Counter()
for k in words:
    if not pick(k):
        for x in words[k]:
            if x[0] or (x[1] and 'PREF' not in x[3]): mis[(x[0],x[1])]+=1
print(mis.most_common(40))
