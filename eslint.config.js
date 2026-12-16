const expo = require('eslint-config-expo/flat');
module.exports = [...expo, { ignores: ['node_modules/**', '.expo/**', 'scripts/**', 'tests/**', 'babel.config.js', 'eslint.config.js'] }];
