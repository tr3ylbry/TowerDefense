"""Audit current preserved rules, all six atlas pixels and419 Original frames."""
from pathlib import Path
import hashlib,json,subprocess,os
from PIL import Image
ROOT=Path(__file__).resolve().parents[2]
BASE='4507737204724009d4a9d72c9626993541a27d26'
sha=lambda b:hashlib.sha256(b).hexdigest()
blob_sha=lambda b:hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
approved_path=ROOT/'art-source/expedition-1.2/reviewed-source-blobs.json'
approved=json.loads(approved_path.read_text()) if approved_path.exists() else {"baseline":BASE,"sources":{}}
assert approved['baseline']==BASE
assert set(approved.get('reviewNotes',{}))==set(approved['sources']),"Every approved extension needs a specific review record"
checked_expansion={}
unchanged={}
presentation=json.loads((ROOT/'art-source/release-finalization/presentation-changes.json').read_text())
assert presentation['baseline']==BASE
assert (ROOT/'src/game/identity.ts').read_text()==presentation['addedIdentitySource']
reviewed={}
for directory in ['src/game','src/campaign']:
 for p in sorted((ROOT/directory).glob('*.ts')):
  if p.name in {'art.ts','defender-delivery.ts','projectile-art.ts','identity.ts'}:continue
  relative=str(p.relative_to(ROOT))
  if relative in approved['sources']:
   data=p.read_bytes()
   assert blob_sha(data)==approved['sources'][relative],f"Unreviewed gameplay source: {relative}"
   checked_expansion[relative]={'gitBlobSha1':blob_sha(data),'sha256':sha(data),'reviewed':True,'reviewNotes':approved['reviewNotes'][relative]}
   continue
  old=subprocess.check_output(['git','show',f'{BASE}:web/{relative}'],cwd=ROOT)
  expected=old.decode()
  for change in presentation['changes'].get(relative,[]):
   assert expected.count(change['before'])==1,relative
   expected=expected.replace(change['before'],change['after'],1)
  assert expected.encode()==p.read_bytes(),relative
  if relative in presentation['changes']:
   reviewed[relative]={'baselineSha256':sha(old),'currentSha256':sha(p.read_bytes()),'onlyExactReviewedPresentationChanges':True}
  else:unchanged[relative]=sha(old)
assert set(checked_expansion)==set(approved['sources']),"Missing reviewed gameplay source"
atlases=[]
for kind in ['scout','grunt','sprinter','manhunter','tank','gargantua']:
 record=json.loads((ROOT/f'art-source/expedition-1.0/{kind}-conversion.json').read_text())
 p=ROOT/record['production']['file'];encoded=p.read_bytes()
 assert sha(encoded)==record['production']['sha256']
 decoded=Image.open(p).convert('RGBA');source=Image.open(ROOT/f'art-source/expedition-1.0/{kind}-animation.png').convert('RGBA')
 assert source.size==decoded.size and source.getchannel('A').tobytes()==decoded.getchannel('A').tobytes()
 atlases.append({'kind':kind,'frames':record['frames'],'bytes':len(encoded),'sha256':sha(encoded),'alphaExact':True,'geometryUnchanged':True})
text=(ROOT/'src/game/original-registration.ts').read_text()
registered=json.loads(text.split(' = ',1)[1].split(' as const;',1)[0])
original=json.loads((ROOT/'art-source/expedition-1.0/roster/original-registration.json').read_text())
frames=0;original_files={}
for group,entries in original.items():
 for kind,record in entries.items():
  reg=registered[group][kind];fw,fh=record['frameWidth'],record['frameHeight'];sx,sy=reg['width']/fw,reg['height']/fh
  assert abs(sx-sy)<1e-6
  for entry in record['inputs']:
   p=ROOT/'public/art'/entry['file'];data=p.read_bytes();relative=str(p.relative_to(ROOT))
   assert data==subprocess.check_output(['git','show',f'{BASE}:web/{relative}'],cwd=ROOT)
   original_files[relative]=sha(data)
   sheet=Image.open(p).convert('RGBA');cols=sheet.width//fw
   for i in range(entry['frames']):
    x,y=i%cols*fw,i//cols*fh
    b=sheet.crop((x,y,x+fw,y+fh)).getchannel('A').point(lambda a:255 if a>=32 else 0).getbbox()
    left,right=(b[0]-reg['originX']*fw)*sx,(b[2]-reg['originX']*fw)*sx
    top,bottom=(b[1]-reg['originY']*fh)*sy,(b[3]-reg['originY']*fh)*sy
    assert left>=-43.00001 and right<=43.00001 and top>=-31.00001 and bottom<=31.00001
    frames+=1
assert frames==419
subprocess.run(['git','diff','--exit-code','school-project-2019','--','src','assets','doc','.classpath','.project','AstronautsvsAliens.xml','astronauts-vs-aliens-presentation.pptx'],cwd=ROOT.parent,check=True)
school_assets=[]
for asset in json.loads((ROOT/'reports/expedition-1.1/assessment/publication-assets.json').read_text())['assets']:
 if asset['status']!='unresolved':continue
 p=ROOT/asset['file'];data=p.read_bytes()
 assert data==subprocess.check_output(['git','show',f"{BASE}:web/{asset['file']}"],cwd=ROOT)
 school_assets.append({'file':asset['file'],'sha256':sha(data)})
result={'historicalRastersPreserved':school_assets,'baseline':BASE,'unchangedRuleCampaignAndPoseSources':unchanged,'reviewedPresentationOnlySources':reviewed,'reviewedGameplayExtensionSources':checked_expansion,'atlases':atlases,'originalFramesValidated':frames,'originalFilesUnchanged':original_files,'originalFit':'Every alpha>=32 frame remains proportional within86x62 world pixels inside100x74 cells; same runtime registration.','schoolTreeUnchanged':True}
OUT=ROOT/os.environ.get('AVA_RELEASE_EVIDENCE','.release-verification')
OUT.mkdir(parents=True,exist_ok=True)
(OUT/'preservation.json').write_text(json.dumps(result,indent=2)+'\n')
print('Unchanged historical sources and reviewed gameplay extensions verified;',len(checked_expansion),'approved extension sources;',sum(r['frames'] for r in atlases),'illustrated poses and',frames,'original frames verified')
