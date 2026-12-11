import urllib.request, base64, json
from pathlib import Path
base='https://cdn.jsdelivr.net/npm/@fontsource/be-vietnam-pro@5.2.8/'
fonts={}
css=[]
for weight in [400,600,700]:
 for subset in ['latin','vietnamese']:
  name=f'be-vietnam-pro-{subset}-{weight}-normal.woff2'
  data=urllib.request.urlopen(base+'files/'+name).read()
  assert data[:4]==b'wOF2'
  fonts[name]=base64.b64encode(data).decode()
  unicode='U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB' if subset=='vietnamese' else 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
  css.append(f'@font-face{{font-family:"Be Vietnam Pro";font-style:normal;font-weight:{weight};font-display:swap;src:url(/fonts/{name}) format("woff2");unicode-range:{unicode};}}')
Path('src/ui/font-assets.ts').write_text('// Be Vietnam Pro, Fontsource 5.2.8. SIL OFL license: docs/BE-VIETNAM-PRO-OFL.txt\nconst assets: Record<string,string> = '+json.dumps(fonts)+';\nexport const vietnameseFontCss = '+json.dumps('\n'.join(css))+';\nexport function fontResponse(name: string): Response { const font=Object.hasOwn(assets,name) ? assets[name] : undefined; return font ? new Response(Uint8Array.from(atob(font), c=>c.charCodeAt(0)), {headers:{"Content-Type":"font/woff2","Cache-Control":"public, max-age=86400","X-Content-Type-Options":"nosniff"}}) : new Response("Not found",{status:404}); }\n',encoding='utf-8')
Path('docs/BE-VIETNAM-PRO-OFL.txt').write_bytes(urllib.request.urlopen(base+'LICENSE').read())
print('Bundled font bytes',sum(len(v)*3//4 for v in fonts.values()))
