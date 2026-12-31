// The camera keeps out of walls, and keeps him in sight, from two thousand places.
const { assert } = require('../lib.cjs'), { start, eyes: eyesFn } = require('./hub-city.cjs');
module.exports.run = async (g) => {
  await start(g);
  const cam = await g.eval(() => window.__odyssey.current.debug.cameraBad(2000)); assert(cam.length <= 2, cam.length + ' of 2,000 with the camera in a wall: ' + cam.slice(0, 5).join('; '));
  // and by what's drawn: nothing pressed against the lens, and him in plain sight nearly always (the plan asks for 7 in 10)
  const eyes = await g.eval(eyesFn, { n: 2000 }); assert(eyes.near.length <= 20, eyes.near.length + ' of 2,000 with something right in front of the lens: ' + eyes.near.slice(0, 6).join('; ')); assert(eyes.seen >= 0.95, 'he’s in sight from ' + eyes.seen);
};
