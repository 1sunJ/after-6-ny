import sys,glob,os
from PIL import Image, ImageDraw
d=sys.argv[1]; pre=sys.argv[2] if len(sys.argv)>2 else 'a'
fs=sorted(glob.glob(f'{d}/{pre}*.jpg'))
for s in range(0,len(fs),12):
    sheet=Image.new('RGB',(4*480,3*290),'white'); dr=ImageDraw.Draw(sheet)
    for i,f in enumerate(fs[s:s+12]):
        im=Image.open(f).resize((480,270)); x=(i%4)*480; y=(i//4)*290
        sheet.paste(im,(x,y)); dr.text((x+4,y+272),os.path.basename(f),fill='black')
    sheet.save(f'{d}/sheet{s//12}.jpg',quality=80)
print(len(fs))
