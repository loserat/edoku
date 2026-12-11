"""Bounded first-page issuer evidence. OCR is never an article/variant source."""
import csv, io, json, os, re, resource, struct, subprocess, sys, tempfile, unicodedata
os.umask(0o077)
resource.setrlimit(resource.RLIMIT_AS, (384*1024**2, 384*1024**2))
resource.setrlimit(resource.RLIMIT_CPU, (12, 12))
resource.setrlimit(resource.RLIMIT_FSIZE, (12*1024**2, 12*1024**2))
def canonical(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', value).lower() if c.isascii() and c.isalnum())

def colored_wordmark(folder, filename, names, env):
    """One saturated wordmark in the existing header region; no body OCR."""
    prefix=os.path.join(folder, 'color')
    subprocess.run(['pdftoppm','-f','1','-l','1','-singlefile','-scale-to','2000',filename,prefix],check=True,timeout=8,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    with open(prefix+'.ppm','rb') as f: data=f.read(12*1024**2+1)
    match=re.match(rb'P6\s+(\d+)\s+(\d+)\s+255\s',data)
    if not match: return ''
    width,height=map(int,match.groups());data=data[match.end():]
    if not(0<width<=2000 and 0<height<=2000) or len(data)!=width*height*3: return ''
    h=height//4;mask=bytearray([255])*(width*h)
    for i in range(width*h):
        r,g,b=data[i*3:i*3+3]
        if max(r,g,b)-min(r,g,b)>60 and min(r,g,b)<160: mask[i]=0
    groups=[]
    for y in range(h):
        if mask[y*width:(y+1)*width].count(0)<=5: continue
        if groups and y-groups[-1][-1]<10: groups[-1].append(y)
        else: groups.append([y])
    groups=[g for g in groups if g[-1]-g[0]>=12]
    if not groups: return ''
    group=max(groups,key=lambda g:sum(mask[y*width:(y+1)*width].count(0) for y in g))
    xs=[x for y in group for x in range(width) if mask[y*width+x]==0]
    x0,x1=max(0,min(xs)-10),min(width,max(xs)+11);y0,y1=max(0,group[0]-10),min(h,group[-1]+11)
    w,hh=x1-x0,y1-y0
    if not(1.2<=w/hh<=15) or w*hh>250000: return ''
    original=bytearray(mask[y*width+x] for y in range(y0,y1) for x in range(x0,x1));vertical=bytearray(original)
    # Close only narrow decorative cuts; retain the same >=85 confidence and
    # exact registered publisher-name comparison. Never repair article text.
    for x in range(w):
        previous=None
        for y in range(hh):
            if original[y*w+x]: continue
            if previous is not None and 1<y-previous<=8:
                for z in range(previous+1,y): vertical[z*w+x]=0
            previous=y
    both=bytearray(vertical)
    for y in range(hh):
        previous=None
        for x in range(w):
            if vertical[y*w+x]: continue
            if previous is not None and 1<x-previous<=5:
                for z in range(previous+1,x): both[y*w+z]=0
            previous=x
    for pixels,scale in [(both,1),(vertical,2)]:
        if scale==2:
            enlarged=bytearray()
            for y in range(hh):
                row=bytearray(v for v in pixels[y*w:(y+1)*w] for _ in range(2));enlarged+=row+row
            pixels=enlarged
        image=os.path.join(folder,'wordmark.pgm')
        with open(image,'wb') as f: f.write(('P5\n%d %d\n255\n'%(w*scale,hh*scale)).encode()+pixels)
        result=subprocess.run(['tesseract',image,'stdout','-l','eng','--psm','7','tsv'],env=env,check=True,timeout=8,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
        if len(result.stdout)>1024*1024: return ''
        words=[r['text'].strip() for r in csv.DictReader(io.StringIO(result.stdout.decode()),delimiter='\t') if r.get('level')=='5' and float(r['conf'])>=85]
        text=' '.join(words)
        if canonical(text) in names: return text
    return ''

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
        names={canonical(n) for n in json.loads(sys.argv[2])[:30] if isinstance(n,str) and 3<=len(n)<=200} if len(sys.argv)>2 else set()
        if names and not any(canonical(line) in names for line in text.splitlines()):
            try: text+='\n'+colored_wordmark(folder,sys.argv[1],names,env)
            except Exception: pass
        text=text[:8000]
        print(json.dumps({'policy':'bounded_pdf_issuer_ocr_v1','page':1,'text':text}))
except Exception:
    print(json.dumps({'policy':'bounded_pdf_issuer_ocr_v1','page':1,'text':'','unavailable':True}))
