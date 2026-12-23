"""구조도 3개를 만든다. 사용: python tools/mockup/projects/currculator/diagrams.py (저장소 루트, fontTools 필요)
이미지로 불러온 SVG에는 웹 글꼴이 적용되지 않아 SUIT 글자를 도형으로 바꿔 넣는다."""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

PALE, INK, DEEP, WHITE = '#DBD4D2', '#121212', '#1D1D1F', '#FFFFFF'
OUT = 'public/images/portfolio/currculator/{}/diagram/image.svg'
DIR = 'node_modules/@sun-typeface/suit/fonts/static/ttf/SUIT-{}.ttf'
FONTS = {w: TTFont(DIR.format(w)) for w in ('Bold', 'Medium')}


def width(s, size, w='Bold'):
    f = FONTS[w]
    return sum(f['hmtx'][f.getBestCmap()[ord(c)]][0] for c in s) * size / f['head'].unitsPerEm


def text(cx, y, s, size=18, color=INK, w='Bold', room=None):
    assert size >= 16, s
    f, cmap = FONTS[w], FONTS[w].getBestCmap()
    total = width(s, size, w)
    assert 8 <= cx - total / 2 and cx + total / 2 <= 872, f'그림 밖: {s}'
    assert room is None or total <= room, f'칸보다 넓음: {s} ({total:.0f} > {room})'
    glyphs, k, x = f.getGlyphSet(), size / f['head'].unitsPerEm, cx - total / 2
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
    for c in s:
        name = cmap[ord(c)]
        glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
        x += f['hmtx'][name][0] * k
    return f'<path fill="{color}" d="{pen.getCommands()}"/>'


def box(x, y, w, h, lines, sub=None, strong=False):
    fg = WHITE if strong else INK
    rows = [(l, 18, 'Bold') for l in lines] + ([(sub, 16, 'Medium')] if sub else [])
    top = y + h / 2 - len(rows) * 12 + 18
    return (f'<rect x="{x+.5}" y="{y+.5}" width="{w-1}" height="{h-1}" fill="{DEEP if strong else PALE}" stroke="{INK}"/>'
            + ''.join(text(x + w / 2, top + i * 24, s, z, fg, f, w - 16) for i, (s, z, f) in enumerate(rows)))


def line(*pts, head=True):
    d = 'M' + 'L'.join(f'{x} {y}' for x, y in pts)
    out = f'<path d="{d}" fill="none" stroke="{INK}"/>'
    if head:
        (a, b), (x, y) = pts[-2:]
        dx, dy = (x > a) - (x < a), (y > b) - (y < b)
        out += f'<path d="M{x} {y}L{x-9*dx+5*dy} {y-9*dy+5*dx}L{x-9*dx-5*dy} {y-9*dy-5*dx}Z" fill="{INK}"/>'
    return out


def save(name, h, title, parts):
    with open(OUT.format(name), 'w', encoding='utf8', newline='\n') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 {h}" width="880" height="{h}">'
                f'<title>{title}</title><rect width="880" height="{h}" fill="{PALE}"/>{"".join(parts)}</svg>\n')


C, W = [28, 241, 454, 667], 184
save('approach', 400, '목차를 읽는 일과 계획을 짜는 일을 나눈 구조', [
    text(28 + width('서버가 하는 일', 18) / 2, 40, '서버가 하는 일'),
    box(C[0], 60, W, 100, ['접속해도 되는', '주소인지 검사']),
    box(C[1], 60, W, 100, ['사이트별로', '목차 읽기'], '강의 4곳, 책 2곳'),
    box(C[2], 60, W, 100, ['같은 형식의', '목차']),
    line((C[0] + W, 110), (C[1], 110)), line((C[1] + W, 110), (C[2], 110)),
    f'<path d="M0 200H880" stroke="{INK}" stroke-dasharray="4 6"/>',
    text(28 + width('사용자의 브라우저가 하는 일', 18) / 2, 376, '사용자의 브라우저가 하는 일'),
    box(C[0], 240, W, 100, ['강의 주소나', '책 제목 입력']),
    box(C[1], 240, W, 100, ['브라우저에 저장'], 'localStorage'),
    box(C[2], 240, W, 100, ['날짜별로 나누기'], '순수 함수', True),
    box(C[3], 240, W, 100, ['계획 보기']),
    line((C[0] + W / 2, 240), (C[0] + W / 2, 160)), line((C[2] + W / 2, 160), (C[2] + W / 2, 240)),
    line((C[2], 290), (C[1] + W, 290)), line((C[2] + W, 290), (C[3], 290)),
])

X = lambda m: 34 + m * 8.7
bars, at = [], 0
for m in (25, 20, 18, 30):
    x, w = X(at), m * 8.7
    bars.append(f'<rect x="{x:.1f}" y="120.5" width="{w:.1f}" height="70" fill="{WHITE}" stroke="{INK}"/>'
                + text(x + w / 2, 162, f'{m}분', 20))
    at += m
save('choice1', 340, '45분과 63분 가운데 목표 60분에 가까운 63분에서 끊는 예시', [
    f'<rect x="{X(50):.1f}" y="84" width="{20*8.7:.1f}" height="{124}" fill="{DEEP}" fill-opacity=".22"/>',
    *bars,
    f'<path d="M{X(60):.1f} 60V208" stroke="{DEEP}" stroke-width="3"/>',
    text(X(60), 46, '하루 목표 60분'),
    text(X(70) + 14 + width('괜찮은 범위 50~70분', 16, 'Medium') / 2, 102, '괜찮은 범위 50~70분', 16, w='Medium'),
    text(X(0) + width('수업을 순서대로 이어 놓으면', 16, 'Medium') / 2, 102, '수업을 순서대로 이어 놓으면', 16, w='Medium'),
    line((X(45), 238), (X(45), 192)), line((X(63), 238), (X(63), 192)),
    box(X(45) - 214, 238, 232, 76, ['여기서 끊으면 45분'], '목표보다 15분 모자람'),
    box(X(63) - 18, 238, 252, 76, ['여기서 끊으면 63분'], '3분 넘지만 더 가까움', True),
])

save('choice2', 330, '책을 쪽수나 개수로 나눠 계획을 만드는 흐름', [
    box(28, 120, 168, 90, ['책 제목으로', '검색']),
    box(236, 120, 176, 90, ['목차와', '전체 쪽수 찾기'], 'YES24 등 2곳'),
    box(476, 40, 160, 90, ['쪽수로 나누기'], '빠진 쪽 번호 채움'),
    box(476, 200, 160, 90, ['개수로 나누기'], '쪽 번호 없어도 됨', True),
    box(692, 120, 160, 90, ['날짜별 계획']),
    line((196, 165), (236, 165)),
    line((412, 165), (444, 165), head=False),
    line((444, 165), (444, 85), (476, 85)), line((444, 165), (444, 245), (476, 245)),
    line((636, 85), (772, 85), (772, 120)), line((636, 245), (772, 245), (772, 210)),
])
