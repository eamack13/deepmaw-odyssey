// Skyward: the last two launch sites, with Cass's race over the Ancient Deep (the flying itself is in 16-zones).
const { flyZones } = require('./16-zones.cjs');
module.exports.options = require('./07-skyward.cjs').options;
module.exports.run = (g) => flyZones(g, [4, 5]);
