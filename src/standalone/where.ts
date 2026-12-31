// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'refraction', name: "The Refraction", lamps: 12 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
