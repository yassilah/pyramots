import { ref } from 'vue'

/**
 * Pointer distance, in pixels, before a press turns into a drag.
 */
const THRESHOLD = 6

/**
 * How far above a finger the dragged tile floats, so the finger does not hide it.
 */
const TOUCH_LIFT = 56

/**
 * Pointer-based drag and drop that works with mouse and touch alike.
 * Drop targets are elements carrying `data-drop`: a cell index, or `pool`.
 */
export function useDragDrop(onDrop: (tileId: string, target: DropTarget) => void) {
   /**
    * Tile being dragged, with where its floating copy sits; drops land under the copy.
    */
   const dragging = ref<{ tileId: string, text: string, x: number, y: number, touch: boolean }>()

   /**
    * Drop target currently under the pointer.
    */
   const hovered = ref<DropTarget>()

   /**
    * Press that may become a drag once the pointer moves far enough.
    */
   let pending: { tileId: string, text: string, x: number, y: number, touch: boolean } | undefined

   /**
    * Set right after a drop so the click that follows the release is ignored.
    */
   let justDropped = false

   /**
    * Starts tracking a press on a tile.
    */
   function start(event: PointerEvent, tileId: string, text: string) {
      if (event.button !== 0)
         return
      pending = { tileId, text, x: event.clientX, y: event.clientY, touch: event.pointerType !== 'mouse' }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', end)
      window.addEventListener('pointercancel', stop)
   }

   /**
    * Follows the pointer and the target below it.
    */
   function move(event: PointerEvent) {
      if (!pending)
         return
      if (!dragging.value && Math.hypot(event.clientX - pending.x, event.clientY - pending.y) < THRESHOLD)
         return
      event.preventDefault()
      dragging.value = { ...pending, x: event.clientX, y: event.clientY - (pending.touch ? TOUCH_LIFT : 0) }
      hovered.value = targetAt(dragging.value.x, dragging.value.y)
   }

   /**
    * Drops the tile on the target under the pointer, if any.
    */
   function end(event: PointerEvent) {
      if (dragging.value) {
         const target = targetAt(event.clientX, event.clientY - (dragging.value.touch ? TOUCH_LIFT : 0))
         if (target !== undefined)
            onDrop(dragging.value.tileId, target)
         justDropped = true
         setTimeout(() => {
            justDropped = false
         })
      }
      stop()
   }

   /**
    * Forgets the current press and its listeners.
    */
   function stop() {
      pending = undefined
      dragging.value = undefined
      hovered.value = undefined
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', stop)
   }

   /**
    * Whether the current click is the release of a drag and should be ignored.
    */
   function isDropClick() {
      return justDropped
   }

   return { dragging, hovered, start, isDropClick }
}

/**
 * Drop target found under a point.
 */
function targetAt(x: number, y: number) {
   const value = document.elementFromPoint(x, y)?.closest('[data-drop]')?.getAttribute('data-drop')
   if (!value)
      return
   return value === 'pool' ? value : Number(value)
}

export type DropTarget = number | 'pool'
