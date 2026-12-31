// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'skyward', name: "Skyward", lamps: 3 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
