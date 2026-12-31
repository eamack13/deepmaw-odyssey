// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'deep', name: "The Deep", lamps: 0 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
