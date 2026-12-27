"""前景遮挡切。两机位、前景均为同宽高 uint8 RGB，前景取本场景实物。"""
import numpy as np
import cv2


def occlude(before, after, foreground, progress, *, reverse=False):
    """progress 从 0 到 1。中点完全遮住两机位，过中点才切到 after。"""
    if before.shape != after.shape or before.shape != foreground.shape or before.ndim != 3 or before.shape[2] != 3:
        raise ValueError("三张输入需同尺寸 RGB")
    if progress <= 0:
        return before.copy()
    if progress >= 1:
        return after.copy()
    h, w = before.shape[:2]
    scale = w / 1920
    stone = cv2.resize(foreground, (round(w * 1.29), h), interpolation=cv2.INTER_CUBIC)
    stone = cv2.GaussianBlur(stone, (0, 0), 5 * scale, sigmaY=1.4 * scale)
    left = round(w * (1.10 - 2.49 * (1 - progress if reverse else progress)))
    x = np.arange(w) - left
    y = np.arange(h)[:, None] / h
    a = (np.sin(y * 4.8) * .028 + np.sin(y * 13.4) * .012) * w
    b = (np.cos(y * 7.3) * .015) * w
    inside = np.minimum(x - a, stone.shape[1] - 1 + b - x)
    mask = np.clip(.5 + inside / (37 * scale), 0, 1)[..., None].astype(np.float32)
    take = stone[:, np.clip(x, 0, stone.shape[1] - 1)]
    return np.rint((before if progress < .5 else after) * (1 - mask) + take * mask).astype(np.uint8)
