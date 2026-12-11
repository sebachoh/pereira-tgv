import sys, json, urllib.request, urllib.parse, time
out = sys.argv[1]
B = "https://mapas.igac.gov.co/server/rest/services/carto/carto1000pereiradosquebradaslavirginia/MapServer"
BBOX = "-75.7206,4.7825,-75.6575,4.8214"
CAPAS = {13: "OBJECTID,CTipo,RuleID,SHAPE_Area", 9: "OBJECTID,LVTipo,RuleID", 8: "OBJECTID,VTipo,RuleID,VCarril", 6: "OBJECTID,PuFuncion,RuleID", 11: "OBJECTID,RuleID", 12: "OBJECTID,DNombre,DEstado", 10: "OBJECTID,RuleID", 15: "OBJECTID,RuleID", 14: "OBJECTID,RuleID"}
# sin más argumentos baja las capas de siempre; con números, solo esas (12 drenajes, 10 cercas, 15 ríos como polígono, 14 zonas duras)
quiero = [int(a) for a in sys.argv[2:]] or [13, 9, 8, 6, 11]
for layer, fields in [(k, CAPAS.get(k, "OBJECTID")) for k in quiero]:
    feats = []; off = 0
    while True:
        q = dict(geometry=BBOX, geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326, spatialRel="esriSpatialRelIntersects", outFields=fields, returnZ="true", geometryPrecision=7, orderByFields="OBJECTID", resultOffset=off, resultRecordCount=2000, f="json")
        req = urllib.request.Request(B + f"/{layer}/query?" + urllib.parse.urlencode(q), headers={"User-Agent": "map-demo/1.0"})
        for attempt in range(4):
            try:
                d = json.loads(urllib.request.urlopen(req, timeout=120).read()); break
            except Exception as e:
                print("reintento", layer, off, e); time.sleep(3)
        else: raise SystemExit("fallo")
        if "error" in d: raise SystemExit(str(d["error"]))
        f = d.get("features", []); feats += f; print("capa", layer, "desde", off, "->", len(f), flush=True)
        if len(f) < 2000 and not d.get("exceededTransferLimit"): break
        off += len(f)
    json.dump(feats, open(f"{out}/capa{layer}.json", "w"))
    print("capa", layer, "total", len(feats))
