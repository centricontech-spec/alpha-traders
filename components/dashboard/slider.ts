"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * One highlight that slides to whichever item inside is chosen. This only measures;
 * member.css draws it from `data-slider`, --x, --y, --w and --h.
 */
export function useSlider<T extends HTMLElement>(chosen: string, value: string) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const place = () => {
      const item = box.querySelector<HTMLElement>(chosen);
      // Nothing chosen here, or the box is not on screen
      if (!item?.offsetWidth) {
        delete box.dataset.slider;
        return;
      }
      box.style.setProperty("--x", `${item.offsetLeft}px`);
      box.style.setProperty("--y", `${item.offsetTop}px`);
      box.style.setProperty("--w", `${item.offsetWidth}px`);
      box.style.setProperty("--h", `${item.offsetHeight}px`);
      box.dataset.slider ??= "still";
    };
    place();
    // From the next frame on, moving it is animated
    const frame = requestAnimationFrame(() => {
      if (box.dataset.slider) box.dataset.slider = "moves";
    });
    const watch = new ResizeObserver(place);
    watch.observe(box);
    const item = box.querySelector(chosen);
    if (item) watch.observe(item);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [chosen, value]);

  return ref;
}
