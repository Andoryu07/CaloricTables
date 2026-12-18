import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { Box, Typography } from "@mui/material";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { vibrate } from "../native/device";
import { texts } from "../translations/cs";

interface SwipeableRowProps {
  children: ReactNode;
  onDelete: () => void;
}

const startDistance = 12;
const actionShare = 0.35;

/** A list row that is deleted by swiping it to the left. */
export function SwipeableRow({ children, onDelete }: SwipeableRowProps) {
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const gesture = useRef<{ x: number; y: number; width: number; isHorizontal: boolean } | null>(null);
  const hasCrossed = useRef(false);
  const suppressClick = useRef(false);

  function reset() {
    gesture.current = null;
    hasCrossed.current = false;
    setIsDragging(false);
    setOffset(0);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    gesture.current = {
      x: event.clientX,
      y: event.clientY,
      width: event.currentTarget.offsetWidth,
      isHorizontal: false,
    };
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const current = gesture.current;
    if (!current) {
      return;
    }
    const deltaX = event.clientX - current.x;
    const deltaY = event.clientY - current.y;
    if (!current.isHorizontal) {
      if (Math.abs(deltaX) < startDistance && Math.abs(deltaY) < startDistance) {
        return;
      }
      if (Math.abs(deltaY) >= Math.abs(deltaX)) {
        gesture.current = null;
        return;
      }
      current.isHorizontal = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
    }
    setOffset(Math.min(0, deltaX));
    const crossed = -deltaX > current.width * actionShare;
    if (crossed !== hasCrossed.current) {
      hasCrossed.current = crossed;
      if (crossed) {
        vibrate("medium");
      }
    }
  }

  function pointerUp() {
    const current = gesture.current;
    if (!current?.isHorizontal) {
      gesture.current = null;
      return;
    }
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 50);
    if (!hasCrossed.current) {
      reset();
      return;
    }
    gesture.current = null;
    setIsDragging(false);
    setOffset(-current.width);
    window.setTimeout(() => {
      onDelete();
      reset();
    }, 180);
  }

  return (
    <Box sx={{ position: "relative", overflow: "hidden" }}>
      {offset !== 0 && (
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 1,
            px: 2.5,
            color: "common.white",
            bgcolor: "error.main",
          }}
        >
          <Typography sx={{ fontWeight: 700 }}>{texts.common.delete}</Typography>
          <DeleteOutlineRoundedIcon />
        </Box>
      )}
      <Box
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={reset}
        onClickCapture={(event) => {
          if (suppressClick.current) {
            event.stopPropagation();
            event.preventDefault();
          }
        }}
        sx={{
          position: "relative",
          bgcolor: "background.paper",
          touchAction: "pan-y",
          transform: `translateX(${offset}px)`,
          transition: isDragging ? "none" : "transform 0.18s ease-out",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
