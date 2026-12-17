import noLiteralText from './no-literal-text.js';
import noNetwork from './no-network.js';
import { scriptRule, styleRule } from './no-raw-colors.js';

export default {
  rules: {
    'no-literal-text': noLiteralText,
    'no-network': noNetwork,
    'no-raw-colors': scriptRule,
    'no-raw-colors-css': styleRule,
  },
};
