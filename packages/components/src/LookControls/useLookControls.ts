import {
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type PointerEvent,
  type RefCallback,
} from "react";

const STEP = 1.25;
const TURN = Math.PI / 4;
const TAP = 8;
type Point = { x: number; y: number; dragged: boolean };
function distance(points: Map<number, Point>) {
  const [a, b] = points.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** A sport can supply additional presets, such as "gloves" or "waist". */
export type LookFocus<F extends string = never> = "head" | "full" | F;
export interface LookOptions<F extends string = never> {
  initialFocus?: LookFocus<F>;
  focus?: LookFocus<F>;
  onFocusChange?: (focus: LookFocus<F>) => void;
  onReset?: () => void;
  /** Multipliers relative to the chosen frame. */
  minZoom?: number;
  maxZoom?: number;
  disabled?: boolean;
  label?: string;
}

export interface LookSurfaceProps extends HTMLAttributes<HTMLElement> {
  ref: RefCallback<HTMLElement>;
  "data-testid": string;
  "data-zoom": number;
  "data-turn": number;
  "data-focus": string;
}

/** Bind the surface to the preview only. The renderer owns the camera and consumes radians and scale. */
export function useLookControls<F extends string = never>({
  initialFocus = "full",
  focus: controlled,
  onFocusChange,
  onReset,
  minZoom = 1,
  maxZoom = 3,
  disabled = false,
  label = "Uniform preview",
}: LookOptions<F> = {}) {
  const min = Number.isFinite(minZoom) && minZoom > 0 ? Math.min(minZoom, 1) : 1;
  const max = Number.isFinite(maxZoom) ? Math.max(maxZoom, 1) : 3;
  const clamp = useCallback((n: number) => Math.max(min, Math.min(max, n)), [min, max]);
  const [frame, setFrame] = useState<LookFocus<F>>(initialFocus);
  const focus = controlled ?? frame;
  const [scale, setScale] = useState(1);
  const [turn, setTurn] = useState(0);
  const zoom = clamp(scale);
  const pointers = useRef(new Map<number, Point>());

  const setFocus = useCallback(
    (next: LookFocus<F>) => {
      setFrame(next);
      setScale(1);
      onFocusChange?.(next);
    },
    [onFocusChange],
  );
  const reset = useCallback(() => {
    pointers.current.clear();
    setTurn(0);
    setFocus(initialFocus);
    onReset?.();
  }, [initialFocus, setFocus, onReset]);
  const rotate = (step: -1 | 1) => setTurn((angle) => angle + step * TURN);
  const setZoom = (next: number) => {
    if (Number.isFinite(next)) setScale(clamp(next));
  };
  const multiply = useCallback(
    (factor: number) => setScale((value) => clamp(clamp(value) * factor)),
    [clamp],
  );
  const zoomIn = () => multiply(STEP);
  const zoomOut = () => multiply(1 / STEP);

  // React's delegated wheel handler is passive. Only consume plain wheel events on the
  // focused preview. Leave Ctrl+wheel (including trackpad page zoom) to the browser.
  const surface = useRef<HTMLElement | null>(null);
  const wheel = useCallback(
    (event: WheelEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.defaultPrevented ||
        !event.deltaY ||
        surface.current?.ownerDocument.activeElement !== surface.current
      )
        return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 240 : 1;
      const delta = Math.max(-240, Math.min(240, event.deltaY * unit));
      event.preventDefault();
      multiply(Math.exp(-delta * 0.0012));
    },
    [multiply],
  );
  const ref = useCallback(
    (node: HTMLElement | null) => {
      // Ref cleanup runs on unmount and whenever the surface becomes inactive.
      if (node === null) {
        surface.current?.removeEventListener("wheel", wheel);
        pointers.current.clear();
      } else if (!disabled) {
        node.addEventListener("wheel", wheel, { passive: false });
      }
      surface.current = node;
    },
    [disabled, wheel],
  );

  function release(event: PointerEvent<HTMLElement>) {
    pointers.current.delete(event.pointerId);
  }
  const surfaceProps: LookSurfaceProps = {
    ref,
    tabIndex: disabled ? undefined : 0,
    role: "img",
    "aria-label": label,
    "aria-description": disabled
      ? undefined
      : "Drag or press left and right to turn. Pinch or use plus and minus to zoom. Home resets the view.",
    "data-testid": "look-surface",
    "data-zoom": zoom,
    "data-turn": turn,
    "data-focus": focus,
    style: disabled ? undefined : { touchAction: "none", userSelect: "none", cursor: "grab" },
    onPointerDown(event) {
      if (disabled || event.button !== 0 || event.defaultPrevented) return;
      const element = event.currentTarget;
      element.focus({ preventScroll: true });
      element.setPointerCapture?.(event.pointerId);
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY, dragged: false });
    },
    onPointerMove({ pointerId, clientX: x, clientY: y, currentTarget }) {
      const points = pointers.current;
      const previous = points.get(pointerId);
      if (disabled || !previous) return;
      const dx = x - previous.x;
      if (points.size === 1 && !previous.dragged && Math.abs(dx) < TAP) return;
      const before = points.size === 2 ? distance(points) : 0;
      points.set(pointerId, { x, y, dragged: true });
      if (points.size === 1) {
        const delta = (dx * Math.PI) / Math.max(1, currentTarget.clientWidth);
        setTurn((angle) => angle + delta);
      } else if (before > 0) {
        multiply(distance(points) / before);
      }
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
    onKeyDown(event) {
      if (
        disabled ||
        event.target !== event.currentTarget ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      switch (event.key) {
        case "ArrowLeft":
          rotate(-1);
          break;
        case "ArrowRight":
          rotate(1);
          break;
        case "ArrowUp":
        case "+":
        case "=":
          zoomIn();
          break;
        case "ArrowDown":
        case "-":
          zoomOut();
          break;
        case "0":
        case "Home":
          reset();
          break;
        default:
          return;
      }
      event.preventDefault();
      event.stopPropagation();
    },
  };
  return {
    surfaceProps,
    focus,
    setFocus,
    turn,
    setTurn,
    rotate,
    zoom,
    setZoom,
    zoomIn,
    zoomOut,
    canZoomIn: zoom < max,
    canZoomOut: zoom > min,
    reset,
    disabled,
  };
}
export type LookController<F extends string = never> = ReturnType<typeof useLookControls<F>>;
