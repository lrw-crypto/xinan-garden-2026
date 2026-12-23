"""把造型表（reference/sheets/）去背、切成正面、背面、側面、坐姿，輸出遊戲用的圖、登入畫面的小圖與 src/figures.json。
用法：python3 tools/build-figures.py .（需要 opencv-python、numpy、Pillow）"""
import cv2,numpy as np,json,os
from PIL import Image
import sys;R=(sys.argv[1] if len(sys.argv)>1 else '.')+'/';S=R+'reference/sheets/';O=R+'public/art/figures/';os.makedirs(O,exist_ok=True)
names=['boyg','crew','long','longg','pony','cat','bunny','shiba','bear','frog','yfrog']
code={'boyg':'short','crew':'crew','long':'long','longg':'longg','pony':'pony','cat':'cat','bunny':'bunny','shiba':'shiba','bear':'teddy','frog':'frog','yfrog':'yfrog'}
PAN={'sit':(545,1095),'front':(1100,1590),'back':(1595,2085),'side':(2095,2576)}
# 徽章在造型表上的位置：中心 x、y 與範圍（正面、坐姿、側面），範圍不含藍色袖子；側面的徽章很淡，整塊補色
EMBLEM=[(1391,616,37,40,False),(870,725,34,36,False),(2251,619,27,45,True)]
# 坐姿的鞋子與褲管下緣（每張表的姿勢相同）：線以外是地上的影子
SHOES=np.array([(80,0),(85,60),(105,112),(140,145),(200,181),(246,198),(239,225),(237,265),(242,322),(261,377),(295,411),(322,417),(347,408),(372,394),(412,382),(440,364),(490,347),(512,326),(545,314),(572,304),(600,314),(640,319),(668,313),(684,301),(712,308),(738,314),(752,332),(782,351),(822,361),(852,377),(884,390),(916,393),(941,389),(957,376),(969,330),(976,262),(973,208),(968,194),(1000,186),(1045,169),(1090,146),(1125,112),(1150,0)])/2.4+(560,940)
SC=.5
def hollows(im):
    """被人物圍起來的白底：兩腿之間、手臂下方、尾巴旁邊。鞋子上的反光面積小又在最下面，不算。"""
    k,lab,st,_=cv2.connectedComponentsWithStats((im.min(2)>=247).astype(np.uint8),connectivity=4)
    keep=[i for i in range(1,k) if st[i,4]>=200 and st[i,1]>780 and st[i,1]+st[i,3]<1330]
    return cv2.dilate(np.isin(lab,keep).astype(np.uint8)*255,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3)))>0
def peel(src,m):
    """輪廓外圍常黏著一圈沒去乾淨的白底：比內側顏色亮很多的白色像素不算人物（白衣服、白鞋內外一樣白，不受影響）。"""
    core=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(21,21)));on=core>0
    _,lab=cv2.distanceTransformWithLabels(255-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    lut=np.zeros(lab.max()+1,int);mn=src.min(2).astype(int);sat=src.max(2).astype(int)-mn;lut[lab[on]]=mn[on]
    rim=(m>0)&(cv2.distanceTransform(m,cv2.DIST_L2,5)<=9);m=m.copy();m[rim&(mn>218)&(sat<30)&(mn-lut[lab]>24)]=0
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)));k,lab,st,_=cv2.connectedComponentsWithStats(m);return np.where(lab==1+np.argmax(st[1:,4]),255,0).astype(np.uint8)
def wipe(im,fg):
    """抹掉胸口的徽章：找出衣服上那一圈有顏色的點，用周圍的衣服顏色平滑補滿（不碰到袖子，也不混進背景的白）。"""
    out=im.copy();h,w=im.shape[:2];yy,xx=np.mgrid[0:h,0:w]
    for cx,cy,rx,ry,whole in EMBLEM:
        hole=((xx-cx)/rx)**2+((yy-cy)/ry)**2<=1
        if not whole:
            f=cv2.GaussianBlur(im,(3,3),0).astype(int);ys,xs=np.where(hole&((f.max(2)-f.min(2)>16)|(f.min(2)<196)))
            if not len(xs):continue
            ax,ay=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2;hole=((xx-ax)/((xs.max()-xs.min())/2+5))**2+((yy-ay)/((ys.max()-ys.min())/2+5))**2<=1
        x0,x1,y0,y1=cx-90,cx+90,cy-100,cy+100;hm=hole[y0:y1,x0:x1];on=(cv2.erode(fg[y0:y1,x0:x1].astype(np.uint8),np.ones((5,5),np.uint8))>0)
        # 藍色袖子不參與補色
        box=out[y0:y1,x0:x1].astype(np.float32);cloth=on&~hm&(box.max(2)-box.min(2)<40);k=(cloth*1.).astype(np.float32);fill=box*k[...,None]
        for r in (9,17,33,65,99):
            num=cv2.blur(fill,(r,r));den=cv2.blur(k,(r,r));new=(k==0)&(den>1e-4)&hm;fill[new]=num[new]/den[new][:,None];k[new]=1
        for _ in range(400):
            a=cv2.blur(fill*k[...,None],(7,7));b=cv2.blur(k,(7,7));fill[hm]=(a/np.maximum(b,1e-4)[...,None])[hm]
        fill[hm]+=np.random.default_rng(1).normal(0,.8,fill[hm].shape);res=out[y0:y1,x0:x1];res[hm]=np.clip(fill[hm],0,255)
    return out
def clean_edge(src,m):
    """造型表是白底，去背後邊緣會殘留一圈白；把邊緣幾個像素換成內側最近的顏色。太細的地方（鏡架、髮絲）維持原樣。"""
    core=cv2.erode(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    dist,lab=cv2.distanceTransformWithLabels(255-core,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    lut=np.zeros((lab.max()+1,3),np.uint8);on=core>0;lut[lab[on]]=src[on]
    out=src.copy();near=(~on)&(dist<=9);out[near]=lut[lab[near]];return out
# 站姿的鞋子輪廓（每張表相同）：白鞋和白底、地上的影子顏色太接近，直接照著描
FEET={'front':[[(1224,1110),(1226,1122),(1229,1131),(1238,1138),(1238,1146),(1230,1153),(1222,1161),(1213,1172),(1205,1184),(1195,1195),(1187,1205),(1181,1215),(1177,1227),(1177,1240),(1180,1247),(1200,1250),(1235,1252),(1262,1251),(1280,1248),(1300,1243),(1322,1237),(1326,1231),(1326,1214),(1325,1200),(1323,1180),(1320,1165),(1313,1155),(1311,1150),(1311,1137),(1318,1130),(1320,1118),(1322,1108)],
 [(1356,1108),(1357,1118),(1358,1130),(1366,1136),(1368,1140),(1368,1158),(1361,1170),(1358,1185),(1357,1200),(1356,1214),(1355,1225),(1356,1233),(1361,1238),(1371,1244),(1380,1250),(1395,1253),(1420,1254),(1460,1253),(1476,1251),(1481,1246),(1482,1232),(1480,1224),(1475,1210),(1468,1199),(1460,1186),(1455,1172),(1449,1162),(1443,1155),(1442,1150),(1442,1138),(1449,1131),(1451,1118),(1453,1108)]],
'back':[[(1720,1116),(1721,1130),(1724,1139),(1733,1143),(1733,1155),(1724,1162),(1720,1172),(1712,1184),(1703,1193),(1698,1205),(1695,1216),(1692,1226),(1692,1237),(1697,1241),(1712,1245),(1730,1250),(1750,1254),(1775,1255),(1800,1254),(1813,1252),(1818,1247),(1819,1236),(1818,1222),(1818,1205),(1816,1194),(1814,1182),(1810,1173),(1805,1168),(1805,1145),(1812,1139),(1815,1128),(1816,1116)],
 [(1851,1116),(1852,1130),(1855,1137),(1862,1141),(1862,1168),(1855,1175),(1852,1185),(1850,1195),(1849,1210),(1849,1225),(1848,1238),(1850,1248),(1855,1252),(1875,1254),(1905,1255),(1925,1254),(1945,1250),(1965,1245),(1980,1241),(1984,1236),(1985,1227),(1983,1215),(1980,1203),(1975,1194),(1965,1184),(1955,1172),(1947,1160),(1937,1152),(1936,1141),(1943,1138),(1946,1128),(1947,1116)]],
'side':[[(2287,1116),(2288,1130),(2289,1137),(2285,1141),(2280,1150),(2270,1153),(2262,1159),(2250,1165),(2240,1169),(2235,1174),(2222,1177),(2212,1181),(2206,1187),(2202,1197),(2193,1205),(2188,1214),(2184,1226),(2183,1240),(2186,1247),(2200,1252),(2225,1255),(2250,1256),(2290,1255),(2340,1253),(2380,1252),(2392,1249),(2397,1243),(2398,1230),(2397,1215),(2397,1200),(2395,1185),(2392,1172),(2388,1158),(2384,1150),(2376,1148),(2376,1140),(2380,1137),(2383,1128),(2384,1116)]]}
def trace(shape,polys):
    m=np.zeros(shape,np.uint8);[cv2.fillPoly(m,[np.round(np.array(p)).astype(np.int32)],255) for p in polys];return m
def bgmask(im):
    r,g,b=[im[:,:,i].astype(int) for i in (2,1,0)];mn=np.minimum(np.minimum(r,g),b);mx=np.maximum(np.maximum(r,g),b)
    white=mn>=246
    shadow=(b-r>=4)&(mn>=170)&(mx-mn<=62)&(b>=g)&(g>=r-2)
    h,w=mn.shape;yy,xx=np.mgrid[0:h,0:w]
    shadow&=(yy>1090)|((yy>930)&(xx<1100))
    cand=(white|shadow).astype(np.uint8)
    n,lab=cv2.connectedComponents(cand,connectivity=4)
    edge=set(lab[0])|set(lab[-1])|set(lab[:,0])|set(lab[:,-1]);edge.discard(0)
    return np.isin(lab,list(edge))
M={n:cv2.imread(S+n+'.jpg') for n in names};F={n:~bgmask(M[n]) for n in names}
vote=sum(F[n].astype(int) for n in names)>=6
meta={};ref=None
for n in names:
    im=M[n];fg=F[n].copy();fg[1125:]=vote[1125:];fg[1064:1125,1100:2085]=vote[1064:1125,1100:2085];fg[940:,:1100]=vote[940:,:1100]
    light=(im.min(2)>200)&((im.max(2).astype(int)-im.min(2))<40)
    yy,xx=np.mgrid[0:fg.shape[0],0:fg.shape[1]]
    kill=light&(((xx>972)&(xx<1100)&(yy>1000))|((xx<648)&(xx>500)&(yy>1035))|((xx>=1100)&(xx<1166)&(yy>950))|((xx>=1100)&(xx<1192)&(yy>950)&(yy<1120))|((yy>1262)))
    fg[kill]=False
    fg=cv2.morphologyEx(fg.astype(np.uint8)*255,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    hollow=hollows(im);tail=bgmask(im);hollow[:1000,2400:]|=tail[:1000,2400:];im=wipe(im,F[n]);meta[code[n]]={}
    for pose,(x0,x1) in PAN.items():
        m=np.zeros_like(fg);m[:1300,x0:x1]=fg[:1300,x0:x1]
        k,lab,st,_=cv2.connectedComponentsWithStats(m);big=1+np.argmax(st[1:,4]);m=np.where(lab==big,255,0).astype(np.uint8)
        ff=m.copy();cv2.floodFill(ff,np.zeros((m.shape[0]+2,m.shape[1]+2),np.uint8),(0,0),255);m|=cv2.bitwise_not(ff);m[hollow]=0
        src=im;m=peel(src,m);feet=trace(m.shape,FEET.get(pose,[SHOES]))
        if pose=='sit':m[942:][feet[942:]==0]=0;m[1006:]=feet[1006:]
        else:m[1138:]=feet[1138:]
        # 造型表把馬尾裁在圖的右緣：把直直的切口修成弧線
        cut=np.where(m[:,-2]>0)[0]
        if len(cut)>20:
            for y in range(max(0,cut[0]-90),cut[-1]+90):t=2*(y-cut[0])/(cut[-1]-cut[0])-1;m[y,int(im.shape[1]-2-44*abs(t)**2):]=0
        a=cv2.GaussianBlur(m,(5,5),0);ys,xs=np.where(a>40);bx0,bx1,by0,by1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4
        src=clean_edge(src,m);rgba=cv2.cvtColor(src,cv2.COLOR_BGR2RGBA);rgba[:,:,3]=a;crop=rgba[by0:by1,bx0:bx1];H,W=crop.shape[:2]
        Image.fromarray(crop).resize((round(W*SC),round(H*SC)),Image.LANCZOS).save(f'{O}{code[n]}-{pose}.webp',quality=88,method=6)
        if pose=='front':t=Image.fromarray(crop);t.resize((round(W*264/H),264),Image.LANCZOS).save(f'{O}{code[n]}-thumb.webp',quality=80,method=6)
        d={'w':W,'h':H}
        hard=m>127
        if pose in('front','back'):
            cy=885;row=np.where(hard[1000,x0:x1])[0]+x0;gaps=np.where(np.diff(row)>6)[0]
            mid=(row[gaps[0]]+row[gaps[0]+1])/2 if len(gaps) else (row.min()+row.max())/2
            d['legs']={'cut':round((cy-by0)/H,4),'split':round((mid-bx0)/W,4),'l':round(((row.min()+mid)/2-bx0)/W,4),'r':round(((mid+row.max())/2-bx0)/W,4)}
        if pose=='side':
            row=np.where(hard[1050,x0:x1])[0]+x0;d['legs']={'cut':round((885-by0)/H,4),'pivot':round(((row.min()+row.max())/2-bx0)/W,4)}
        meta[code[n]][pose]=d
        if n=='boyg' and pose=='front':ref=H
out={'ref':ref,'styles':meta}
json.dump(out,open(R+'src/figures.json','w'),separators=(',',':'))
print('ref',ref,json.dumps(meta['short']),json.dumps(meta['cat']['side']))
