// Whether "Snap it" can open a camera. Phones and tablets honor the file
// input's capture hint and open the back camera; laptops ignore it and show a
// file picker, so there the action is "Add a photo" (a screenshot works well).
export function canSnapWithCamera() {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return window.matchMedia('(any-pointer: coarse)').matches
}

export const snapLabel = () => (canSnapWithCamera() ? 'Snap it' : 'Add a photo')
