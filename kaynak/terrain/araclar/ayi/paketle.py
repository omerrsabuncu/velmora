import sys,json,math,glob,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
from hareket import CLIPS
PRE,TUR,ZONE,GAIT,STRIDE,OZEL,OLUM,KAL=sys.argv[1:9];TILE,WORLD,EL=336,2.75,40;V='/home/claude/koru/Velmora/'
def boya(a):
    # Kürkün kendi rengi korunur: biraz keskinlik ve karşıtlık, kenarda ince koyu çizgi.
    f=a.astype(float);al=f[...,3];c=f[...,:3];g=np.stack([nd.gaussian_filter(c[...,k]*al/255,1.1)/np.maximum(nd.gaussian_filter(al/255,1.1),.05) for k in range(3)],2)
    c=c+(c-g)*.75;c=(np.clip(c,0,255)/255)**1.04*255;c=(c-70)*1.2+66;m=c.mean(2,keepdims=True);c=m+(c-m)*1.12
    ic=nd.gaussian_filter((al>128).astype(float),1.5);k=np.clip((ic-.45)/.5,0,1)[...,None];c=c*(.52+.48*k)
    dis=np.clip(nd.gaussian_filter(nd.maximum_filter(al,3),.6),0,255);o=np.zeros_like(f);w=al/255;o[...,3]=np.maximum(al,dis*.62);o[...,:3]=(c*w[...,None]+np.array([13,11,10])*(1-w[...,None]))
    return np.clip(o,0,255).astype(np.uint8)
cells={};r=0
for c,n in CLIPS.items():cells[c]=[r,n];r+=n
sheets={};TURN=('idle','walk')
for c,n in CLIPS.items():
    items=[]
    for i in range(n):
        for d in ([k//4 if k%4==0 else k/4 for k in range(32)] if c in TURN else range(8)):
            im=Image.open(f'kare_pc/{c}_{i:02d}_{d}.webp').convert('RGBa');ust=round((im.height-TILE)*288/TILE);a=np.array(im.resize((288,288+ust),Image.LANCZOS).convert('RGBA'));a=boya(a);a[a[...,3]<6]=0;ys,xs=np.where(a[...,3]>0);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
            if min(x0,y0,288-x1,288+ust-y1)<1:print('taşma',c,i,d)
            items.append((a[y0:y1,x0:x1],x0,y0-ust))
    W=2400 if c!='walk' else 4800;x=y=h=3;h=0;pos=[None]*len(items)
    for k in sorted(range(len(items)),key=lambda k:-items[k][0].shape[0]):
        a=items[k][0]
        if x+a.shape[1]+3>W:x=3;y+=h+3;h=0
        pos[k]=(x,y);x+=a.shape[1]+3;h=max(h,a.shape[0])
    A=np.zeros((y+h+3,W,4),np.uint8);co=[]
    for (a,ox,oy),(px,py) in zip(items,pos):A[py:py+a.shape[0],px:px+a.shape[1]]=a;co.append([int(v) for v in(px,py,a.shape[1],a.shape[0],ox,oy)])
    Image.fromarray(A).save(f'{V}art/{PRE}_{c}.webp',quality=76 if c in TURN else 86,method=6);sheets[c]={'w':W,'h':A.shape[0],'coords':co};print(c,A.shape,os.path.getsize(f'{V}art/{PRE}_{c}.webp')//1024,'KB')
# gölge: güneş solda önde; sağa ve hafif arkaya düşer. İlk 8 sütun gölge, sonraki 8 temas.
S=56;Q=4;G=np.zeros((r*S,32*S,4),np.uint8);G[...,:3]=[3,6,14]
for c,n in CLIPS.items():
    for i in range(n):
        v=np.load(f'kare_pc/v_{c}_{i:02d}.npy')
        for d in range(16):
            a=math.radians((d/2-2)*45);X=v[:,0]*math.cos(a)+v[:,1]*math.sin(a);Y=-v[:,0]*math.sin(a)+v[:,1]*math.cos(a);Zz=np.maximum(v[:,2],0)
            for col,(px,py,w) in ((d,(X+Zz*.56,-Y-Zz*.30/.64,None)),(d+16,(X,-Y,np.clip(1-Zz/.16,0,1)+.12*(Zz<.7)))):
                u=(px/WORLD+.5)*S*Q;t=(py*math.sin(math.radians(EL))/WORLD+.5+.26/WORLD)*S*Q
                ok=(u>=0)&(u<S*Q-1)&(t>=0)&(t<S*Q-1);m=np.zeros((S*Q,S*Q));
                if w is None:m[t[ok].astype(int),u[ok].astype(int)]=1;m=nd.binary_closing(m,iterations=4,border_value=0).astype(float)
                else:np.maximum.at(m,(t[ok].astype(int),u[ok].astype(int)),w[ok]);m=nd.grey_closing(m,9)
                m=nd.gaussian_filter(m,2.2).reshape(S,Q,S,Q).mean((1,3));y0=(cells[c][0]+i)*S;G[y0:y0+S,col*S:col*S+S,3]=np.clip(m*(190 if w is None else 150),0,255)
Image.fromarray(G).save(f'{V}art/{PRE}_shade.webp',quality=88,method=6)
json.dump({'prefix':PRE,'species':TUR,'zone':int(ZONE),'gait':GAIT,'stride':float(STRIDE),'world':WORLD,'special':OZEL,'dying':float(OLUM),'linger':float(KAL),'turns':{k:32 for k in TURN},'cells':cells,'sheets':sheets},open(f'{V}canli/{PRE}.json','w'),separators=(',',':'))
