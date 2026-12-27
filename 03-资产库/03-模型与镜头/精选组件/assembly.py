"""从 Foundry CAD 装配提取。仅给新建、无父级的空物体打关键帧，子件共用此枢轴。"""
from mathutils import Vector, Quaternion


def assemble(pivot, home, apart, axis, lift, *, start=1, span=54, index=0, size=1.0):
    """home、apart 为世界坐标，axis 沿视线，lift 为悬停偏移向量。size 为原场景归一化尺寸。"""
    if pivot.parent or pivot.animation_data or span < 24:
        raise ValueError("请用未动画的独立枢轴，并给装配留出至少 24 帧")
    home, apart, lift, axis = map(Vector, (home, apart, lift, axis))
    if not axis.length or apart == home:
        raise ValueError("请指定旋转轴和不同的展开位置")
    pivot.rotation_mode = 'QUATERNION'
    burst = 10 + index % 5
    release = 16 + index % 5
    land = (32 if size > 4 else 42 if size > 1.1 else 51) + index % 4
    spin = (.04 + (index % 7) * .018) * (1 if index % 2 else -1)
    delta = apart - home
    for tick, pos, angle in [
        (1, home, 0), (burst, apart, 0), (release, apart + lift, spin * .2),
        (round((release + land) / 2), home + delta * .48 + lift * .8, spin),
        (land - 4, home + delta * .045, spin * .08), (land, home, 0),
    ]:
        frame = start + round((tick - 1) * span / 54)
        pivot.location = pos
        pivot.rotation_quaternion = Quaternion(axis, angle)
        pivot.keyframe_insert('location', frame=frame)
        pivot.keyframe_insert('rotation_quaternion', frame=frame)
    return frame
