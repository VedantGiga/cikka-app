/**
 * Minimum comfortable touch target: 44pt (iOS HIG) / 48dp (Material). Visuals stay small; the tap area grows.
 *
 *   <Pressable style={styles.iconBtn} hitSlop={hitSlopFor(32)}>     // 32px icon -> 44px tap area
 */
export const MIN_TOUCH_TARGET = 44;

/** hitSlop that grows a `size`-px control to at least MIN_TOUCH_TARGET in each direction. */
export const hitSlopFor = (size: number) => {
  const slop = Math.max(0, Math.ceil((MIN_TOUCH_TARGET - size) / 2));
  return { top: slop, bottom: slop, left: slop, right: slop };
};

/** Common cases */
export const HIT_SLOP_44 = hitSlopFor(28);
export const HIT_SLOP_ICON_24 = hitSlopFor(24);
