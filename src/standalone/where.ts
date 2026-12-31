// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'smallworld', name: "The Small World", lamps: 11 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
