import {test} from 'node:test';
import assert from 'node:assert/strict';
import {toolsOrigin} from '../scripts/preview-tools-origin.mjs';
test('verified payment preview is branch-only and explicit origin always wins',()=>{
 assert.equal(toolsOrigin({}), 'https://sugu-henkan-tools.pages.dev');
 assert.equal(toolsOrigin({CF_PAGES_BRANCH:'main'}), 'https://sugu-henkan-tools.pages.dev');
 assert.equal(toolsOrigin({CF_PAGES_BRANCH:'unverified-review'}), 'https://sugu-henkan-tools.pages.dev');
 assert.equal(toolsOrigin({CF_PAGES_BRANCH:'codex/payment-check-core-20261209'}), 'https://codex-payment-check-core-202.sugu-henkan-tools.pages.dev');
 assert.equal(toolsOrigin({CF_PAGES_BRANCH:'codex/payment-check-core-20261209',TOOLS_ORIGIN:'https://chosen.example'}), 'https://chosen.example');
 assert.equal(toolsOrigin({CF_PAGES_BRANCH:'main',TOOLS_ORIGIN:'https://chosen.example'}), 'https://chosen.example');
});
