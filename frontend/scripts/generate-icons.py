from PIL import Image, ImageDraw
import math

def create_pcm_icon(size):
    """Create a professional branded PCM icon with anti-aliasing and alpha channel."""
    # Brand colors
    bg = (7, 8, 13, 255)         # #07080d dark background
    gold = (196, 155, 61, 255)   # #C49B3D antique brass
    teal = (45, 138, 123, 255)   # #2D8A7B deep teal
    transparent = (0, 0, 0, 0)   # transparent
    
    # Create high-res canvas (4x for anti-aliasing)
    scale = 4
    canvas_size = size * scale
    img = Image.new('RGBA', (canvas_size, canvas_size), transparent)
    draw = ImageDraw.Draw(img)
    
    center = canvas_size // 2
    radius = int(canvas_size * 0.42)
    
    # Draw filled circle with dark background
    draw.ellipse(
        [center - radius, center - radius, center + radius, center + radius],
        fill=bg
    )
    
    # Draw gold border ring (anti-aliased via oversampling)
    border_width = int(canvas_size * 0.015)
    for offset in range(border_width):
        r = radius - offset
        draw.ellipse(
            [center - r, center - r, center + r, center + r],
            outline=gold, width=1
        )
    
    # Draw "P" lettermark
    # Scale factor for letter proportions
    s = canvas_size * 0.006  # base stroke width
    
    # Vertical stem of P
    stem_x1 = center - int(canvas_size * 0.12)
    stem_x2 = center - int(canvas_size * 0.03)
    stem_y1 = center - int(canvas_size * 0.20)
    stem_y2 = center + int(canvas_size * 0.20)
    draw.rounded_rectangle(
        [stem_x1, stem_y1, stem_x2, stem_y2],
        radius=int(s),
        fill=gold
    )
    
    # Top horizontal bar of P
    bar_x1 = center - int(canvas_size * 0.12)
    bar_x2 = center + int(canvas_size * 0.10)
    bar_y1 = center - int(canvas_size * 0.20)
    bar_y2 = center - int(canvas_size * 0.11)
    draw.rounded_rectangle(
        [bar_x1, bar_y1, bar_x2, bar_y2],
        radius=int(s),
        fill=gold
    )
    
    # Right curve of P (top half bowl)
    curve_cx = center + int(canvas_size * 0.01)
    curve_cy = center - int(canvas_size * 0.08)
    curve_rx = int(canvas_size * 0.11)
    curve_ry = int(canvas_size * 0.12)
    # Outer ellipse
    draw.ellipse(
        [curve_cx - curve_rx, curve_cy - curve_ry,
         curve_cx + curve_rx, curve_cy + curve_ry],
        fill=gold
    )
    # Inner cutout (darker to create the bowl shape)
    cutout_rx = int(canvas_size * 0.055)
    cutout_ry = int(canvas_size * 0.065)
    draw.ellipse(
        [curve_cx - cutout_rx, curve_cy - cutout_ry,
         curve_cx + cutout_rx, curve_cy + cutout_ry],
        fill=bg
    )
    
    # Small teal accent dot (corrosion science reference)
    dot_x = center + int(canvas_size * 0.18)
    dot_y = center + int(canvas_size * 0.10)
    dot_r = int(canvas_size * 0.025)
    draw.ellipse(
        [dot_x - dot_r, dot_y - dot_r, dot_x + dot_r, dot_y + dot_r],
        fill=teal
    )
    
    # Downsample for anti-aliasing
    img = img.resize((size, size), Image.LANCZOS)
    
    return img

# Generate icons
print('Generating branded PCM icons with Pillow...')

for size in [192, 512]:
    img = create_pcm_icon(size)
    fname = f'icon-{size}.png'
    img.save(fname, 'PNG', optimize=True)
    import os
    fsize = os.path.getsize(fname)
    print(f'Created {fname}: {size}x{size}px, {fsize} bytes')

# Favicon (32x32)
img_32 = create_pcm_icon(32)
img_32.save('favicon-32.png', 'PNG', optimize=True)
fsize = os.path.getsize('favicon-32.png')
print(f'Created favicon-32.png: 32x32px, {fsize} bytes')

print('\nAll branded PCM icons generated with anti-aliasing and alpha channel!')
