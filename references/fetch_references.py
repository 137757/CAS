#!/usr/bin/env python3
"""Optional local-only download of public TI research references. Do not redistribute without permission."""
import argparse, hashlib, json, pathlib, urllib.request, urllib.error

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--images', action='store_true')
    parser.add_argument('--manuals', action='store_true')
    args = parser.parse_args()
    if not (args.images or args.manuals): parser.error('choose --images and/or --manuals')
    root = pathlib.Path(__file__).resolve().parent
    out = root/'local'; out.mkdir(exist_ok=True)
    records = []
    for s in json.loads((root/'sources.json').read_text()):
        if not ((s['kind']=='image' and args.images) or (s['kind']=='pdf' and args.manuals)): continue
        result = {'id':s['id'], 'url':s['url']}
        try:
            req=urllib.request.Request(s['url'], headers={'User-Agent':'Mozilla/5.0 (local research reference downloader)'})
            with urllib.request.urlopen(req, timeout=35) as response:
                data=response.read(40*1024*1024+1); result['final_url']=response.geturl()
            if len(data)>40*1024*1024: raise ValueError('response exceeds size limit')
            valid = data.startswith(b'%PDF-') if s['kind']=='pdf' else data.startswith((b'\x89PNG\r\n\x1a\n',b'GIF87a',b'GIF89a',b'\xff\xd8\xff'))
            if not valid: raise ValueError('response is not expected PDF/image bytes')
            (out/s['filename']).write_bytes(data)
            result.update(status='downloaded', file=s['filename'], bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
        except Exception as e: result.update(status='failed', error=str(e))
        records.append(result); print(result['id'], result['status'], result.get('error',''))
    (out/'download-report.json').write_text(json.dumps(records,indent=2)+'\n')
    return int(any(r['status']=='failed' for r in records))
if __name__=='__main__': raise SystemExit(main())
