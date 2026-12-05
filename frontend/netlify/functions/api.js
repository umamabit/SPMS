// The NestJS backend, deployed as a Netlify Function. netlify.toml routes /api/* here.
// It is the compiled backend (backend/dist), built by the `build:netlify` script before deploy.
module.exports = require('../../../backend/dist/src/serverless.js');
