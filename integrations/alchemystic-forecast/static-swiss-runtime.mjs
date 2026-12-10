import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const sourceRepository = 'https://github.com/aloistr/swisseph.git';
const sourceRevision = '175e1fcb3108bcd5c0d146c803f51dcf23508012';
const dataRevision = '85e65da01dce506bd0ec044ad3e39ab6d144d82b';
const dataDigests = {
  'sepl_18.se1': 'ca1393ceab3a44fbc895887cf789c68819ae6a1cbc9b22225872dbe4ccd99a66',
  'semo_18.se1': '1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7',
  'seas_18.se1': 'a2cd8fc33807c78ca9a700c91c2e042258b12fc4796519e00781440b5ad8b2e2',
};

export function requireProfessionalStaticBuild(env) {
  if (env.SWISS_EPHEMERIS_LICENSE_ACKNOWLEDGED !== 'professional') {
    throw new Error('Static forecast generation requires the Professional Swiss Ephemeris configuration.');
  }
  if (!env.ALCHEMYSTIC_STATIC_SWISS_RUNTIME_DIR) {
    throw new Error('The static forecast needs its pinned Swiss Ephemeris build directory.');
  }
  return resolve(env.ALCHEMYSTIC_STATIC_SWISS_RUNTIME_DIR);
}

async function sha256(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

export async function verifiedStaticSwissRuntime(directory) {
  const sourceDirectory = join(directory, 'swisseph');
  const binaryPath = join(sourceDirectory, 'swetest');
  const ephemerisPath = join(directory, 'ephe');
  const git = (args) => execFileSync('git', ['-C', sourceDirectory, ...args], { encoding: 'utf8' }).trim();
  if (git(['remote', 'get-url', 'origin']) !== sourceRepository || git(['rev-parse', 'HEAD']) !== sourceRevision) {
    throw new Error('The static forecast Swiss Ephemeris source does not match the reviewed checkout.');
  }
  git(['diff', '--quiet', 'HEAD', '--']);

  for (const [filename, expected] of Object.entries(dataDigests)) {
    if (await sha256(join(ephemerisPath, filename)) !== expected) {
      throw new Error(`The pinned Swiss Ephemeris data hash does not match for ${filename}.`);
    }
  }
  return {
    binaryPath,
    ephemerisPath,
    evidence: {
      licenseMode: 'professional',
      version: '2.10.03',
      upstreamSourceRevision: sourceRevision,
      upstreamDataRevision: dataRevision,
      binarySha256: await sha256(binaryPath),
      dataSha256: dataDigests,
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const directory = requireProfessionalStaticBuild(process.env);
  const sourceDirectory = join(directory, 'swisseph');
  const ephemerisPath = join(directory, 'ephe');
  await mkdir(sourceDirectory, { recursive: true });
  execFileSync('git', ['-C', sourceDirectory, 'init', '--quiet'], { stdio: 'inherit' });
  execFileSync('git', ['-C', sourceDirectory, 'remote', 'add', 'origin', sourceRepository], { stdio: 'inherit' });
  execFileSync('git', ['-C', sourceDirectory, 'fetch', '--quiet', '--no-tags', '--depth=1', 'origin', sourceRevision], { stdio: 'inherit' });
  execFileSync('git', ['-C', sourceDirectory, 'checkout', '--quiet', '--detach', sourceRevision], { stdio: 'inherit' });
  execFileSync('make', ['-C', sourceDirectory, 'swetest'], { stdio: 'inherit' });
  await mkdir(ephemerisPath);
  for (const filename of Object.keys(dataDigests)) {
    execFileSync('curl', [
      '--fail', '--location', '--silent', '--show-error',
      `https://raw.githubusercontent.com/aloistr/swisseph/${dataRevision}/ephe/${filename}`,
      '--output', join(ephemerisPath, filename),
    ], { stdio: 'inherit' });
  }
  await verifiedStaticSwissRuntime(directory);
}
