import numpy as np
from scipy.interpolate import RectBivariateSpline,CubicSpline
V=np.array
def lamina(G,nu,nv,gr,nr,am,sent='v',s=1,fase=0,bulto=0):
    """hoja de bronce plegada. G[u][v]: puntos de control. gr: grueso. nr pliegues de fondo am que corren a lo largo de u (sent v) o de v (sent u)"""
    G=np.array(G,float);G[...,1]*=s;a,b=G.shape[:2];U=np.linspace(0,1,a);W=np.linspace(0,1,b);u=np.linspace(0,1,nu);v=np.linspace(0,1,nv)
    P=np.stack([RectBivariateSpline(U,W,G[...,i],kx=min(3,a-1),ky=min(3,b-1))(u,v) for i in range(3)],-1)
    N=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1));N/=np.maximum(np.linalg.norm(N,axis=2),1e-9)[...,None]
    X,Y=np.meshgrid(u,v,indexing='ij');A,B=(Y,X) if sent=='v' else (X,Y)
    # cada pliegue ondea, nace y muere: la fase se deforma despacio
    f=A*nr+.42*np.sin(A*7.3+fase)+fase+.5*np.sin(B*6.1+A*5+fase)+.2*np.sin(B*11.7-A*9+2*fase)+.05*np.sin(B*23+A*17)
    t=f-np.floor(f);h=np.sin(np.pi*t)**.55*(1-.35*t)            # lomo redondo y valle estrecho
    h+=.35*np.sin(np.pi*((f*2.0+.3*np.sin(B*9))%1))**2
    amp=am*(.55+.45*np.sin(B*np.pi)**.5)*(.8+.35*np.sin(A*11+fase)*np.sin(B*7))
    o=(h-.5)*amp+bulto*np.sin(np.pi*X)*np.sin(np.pi*Y)
    bo=np.minimum(np.minimum(X,1-X)*nu/3,np.minimum(Y,1-Y)*nv/3).clip(0,1);g=gr*(.35+.65*np.sqrt(bo))
    P1=P+N*(o+g/2)[...,None];P2=P+N*(o*.8-g/2)[...,None]
    n=nu*nv;I=np.arange(n).reshape(nu,nv);q=lambda a,b,c,d:np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)])
    F=[q(I[:-1,:-1],I[1:,:-1],I[1:,1:],I[:-1,1:]),q(I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1])+n]
    R=np.concatenate([I[:-1,0],I[-1,:-1],I[:0:-1,-1],I[0,:0:-1]]);S=np.roll(R,-1);F.append(q(S,R,R+n,S+n))
    F=np.concatenate(F);
    if s<0:F=F[:,::-1]
    return np.concatenate([P1.reshape(-1,3),P2.reshape(-1,3)]),F
def prisma(A,B,n=14,re=0.0):
    """macho entre dos contornos de igual numero de puntos"""
    A=np.array(A,float);B=np.array(B,float);m=len(A);t=np.linspace(0,1,n)[:,None,None];P=(A[None]*(1-t)+B[None]*t);I=np.arange(n*m).reshape(n,m);J=np.roll(I,-1,1)
    a,b,c,d=I[:-1],J[:-1],J[1:],I[1:];F=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)]);cap=[[0,k+1,k] for k in range(1,m-1)]+[[(n-1)*m,(n-1)*m+k,(n-1)*m+k+1] for k in range(1,m-1)]
    return P.reshape(-1,3),np.concatenate([F,cap])
