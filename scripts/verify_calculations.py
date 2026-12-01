"""Independent CSV reference values for comparison with rendered charts."""
import csv,json,statistics,datetime
from pathlib import Path
rows=list(csv.DictReader(open(Path(__file__).resolve().parents[1]/'data/college_town_home_sales.csv')))
for r in rows:
 r['city']+=', '+r['state'];r['price']=int(r['sale_price']);r['dom']=(datetime.date.fromisoformat(r['contract_date'])-datetime.date.fromisoformat(r['list_date'])).days if r['contract_date'] and r['list_date'] else None
valid=[r for r in rows if 10000<=r['price']<=5000000]
cities=sorted({r['city'] for r in rows});campuses=sorted({r['university'] for r in rows})
def med(a):return statistics.median(a) if a else None
def group(source,key,names,fn):return {name:fn([r for r in source if r[key]==name]) for name in names}
city=lambda source:group(source,'city',cities,lambda a:med([r['price'] for r in a]))
means=lambda source:group(source,'city',cities,lambda a:statistics.mean(r['price'] for r in a))
a,b=means(rows),means(valid)
rank=lambda values,v:1+sum(x>v for x in values.values())
result={'Q1':city(valid),'Q2median':city(rows),'Q2mean':a,'Q3':{c:rank(b,b[c])-rank(a,a[c]) for c in cities},'Q4':group(valid,'university',campuses,lambda a:(med([r['price'] for r in a if r['sale_date'].startswith('2025')])/med([r['price'] for r in a if r['sale_date'].startswith('2024')])-1)*100),'Q5':group([r for r in valid if r['dom'] is not None],'university',campuses,lambda a:med([r['dom'] for r in a])),'Q6':group([r for r in valid if r['tax_annual_amount'] and 0<float(r['tax_annual_amount'])<.1*r['price']],'university',campuses,lambda a:100*sum(float(r['tax_annual_amount']) for r in a)/sum(r['price'] for r in a))}
result['Q7']=city([r for r in valid if int(r['beds'])==3])
result['Q8']=group([r for r in valid if 200000<=r['price']<=500000 and r['dom'] is not None],'city',cities,lambda a:med([r['dom'] for r in a]))
result['Q9']={datetime.date(2025,m,1).strftime('%b'):sum(r['city']=='Champaign, IL' and r['sale_date'].startswith(f'2025-{m:02}') for r in rows) for m in range(1,13)}
sample=[r for r in valid if r['university']=='University of Illinois Urbana-Champaign' and r['price']<=400000 and int(r['beds'])>=3]
result['Q10']={'University of Illinois Urbana-Champaign':med([float(r['miles_to_campus']) for r in sample])};result['Q10count']=len(sample)
print(json.dumps(result))
