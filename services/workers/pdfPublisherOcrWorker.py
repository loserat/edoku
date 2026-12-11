"""Bounded first-page issuer evidence. OCR is never an article/variant source."""
import csv, io, json, os, resource, struct, subprocess, sys, tempfile
os.umask(0o077)
resource.setrlimit(resource.RLIMIT_AS, (384*1024**2, 384*1024**2))
resource.setrlimit(resource.RLIMIT_CPU, (12, 12))
resource.setrlimit(resource.RLIMIT_FSIZE, (12*1024**2, 12*1024**2))
try:
    with tempfile.TemporaryDirectory(prefix='edoku-publisher-') as folder:
        prefix=os.path.join(folder, 'page')
        subprocess.run(['pdftoppm','-f','1','-l','1','-singlefile','-scale-to','2000','-png',sys.argv[1],prefix],check=True,timeout=8,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        with open(prefix+'.png','rb') as f:
            header=f.read(24)
        if header[:8]!=b'\x89PNG\r\n\x1a\n': raise ValueError()
        width,height=struct.unpack('>II',header[16:24])
        if not (0<width<=2000 and 0<height<=2000): raise ValueError()
        env={**os.environ,'OMP_THREAD_LIMIT':'1'}
        subprocess.run(['tesseract',prefix+'.png',prefix,'-l','eng','--psm','11','tsv'],env=env,check=True,timeout=8,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        if os.path.getsize(prefix+'.tsv')>1024*1024: raise ValueError()
        with open(prefix+'.tsv') as f: rows=list(csv.DictReader(f,delimiter='\t'))
        groups={}
        for r in rows:
            if r.get('level')!='5' or float(r['conf'])<85: continue
            y,h=int(r['top']),int(r['height'])
            if not (y+h<=height*.25 or y>=height*.80): continue
            word=r['text'].strip()
            if not word or len(word)>100: continue
            k=(r['block_num'],r['par_num'],r['line_num'])
            groups.setdefault(k,[]).append(word)
        text='\n'.join(' '.join(v) for v in groups.values())[:8000]
        print(json.dumps({'policy':'bounded_pdf_issuer_ocr_v1','page':1,'text':text}))
except Exception:
    print(json.dumps({'policy':'bounded_pdf_issuer_ocr_v1','page':1,'text':'','unavailable':True}))
