import next from 'eslint-config-next';

const config = [...next, { ignores: ['.next/', 'viewer/', 'node_modules/'] }];
export default config;
