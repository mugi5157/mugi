# daihon.txt → script.json。1行 = id<TAB>後ろの間(秒)<TAB>字幕1|字幕2/よみ2|…  （読みが違うときだけ / のあとに書く）
import json,sys
L=[l.rstrip('\n').split('\t') for l in open(sys.argv[1]+'/daihon.txt') if l.strip()]
json.dump([dict(id=i,gap=float(g),c=[(c.split('/')*2)[:2] for c in t.split('|')]) for i,g,t in L],open('script.json','w'),ensure_ascii=False,indent=0)
