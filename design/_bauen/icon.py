# Icon: Bild von ChatGPT (../ober-chatgpt.png) + echtes MST-Logo oben rechts -> alle Groessen
# Aufruf: /usr/bin/python3 icon.py
from PIL import Image
im=Image.open('../ober-chatgpt.png').convert('RGB'); W,H=im.size
logo=Image.open('mst_monogramm.png').convert('RGBA'); logo=logo.crop(logo.getchannel('A').getbbox())
k=lambda v:round(v*W/694)          # Masse beziehen sich auf 694 px Bildbreite
b=k(80); h=round(b*logo.height/logo.width); logo=logo.resize((b,h),Image.LANCZOS)
im.paste(logo,(k(666)-b,k(20)),logo)
# Bild unten auf der Startseite: innerhalb des Rahmens, ohne Rand
l,o,re,u=k(23),k(18),k(671),k(664); im.crop((l,o,re,u)).save('../../beni.webp',quality=84)
# weisser Rand, damit die runden iPhone-Ecken nichts abschneiden
n=930; gross=Image.new('RGB',(1024,1024),im.getpixel((4,4))); gross.paste(im.resize((n,n),Image.LANCZOS),((1024-n)//2,)*2); im=gross; im.save('icon-1024.png')
for g,n in((512,'icon-512'),(192,'icon-192'),(180,'apple-touch-icon'),(64,'favicon')): im.resize((g,g),Image.LANCZOS).save(f'../../{n}.png')
print(W,H,'Logo',b,h)
