import { type PointerEvent, useCallback, useEffect, useRef } from "react";

/**
 * Drag the HUD bar by moving the whole BrowserWindow through IPC.
 *
 * Used on Linux X11, where the overlay window is compact (it cannot use mouse
 * passthrough) and `-webkit-app-region: drag` is unreliable on a
 * `focusable:false` window. Instead of translating content inside the window,
 * we stream the cursor's screen position to the main process, which repositions
 * the window via `BrowserWindow.setBounds()` (honoured on X11).
 */
export function useHudBarWindowDrag() {
	const draggingPointerRef = useRef<number | null>(null);

	const endDrag = useCallback((event: PointerEvent<HTMLDivElement>) => {
		if (draggingPointerRef.current !== event.pointerId) {
			return;
		}
		draggingPointerRef.current = null;
		window.electronAPI?.hudOverlayDrag?.("end", event.screenX, event.screenY);
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
	}, []);

	const handleHudBarPointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
		if (event.button !== 0) {
			return;
		}
		// Keep pointermove flowing to this element even when the cursor outruns
		// the window while it is being repositioned by the main process.
		event.currentTarget.setPointerCapture(event.pointerId);
		draggingPointerRef.current = event.pointerId;
		window.electronAPI?.hudOverlayDrag?.("start", event.screenX, event.screenY);
	}, []);

	const handleHudBarPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
		if (draggingPointerRef.current !== event.pointerId) {
			return;
		}
		window.electronAPI?.hudOverlayDrag?.("move", event.screenX, event.screenY);
	}, []);

	const handleHudBarPointerUp = useCallback(
		(event: PointerEvent<HTMLDivElement>) => {
			endDrag(event);
		},
		[endDrag],
	);

	useEffect(() => {
		return () => {
			draggingPointerRef.current = null;
		};
	}, []);

	return {
		handleHudBarPointerDown,
		handleHudBarPointerMove,
		handleHudBarPointerUp,
	};
}
