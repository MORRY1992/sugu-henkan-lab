// Only this accepted review branch has a verified tools preview alias.
export function toolsOrigin(env = process.env) {
 if (env.TOOLS_ORIGIN) return env.TOOLS_ORIGIN;
 if (env.CF_PAGES_BRANCH === 'codex/payment-check-core-20261209') return 'https://codex-payment-check-core-202.sugu-henkan-tools.pages.dev';
 return 'https://sugu-henkan-tools.pages.dev';
}
