"""Normalise background-removed product figures for the House of Nabl grid.

Every input image (a PNG or WebP with a transparent background) is trimmed to
the figure, scaled so the figure is the same height on every canvas, placed on
a shared floor line, given the same soft ground shadow, and exported as WebP.

Usage:
    python scripts/normalise_figures.py <input_dir> <output_dir> [options]

Example (grid heroes, then product-view angles at the same scale):
    python scripts/normalise_figures.py cutouts/hero public/img
    python scripts/normalise_figures.py cutouts/views public/img --figure-height 0.86

Requires Pillow (pip install pillow). Background removal and colour correction
happen before this step (Photoshop, Lightroom, remove.bg, rembg, ...).
"""

import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

INPUT_SUFFIXES = {'.png', '.webp'}


def parse_args():
    parser = argparse.ArgumentParser(description='Normalise transparent figure cut-outs onto a shared canvas.')
    parser.add_argument('input_dir', type=Path, help='folder of transparent PNG/WebP cut-outs')
    parser.add_argument('output_dir', type=Path, help='folder to write normalised WebP files into')
    parser.add_argument('--width', type=int, default=600, help='canvas width in px (default 600)')
    parser.add_argument('--height', type=int, default=800, help='canvas height in px (default 800, 3:4)')
    parser.add_argument('--figure-height', type=float, default=0.86, help='figure height as a share of the canvas (default 0.86)')
    parser.add_argument('--floor', type=float, default=0.95, help='floor line as a share of the canvas height (default 0.95)')
    parser.add_argument('--max-width', type=float, default=0.94, help='widest a figure may be, as a share of the canvas (default 0.94)')
    parser.add_argument('--alpha-threshold', type=int, default=12, help='alpha below this counts as background when trimming (default 12)')
    parser.add_argument('--no-shadow', action='store_true', help='skip the ground shadow')
    parser.add_argument('--quality', type=int, default=90, help='WebP quality (default 90)')
    return parser.parse_args()


def figure_bounds(img, threshold):
    mask = img.getchannel('A').point(lambda a: 255 if a >= threshold else 0)
    return mask.getbbox()


def ground_shadow(canvas_size, centre_x, floor_y, figure_width):
    shadow = Image.new('RGBA', canvas_size, (0, 0, 0, 0))
    radius_x = max(figure_width * 0.45, canvas_size[0] * 0.12)
    radius_y = max(radius_x * 0.12, 4)
    draw = ImageDraw.Draw(shadow)
    draw.ellipse(
        (centre_x - radius_x, floor_y - radius_y, centre_x + radius_x, floor_y + radius_y),
        fill=(28, 25, 23, 70),
    )
    return shadow.filter(ImageFilter.GaussianBlur(radius_y * 1.2))


def normalise(img, args):
    img = img.convert('RGBA')
    box = figure_bounds(img, args.alpha_threshold)
    if box is None:
        return None, 'fully transparent'

    figure = img.crop(box)
    target_h = args.height * args.figure_height
    scale = min(target_h / figure.height, (args.width * args.max_width) / figure.width)
    new_w = max(1, round(figure.width * scale))
    new_h = max(1, round(figure.height * scale))
    figure = figure.resize((new_w, new_h), Image.LANCZOS)

    canvas = Image.new('RGBA', (args.width, args.height), (0, 0, 0, 0))
    floor_y = round(args.height * args.floor)
    left = round((args.width - new_w) / 2)
    top = floor_y - new_h

    if not args.no_shadow:
        canvas.alpha_composite(ground_shadow(canvas.size, args.width / 2, floor_y - 2, new_w))

    canvas.alpha_composite(figure, (left, top))
    note = 'width-limited' if new_h < target_h - 1 else ''
    return canvas, note


def main():
    args = parse_args()
    if not args.input_dir.is_dir():
        sys.exit('Input folder not found: ' + str(args.input_dir))

    sources = sorted(p for p in args.input_dir.iterdir() if p.suffix.lower() in INPUT_SUFFIXES)
    if not sources:
        sys.exit('No .png or .webp files in ' + str(args.input_dir))

    args.output_dir.mkdir(parents=True, exist_ok=True)

    for src in sources:
        with Image.open(src) as img:
            if 'A' not in img.getbands():
                print('skip  ' + src.name + ': no transparency, remove the background first')
                continue
            result, note = normalise(img, args)
        if result is None:
            print('skip  ' + src.name + ': ' + note)
            continue
        out = args.output_dir / (src.stem + '.webp')
        result.save(out, 'WEBP', quality=args.quality)
        print('wrote ' + out.name + ('  (' + note + ')' if note else ''))


if __name__ == '__main__':
    main()
