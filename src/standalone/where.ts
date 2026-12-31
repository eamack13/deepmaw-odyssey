// Imported before anything else: this game alone, with a save of its own.
export const ALONE = { id: 'rush', name: "The Rush", lamps: 5 };
if (!navigator.webdriver) (globalThis as { __alone?: string }).__alone = '.' + ALONE.id;
