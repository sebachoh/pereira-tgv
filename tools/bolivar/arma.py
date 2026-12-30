import numpy as np,figura as F
from sdf import eje
V=np.array
POLL=V([1.05,.015,.68])
def partes():
    L={}
    c=F.caballo(.0055);c.funde(F.cabeza_caballo(.0042),eje(V([.86,.13,-.44])),POLL,1.1,.07);L['caballo']=c.malla()
    L['mech']=F.mechones().malla()
    j,O,m=F.jinete(.0048);j.funde(F.cabeza(),eje(V([.97,.2,-.03])),F.CAB,1.14,.012);L['jinete']=j.malla();L['llama']=F.llama(O).malla()
    p=V([.0,0,.42])
    for k in ('jinete','llama'): v,f=L[k];L[k]=((v-p)*1.28+p,f)
    return L
def junta(L):
    Vs=[];Fs=[];o=0
    for v,f in L.values(): Vs.append(v);Fs.append(f+o);o+=len(v)
    return np.concatenate(Vs),np.concatenate(Fs)

ESC=2.1;X0=.5;Z0=4.68
def todo():
    from base import base
    L={k:(v*ESC+V([X0,0,Z0]),f) for k,(v,f) in partes().items()};L.update(base());return L
