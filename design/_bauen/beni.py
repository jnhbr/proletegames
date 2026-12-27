# Beni Boeppel freigestellt (ohne Schrift, Logo, Rahmen, Weiss) fuer die Startseite -> ../../beni.webp
# Aufruf: /usr/bin/python3 beni.py
from PIL import Image, ImageDraw, ImageFilter, ImageChops
im=Image.open('../ober-chatgpt.png').convert('RGB'); W,H=im.size; k=lambda v:round(v*W/694)
l,o,r,u=k(23),k(18),k(671),k(662)                    # innerhalb des Rahmens
im=im.crop((l,o,r,u)); w,h=im.size
ImageDraw.Draw(im).rectangle((0,0,k(400),k(74)),fill='white')   # Schrift
z=ImageDraw.Draw(im)
for x,y in((0,0),(w,0),(0,h),(w,h)):                 # Reste der runden Rahmenecken
    d=k(24); z.polygon([(x,y),(x+(d if x==0 else -d),y),(x,y+(d if y==0 else -d))],fill='white')
g=im.convert('L')
wand=g.point(lambda v:255 if v<205 else 0)           # alles, was keine weisse Flaeche ist
farbe=ImageChops.subtract(im.convert('HSV').getchannel('S'),Image.new('L',(w,h),40)).point(lambda v:255 if v else 0)
wand=ImageChops.lighter(wand,farbe).filter(ImageFilter.MaxFilter(5))   # kleine Luecken in den Linien schliessen
rand=Image.new('L',(w+40,h+20),0); rand.paste(wand,(20,20))            # aussen herum frei, unten geschlossen
for p in((5,5),(540,540),(338,845)): ImageDraw.floodfill(rand,p,128)   # aussen, unter der Hand, Ring der Schelle
aussen=rand.crop((20,20,20+w,20+h)).point(lambda v:255 if v==128 else 0)
aussen=aussen.filter(ImageFilter.MaxFilter(9))        # heller Saum weg
alpha=ImageChops.invert(aussen).filter(ImageFilter.GaussianBlur(.8))
out=im.convert('RGBA'); out.putalpha(alpha); out.crop((0,k(50),w,h)).save('../../beni.webp',quality=86); print(out.crop((0,k(50),w,h)).size)
