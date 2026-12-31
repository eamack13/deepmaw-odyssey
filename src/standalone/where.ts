// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'armada', name: "The Grey Armada", lamps: 9 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
