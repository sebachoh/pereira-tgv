import numpy as np
from skimage.measure import marching_cubes
class Vol:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,float);s.h=h;s.n=(np.ceil((np.array(hi)-s.lo)/h).astype(int)+1)
        s.d=np.full(s.n,.25,np.float32)
    def caja(s,lo,hi):
        a=np.clip(np.floor((np.array(lo)-s.lo)/s.h).astype(int),0,s.n);b=np.clip(np.ceil((np.array(hi)-s.lo)/s.h).astype(int)+1,0,s.n)
        if (b<=a).any(): return None
        sl=tuple(slice(i,j) for i,j in zip(a,b))
        X,Y,Z=np.meshgrid(*[s.lo[i]+s.h*np.arange(a[i],b[i],dtype=np.float32) for i in range(3)],indexing='ij',sparse=True)
        return sl,X,Y,Z
    def op(s,lo,hi,f,k,modo='u'):
        m=k+.03;q=s.caja(np.array(lo)-m,np.array(hi)+m)
        if q is None:return
        sl,X,Y,Z=q;e=f(X,Y,Z).astype(np.float32);d=s.d[sl]
        if modo=='u': h=np.maximum(k-np.abs(d-e),0)/max(k,1e-6);s.d[sl]=np.minimum(d,e)-h*h*k*.25
        elif modo=='r': e=-e;h=np.maximum(k-np.abs(d-e),0)/max(k,1e-6);s.d[sl]=np.maximum(d,e)+h*h*k*.25
        elif modo=='g': # surco: hunde a lo largo de la primitiva
            s.d[sl]=d+k*np.exp(-np.maximum(e,0)**2/(2*(.45*k+.004)**2))
    def cono(s,a,b,ra,rb,k=.05,modo='u',ach=None):
        """tronco redondeado de a a b; ach=(dir,f): aplasta en esa direccion"""
        a=np.array(a,float);b=np.array(b,float);R=max(ra,rb)
        def f(X,Y,Z):
            ba=b-a;l2=ba@ba;px,py,pz=X-a[0],Y-a[1],Z-a[2];t=np.clip((px*ba[0]+py*ba[1]+pz*ba[2])/max(l2,1e-9),0,1)
            qx,qy,qz=px-ba[0]*t,py-ba[1]*t,pz-ba[2]*t;r=ra+(rb-ra)*t
            if ach is None: return np.sqrt(qx*qx+qy*qy+qz*qz)-r
            n=np.array(ach[0],float);n/=np.linalg.norm(n);w=qx*n[0]+qy*n[1]+qz*n[2];g=(1/ach[1]**2-1)
            return (np.sqrt(qx*qx+qy*qy+qz*qz+w*w*g)-r)*(ach[1] if ach[1]<1 else 1)
        e=R*(max(1,ach[1]) if ach else 1)
        s.op(np.minimum(a,b)-e,np.maximum(a,b)+e,f,k,modo)
    def tira(s,P,R,k=.04,modo='u',ach=None,kk=None):
        for i in range(len(P)-1): s.cono(P[i],P[i+1],R[i],R[i+1],k if (i==0 or kk is None) else kk,modo,ach)
    def pega(s,P,n=0,paso=.03):
        """afina la linea y la lleva a la superficie, siguiendo el gradiente"""
        from scipy.interpolate import CubicSpline
        from scipy.ndimage import map_coordinates as mc
        P=np.array(P,float);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];n=n or max(4,int(l[-1]/paso)+1)
        P=CubicSpline(l,P)(np.linspace(0,l[-1],n)) if len(P)>2 else P[0]+(P[-1]-P[0])*np.linspace(0,1,n)[:,None]
        lo=np.array(s.lo,float);h=s.h;f=lambda q:mc(s.d,((q-lo)/h).T,order=1,mode='nearest')
        for _ in range(14):
            e=np.eye(3)*h*1.5;g=np.stack([f(P+e[i])-f(P-e[i]) for i in range(3)],1);g/=np.linalg.norm(g,axis=1)[:,None]+1e-9;P=P-g*np.clip(f(P),-.03,.03)[:,None]*.8
        return P
    def surco(s,P,an,ho):
        """hunde un canal de ancho an y fondo ho a lo largo de la linea P"""
        P=s.pega(P);m=an*2.5;ho=ho*getattr(s,'fs',1.)
        def lado(X,Y,Z):
            d=None
            for i in range(len(P)-1):
                a,b=P[i],P[i+1];ba=b-a;px,py,pz=X-a[0],Y-a[1],Z-a[2];t=np.clip((px*ba[0]+py*ba[1]+pz*ba[2])/(ba@ba),0,1);g=(i+t)/(len(P)-1);q=((px-ba[0]*t)**2+(py-ba[1]*t)**2+(pz-ba[2]*t)**2)
                e=ho*np.exp(-q/(an*an))*np.clip(np.minimum(g,1-g)*5+.15,0,1);d=e if d is None else np.maximum(d,e)
            return d
        q=s.caja(P.min(0)-m,P.max(0)+m)
        if q is None:return
        sl,X,Y,Z=q;s.d[sl]+=lado(X,Y,Z)
    def elip(s,c,r,k=.06,rot=None,modo='u'):
        """rot: matriz 3x3 cuyas columnas son los ejes"""
        c=np.array(c,float);r=np.array(r,float);M=np.eye(3) if rot is None else np.array(rot,float);e=np.abs(M)@r
        def f(X,Y,Z):
            p=[X-c[0],Y-c[1],Z-c[2]];q=[p[0]*M[0,i]+p[1]*M[1,i]+p[2]*M[2,i] for i in range(3)]
            k0=np.sqrt(sum((q[i]/r[i])**2 for i in range(3)));k1=np.sqrt(sum((q[i]/r[i]**2)**2 for i in range(3)))
            return np.where(k0<1,(k0-1)*r.min(),k0*(k0-1)/np.maximum(k1,1e-6))
        s.op(c-e,c+e,f,k,modo)
    def funde(s,o,M,t,e,k):
        """une otro volumen o (girado M, escalado e, llevado a t)"""
        from scipy.ndimage import map_coordinates
        lo=o.lo;hi=o.lo+o.h*(o.n-1);q=np.array([[x,y,z] for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])])*e@np.array(M).T+t
        sl,X,Y,Z=s.caja(q.min(0),q.max(0));p=[X-t[0],Y-t[1],Z-t[2]];c=[(p[0]*M[0][i]+p[1]*M[1][i]+p[2]*M[2][i])/e for i in range(3)];c=[(c[i]-lo[i])/o.h for i in range(3)]
        g=map_coordinates(o.d,[a.astype(np.float32) for a in np.broadcast_arrays(*c)],order=1,mode='nearest')*e
        for i in range(3): g=np.maximum(g,(np.maximum(-c[i],c[i]-(o.n[i]-1)))*o.h*e+.01)
        d=s.d[sl];h=np.maximum(k-np.abs(d-g),0)/k;s.d[sl]=np.minimum(d,g)-h*h*k*.25
    def malla(s):
        d=s.d;v,f,_,_=marching_cubes(d,0.,spacing=(s.h,)*3);v=v+s.lo;return v,f
def eje(d,arriba=(0,0,1)):
    """matriz: x a lo largo de d, z lo mas arriba posible"""
    x=np.array(d,float);x/=np.linalg.norm(x);z=np.array(arriba,float);z-=x*(z@x);z/=np.linalg.norm(z);return np.stack([x,np.cross(z,x),z],1)
