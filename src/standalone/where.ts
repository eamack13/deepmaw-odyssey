// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'undertow', name: "The Undertow", lamps: 7 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
