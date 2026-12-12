import json, copy, csv, re
from decimal import Decimal, ROUND_HALF_UP
live=json.load(open('/workspace/price-cut-data/live-merged.json'))
new=copy.deepcopy(live); rows=[]; eq200=[]; ge200=0; unparsed=[]
for sheet,t in live['baseSheets'].items():
    for k,v in t.items():
        m=re.fullmatch(r'(\d+)x(\d+)',k)
        if not m: unparsed.append((sheet,k)); continue
        area=int(m.group(1))*int(m.group(2))
        if area==200: eq200.append((sheet,k,v))
        if area>=200: ge200+=1; continue
        nv=int((Decimal(v)*Decimal('0.9')).quantize(Decimal(1),ROUND_HALF_UP))
        new['baseSheets'][sheet][k]=nv; rows.append([sheet,k,area,v,nv,round((nv/v-1)*100,2)])
new['SELL']['baseSheets']=copy.deepcopy(new['baseSheets'])
raised=json.load(open('/workspace/shedpro-price-raise/pricing_config-raised-data.json'))
for k in [k for k in new['SELL']['windows'] if k not in raised['SELL']['windows']]: new['SELL']['windows'].pop(k)  # code defaults / re-derived grid windows, not saved

json.dump(new,open('/workspace/price-cut-data/pricing_config-cut10-base-under200.json','w'),separators=(',',':'))
w=csv.writer(open('/workspace/price-cut-data/price-cut-base-under200.csv','w')); w.writerow(['sheet','size','sqft','current','new','pct']); w.writerows(rows)
print('changed',len(rows),'kept(>=200)',ge200,'unparsed',unparsed,'exactly200',eq200)
import collections; print(collections.Counter(r[0] for r in rows))
print('pct',min(r[5] for r in rows),max(r[5] for r in rows))
# prove nothing else changed
def leaves(n,p=''):
    for k,v in n.items():
        q=p+'.'+k if p else k
        if isinstance(v,dict): yield from leaves(v,q)
        else: yield q,v
a=dict(leaves(live)); b=dict(leaves(new)); d=[q for q in a if a[q]!=b[q]]
print('leaf diffs',len(d),'non-base',[q for q in d if 'baseSheets' not in q])
