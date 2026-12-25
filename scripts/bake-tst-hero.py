"""TST 포스터에서 히어로 이미지를 굽는다.

실행: python3 -m pip install pillow numpy opencv-python-headless && python3 scripts/bake-tst-hero.py <포스터.jpeg>
- 2027tst-poster.webp    : 하단 일시·장소 글자만 지운 포스터 (세로 화면)
- 2027tst-lettering.webp : STAND IN THE GAP 레터링만 투명 배경으로 추출 (가로 화면)
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public" / "retreat"
INFO_BOX = (98, 1364, 436, 1458)  # 일시·장소
TITLE_BOX = (180, 85, 915, 630)
SMALL_BOX = (182, 375, 388, 548)  # 획이 가는 IN·THE — 배경이 어두워 임계값을 낮춰도 안전하다

poster = np.array(Image.open(sys.argv[1]).convert("RGB"))
low = poster.min(axis=2).astype(np.float32)  # 흰 글자만 RGB 최솟값이 높다

x0, y0, x1, y1 = INFO_BOX
mask = np.zeros(low.shape, np.uint8)
mask[y0:y1, x0:x1] = (low[y0:y1, x0:x1] > 150) * 255
mask = cv2.dilate(mask, np.ones((9, 9), np.uint8))
clean = cv2.inpaint(poster, mask, 5, cv2.INPAINT_TELEA)
noise = np.random.default_rng(0).normal(0, 5, low.shape)[..., None]  # 원본의 종이 질감
clean = np.where(mask[..., None] > 0, np.clip(clean + noise, 0, 255), clean).astype(np.uint8)
Image.fromarray(clean).save(OUT / "2027tst-poster.webp", quality=88, method=6)

x0, y0, x1, y1 = TITLE_BOX
title = cv2.resize(low[y0:y1, x0:x1], None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
alpha = np.clip((title - 165) / (235 - 165), 0, 1) * 255
sx0, sy0, sx1, sy1 = ((v - o) * 2 for v, o in zip(SMALL_BOX, (x0, y0, x0, y0)))
alpha[sy0:sy1, sx0:sx1] = np.clip((title[sy0:sy1, sx0:sx1] - 105) / (200 - 105), 0, 1) * 255
rgba = np.full((*alpha.shape, 4), 255, np.uint8)
rgba[..., 3] = alpha.astype(np.uint8)
Image.fromarray(rgba).save(OUT / "2027tst-lettering.webp", quality=90, method=6)
