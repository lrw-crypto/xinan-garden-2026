"""把招牌與標題用到的字，從思源宋體（Noto Serif TC Black，SIL 開放字型授權）取出來，做成一個很小的字型檔。
標題換字時，把新的字加進 TEXT 再重跑：
  npm pack @fontsource/noto-serif-tc && tar xzf fontsource-noto-serif-tc-*.tgz
  python3 tools/build-font.py package        # 需要 fonttools、brotli
"""
import io,json,re,sys
from fontTools import merge,subset
from fontTools.ttLib import TTFont
TEXT='輔導寺'+'靜籤願'+'歡迎來到'+'小院漫遊指南'+'心願祈福樹暖心求籤靜心修行排隊補運完成數學上神解惑'+'掃描進入輔導寺'+'青松伴梅樹輕鬆沒事'
src=sys.argv[1];want=set(TEXT);parts=[]
for key,ranges in json.load(open(src+'/unicode.json')).items():
    codes=set()
    for r in ranges.split(','):
        a,_,b=r.strip()[2:].partition('-');codes|=set(range(int(a,16),int(b or a,16)+1))
    hit={c for c in want if ord(c) in codes}
    if not hit:continue
    want-=hit;f=TTFont(f'{src}/files/noto-serif-tc-{re.sub(r"[^0-9a-z-]","",key)}-900-normal.woff2')
    o=subset.Options();o.layout_features=[];o.hinting=False;o.name_IDs=[0,1,2,13,14];o.notdef_outline=True
    s=subset.Subsetter(o);s.populate(text=''.join(hit));s.subset(f);f.flavor=None;b=io.BytesIO();f.save(b);b.seek(0);parts.append(b)
assert not want,'字型裡沒有這些字：'+''.join(want)
f=merge.Merger().merge(parts) if len(parts)>1 else TTFont(parts[0])
f.flavor='woff2';f.save('src/fonts/garden-serif.woff2')
print(len(set(TEXT)),'個字，來自',len(parts),'個切片')
