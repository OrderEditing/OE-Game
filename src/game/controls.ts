export const directions = ['left', 'up', 'down', 'right'] as const;
export const held = new Set<typeof directions[number]>();
let edit = false;

export const requestEdit = () => { edit = true; };

export function consumeEdit() {
  const pending = edit;
  edit = false;
  return pending;
}

export function resetControls() {
  held.clear();
  edit = false;
}
