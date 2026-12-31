// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'grotto', name: "The Still Grotto", lamps: 4 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
