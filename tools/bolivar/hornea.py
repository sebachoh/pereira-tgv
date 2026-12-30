"""Esculpe el Bolívar Desnudo y escribe assets/bolivar.bin y bolivar-lejos.bin. Pide numpy, scipy, scikit-image, trimesh, embreex y fast-simplification.
figura.py: caballo, jinete y antorcha por volúmenes; base.py y pliegues.py: los pliegues de abajo; arma.py: el montaje."""
import numpy as np,trimesh,fast_simplification as fs,struct,sys,arma
def normales(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for i in range(3): np.add.at(N,F[:,i],n)
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]
L=arma.todo()
for k,(v,f) in L.items():
    t=v[f];
    if np.einsum('ij,ij->i',t[:,0]-v.mean(0),np.cross(t[:,1]-v.mean(0),t[:,2]-v.mean(0))).sum()<0: L[k]=(v,f[:,::-1])
CU={'caballo':44000,'jinete':62000,'mech':11000,'llama':17000,'f1':10000,'f2':7000,'f3':3500,'f4':9000}
def nivel(L,k,mi=0):
    o={}
    for n,(v,f) in L.items():
        t=int(CU.get(n,CU.get(n[:2],10**9))*k)
        if len(f)>t: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=max(t,60),agg=5)
        o[n]=(np.asarray(v,float),np.asarray(f))
    return o
cerca=nivel(L,1);V,F=arma.junta(cerca)
base=trimesh.Trimesh(V,F,process=False);from trimesh.ray.ray_pyembree import RayMeshIntersector;R=RayMeshIntersector(base)
def oclusion(V,N,ns=72,lar=2.2):
    g=np.random.default_rng(1);A=np.zeros(len(V));S=np.zeros(len(V));O=V+N*.012
    for i in range(ns):
        z=1-2*(i+.5)/ns;a=i*2.39996;d=np.array([np.cos(a)*np.sqrt(1-z*z),np.sin(a)*np.sqrt(1-z*z),z]);c=N@d;m=c>.05
        w=c[m]*(.55+.45*(d[2]*.5+.5));h=np.zeros(m.sum());o=O[m];D=np.broadcast_to(d,o.shape)
        p,ir,_=R.intersects_location(o,D,multiple_hits=False);ds=np.linalg.norm(p-o[ir],axis=1);h[ir]=np.clip(1-ds/lar,0,1)**.6
        A[m]+=w*(1-h);S[m]+=w
    return A/np.maximum(S,1e-6)
def curvatura(V,F,N):
    c=np.zeros(len(V));n=np.zeros(len(V))
    for a,b in ((0,1),(1,2),(2,0)):
        i,j=F[:,a],F[:,b];e=V[j]-V[i];l=np.linalg.norm(e,axis=1)+1e-6;np.add.at(c,i,-(N[i]*e).sum(1)/l);np.add.at(n,i,1);np.add.at(c,j,(N[j]*e).sum(1)/l);np.add.at(n,j,1)
    return c/np.maximum(n,1)
def saca(L,path):
    B=[]
    for n,(v,f) in L.items():
        N=normales(v,f);ao=oclusion(v,N);c=curvatura(v,f,N)
        if n in('proa','puntal','zocalo','lomo') or n.startswith('riel'):   # aristas vivas: caras sueltas
            v=v[f].reshape(-1,3);ao=np.maximum(ao[f].reshape(-1),.5);c=np.zeros(len(v));f=np.arange(len(v)).reshape(-1,3);N=normales(v,f)
        g=1 if n in('caballo','jinete','llama','mech') else 0
        B.append((v,f,N,ao,c,g))
    # bloques de menos de 65.536 vertices
    G=[];cur=[];nv=0
    for b in B:
        if nv+len(b[0])>65000: G.append(cur);cur=[];nv=0
        cur.append(b);nv+=len(b[0])
    G.append(cur);out=struct.pack('<4sI',b'BDP1',len(G));tt=0
    for g in G:
        o=0;fs_=[]
        for b in g: fs_.append(b[1]+o);o+=len(b[0])
        f=np.concatenate(fs_);v,N,ao,c=[np.concatenate([b[i] for b in g]) for i in(0,2,3,4)];q=np.round(v*3000).astype(np.int16);tt+=len(f)
        n8=np.round(N*127).astype(np.int8);a8=np.stack([np.clip(ao*255,0,255),np.clip(128+c*260,0,255)],1).astype(np.uint8)
        d=q.tobytes();d+=b'\0'*(-len(d)%4);e=n8.tobytes();e+=b'\0'*(-len(e)%4);h=a8.tobytes();h+=b'\0'*(-len(h)%4);i=f.astype(np.uint16).tobytes();i+=b'\0'*(-len(i)%4)
        out+=struct.pack('<II',len(v),len(f)*3)+d+e+h+i
    open(path,'wb').write(out);print(path,len(out),'tri',tt,'bloques',len(G));return B
import os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','')
B=saca(cerca,D+'bolivar.bin')
saca(nivel(L,.09),D+'bolivar-lejos.bin')
