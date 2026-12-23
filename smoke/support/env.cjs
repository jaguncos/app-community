// Environment contract for the screen smokes. Credentials only come from the environment.
// BASE_URL is required. Allowed hosts are the dev and staging domains declared in the
// "1 · Configure" job of .github/workflows/deploy.yml (single source of the addresses),
// plus loopback. Production is never accepted: smokes write data with the shared test user.
const fs = require('fs');
const path = require('path');

const deployWorkflow = path.join(__dirname, '..', '..', '.github', 'workflows', 'deploy.yml');
const LOOPBACK = ['localhost', '127.0.0.1'];

const resultsDir = path.resolve(
  process.env.SMOKE_RESULTS_DIR || path.join(__dirname, '..', '..', 'smoke-results'),
);
const authStatePath = path.join(resultsDir, '.auth', 'state.json');

function declaredHosts(environments = ['dev', 'staging']) {
  const source = fs.readFileSync(deployWorkflow, 'utf8');
  return environments.flatMap(name => {
    const block = source.match(new RegExp(`^\\s*${name}\\)\\s*$([\\s\\S]*?);;`, 'm'));
    const domain = block && block[1].match(/^\s*DOMAIN=(\S+)\s*$/m);
    return domain ? [new URL(domain[1]).hostname.toLowerCase()] : [];
  });
}

function resolveBaseUrl() {
  const raw = String(process.env.BASE_URL || '').trim().replace(/\/$/, '');
  if (!raw) {
    throw new Error('Set BASE_URL to the published dev or staging address (see the agents-brain-community configuration).');
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`BASE_URL is not a valid URL: ${raw}`);
  }
  const extra = String(process.env.SMOKE_ALLOWED_HOSTS || '')
    .split(',')
    .map(host => host.trim().toLowerCase())
    .filter(Boolean);
  const allowed = [...declaredHosts(), ...LOOPBACK, ...extra];
  if (!allowed.includes(url.hostname.toLowerCase())) {
    throw new Error(
      `BASE_URL host ${url.hostname} is not a dev/staging host declared in deploy.yml. ` +
        'Screen smokes never run against production (SMOKE_ALLOWED_HOSTS adds a validation tenant).',
    );
  }
  return url.origin;
}

function readCredentials() {
  const username = String(process.env.SMOKE_ADMIN_USERNAME || '').trim();
  const password = String(process.env.SMOKE_ADMIN_PASSWORD || '');
  return username && password ? {username, password} : null;
}

module.exports = {resolveBaseUrl, readCredentials, resultsDir, authStatePath, declaredHosts};
