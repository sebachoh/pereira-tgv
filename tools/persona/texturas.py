import sys,os
from PIL import Image
import numpy as np
AV,PRE=sys.argv[1:3]; os.makedirs('tx',exist_ok=True); D=f'av/{AV}/Textures/{PRE}_'
for p in ('body','head'):
    Image.open(D+p+'_color.tga').convert('RGB').save(f'tx/{PRE}_{p}_color.png')
    Image.open(D+p+'_normal.tga').convert('RGB').resize((1024,1024),3).save(f'tx/{PRE}_{p}_normal.png')
    s=np.asarray(Image.open(D+p+'_specular.tga').convert('L').resize((512,512),3)).astype(float)/255
    print(p,s.mean(),s.max(),np.percentile(s,[5,50,95]))
    r=np.clip((.95 if p=='body' else .8)-s*(.55 if p=='body' else .6),.3,1)
    a=np.zeros((512,512,3),np.uint8); a[...,0]=255; a[...,1]=(r*255); Image.fromarray(a).save(f'tx/{PRE}_{p}_orm.png')
o=Image.open(D+'opacity_color.tga'); print(o.mode,o.size); o.save(f'tx/{PRE}_opacity_color.png')
