// Copyright 2026 The ThunderID Authors
// SPDX-License-Identifier: Apache-2.0

// Releases the samples through a release pull request. Used by .github/workflows/release.yml and
// release-pr-check.yml. The samples are listed in .github/samples.json.
//
//   plan                The next release. For each sample, the commits since its tag
//                       (`<sample>/v<version>`, or `sample/<path>/v<version>` before this flow) that touched its directory, and the merged pull
//                       request of each. The highest bump among their labels wins: `breaking change`
//                       is a major, `Type/New Feature` a minor, `Type/Bug` and `Type/Improvement` a
//                       patch, and `skip-changelog` alone releases nothing. A pull request with none of
//                       these counts as a patch, so an unlabelled change is never left out.
//   pr [--dry-run]      Opens or updates the `release/main` pull request from the automation bot's fork
//                       (RELEASE_FORK, from .github/actions/bot-fork): sets each sample's version in its
//                       own manifest, writes its CHANGELOG entry with the release-notes action's script,
//                       commits as the bot (signed off) and force-pushes. With nothing to
//                       release it closes the open release pull request. --dry-run commits locally and
//                       prints the pull request; it checks out `release/main`, so use a clean clone.
//   pending             The samples whose version has no tag yet. That only happens once a release pull
//                       request is merged, because release-pr-check.yml stops any other pull request
//                       changing a version. With GITHUB_REPOSITORY set, also the samples whose tag exists
//                       but whose GitHub release does not, so re-running a release that failed after
//                       tagging finishes it.
//   majors <base-sha>   Lists the samples whose major version went up since <base-sha>, for the
//                       two-approval check on a release pull request.
//   notes <path> <ver>  Prints the sample's CHANGELOG entry for that version, the GitHub release body.
//   check <base-sha>    Fails if a sample's version or CHANGELOG.md changed since <base-sha>.
//
// Versions live in each sample's native manifest: package.json (with package-lock.json),
// pubspec.yaml (`1.2.3+N`), build.gradle.kts (`versionName`/`versionCode`) or the Xcode project
// (`MARKETING_VERSION`/`CURRENT_PROJECT_VERSION`). The build number goes up with every release,
// because Android and iOS only accept an upgrade whose build number increased.
//
// Needs the samples' tags in the clone and, for `plan` and `pr`, `gh` authenticated.

import {execFileSync} from 'node:child_process';
import {appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const repo = process.env.GITHUB_REPOSITORY ?? 'thunder-id/samples';
const branch = process.env.RELEASE_BRANCH ?? 'main';
const releaseBranch = `release/${branch}`;
// The automation bot, as its GitHub no-reply address, so its commits pass the DCO check. Its release branch lives in
// its fork, because the organization's rules stop anyone updating or deleting a branch in this repository once it
// is pushed. Without RELEASE_FORK (a local run) the branch is pushed to origin.
const BOT_LOGIN = 'thunder-automation-bot';
const botName = process.env.RELEASE_GIT_USER_NAME ?? BOT_LOGIN;
const botEmail = process.env.RELEASE_GIT_USER_EMAIL ?? `272109929+${BOT_LOGIN}@users.noreply.github.com`;
const fork = process.env.RELEASE_FORK ?? null;
const headOwner = fork ? fork.split('/')[0] : repo.split('/')[0];
const pushTo = fork ? `https://github.com/${fork}.git` : 'origin';
const prTitle = (major) => `[Release] [GitHub Action] [${branch}] Release ThunderID Samples${major ? ' ⚠️ major' : ''}`;

const BUMPS = ['none', 'patch', 'minor', 'major'];
const BUMP_BY_LABEL = {
  'Type/Bug': 'patch',
  'Type/Improvement': 'patch',
  'Type/New Feature': 'minor',
  'breaking change': 'major',
};
const NO_RELEASE_LABEL = 'skip-changelog';

class ReleaseError extends Error {}

const run = (cmd, args, options = {}) =>
  execFileSync(cmd, args, {cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...options}).trim();
const git = (...args) => run('git', args);
const gh = (...args) => run('gh', args);

const samples = () => JSON.parse(readFileSync(join(root, '.github', 'samples.json'), 'utf8'));
// A sample is tagged `<sample>/v<version>`, after its folder name, which is unique across areas
// (`bff-react-express/v1.0.0`). Releases before the release pull request flow were tagged
// `sample/<area>/<sample>/v<version>`; both are read, newest version first, and only the new form is
// written.
const tagOf = (path, version) => `${basename(path)}/v${version}`;

function compareVersions(a, b) {
  const [x, y] = [a, b].map((v) => v.split(/[.-]/).map((part) => (/^\d+$/.test(part) ? Number(part) : part)));
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    if (x[i] === y[i]) continue;
    if (x[i] === undefined) return i === 3 ? 1 : -1;
    if (y[i] === undefined) return i === 3 ? -1 : 1;
    return typeof x[i] === 'number' && typeof y[i] === 'number' ? x[i] - y[i] : String(x[i]) < String(y[i]) ? -1 : 1;
  }
  return 0;
}

function tagsOf(path, {merged = false} = {}) {
  const prefixes = [`${basename(path)}/v`, `sample/${path}/v`];
  return git('tag', '--list', ...prefixes.map((prefix) => `${prefix}*`), ...(merged ? ['--merged', 'HEAD'] : []))
    .split('\n')
    .map((tag) => ({tag, version: tag.slice(tag.lastIndexOf('/v') + 2)}))
    .filter(({tag}) => prefixes.some((prefix) => tag.startsWith(prefix)))
    .sort((a, b) => compareVersions(b.version, a.version));
}
const releaseTag = (path, version) => tagsOf(path).find((entry) => entry.version === version)?.tag ?? null;
const maxBump = (...bumps) => bumps.reduce((a, b) => (BUMPS.indexOf(b) > BUMPS.indexOf(a) ? b : a), 'none');

function bumpForLabels(labels) {
  const fromLabels = maxBump(...labels.map((label) => BUMP_BY_LABEL[label] ?? 'none'));
  if (fromLabels !== 'none') return fromLabels;
  return labels.includes(NO_RELEASE_LABEL) ? 'none' : 'patch';
}

function bumpVersion(version, bump) {
  const [major, minor, patch] = version.split('.').map(Number);
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

// Each manifest kind: where it is, how to read the version from its text, and how to write a new one.
const MANIFESTS = [
  {
    find: (dir) => (existsSync(join(dir, 'package.json')) ? 'package.json' : null),
    read: (text) => JSON.parse(text).version,
    write: null,
  },
  {
    find: (dir) => (existsSync(join(dir, 'pubspec.yaml')) ? 'pubspec.yaml' : null),
    read: (text) => /^version:\s*([0-9.]+)/m.exec(text)?.[1],
    write: (text, version) =>
      text.replace(/^version:\s*([0-9.]+)(?:\+(\d+))?/m, (_, __, build) => `version: ${version}+${Number(build ?? 0) + 1}`),
  },
  {
    find: (dir) => {
      const file = join(dir, 'build.gradle.kts');
      return existsSync(file) && /versionName = "/.test(readFileSync(file, 'utf8')) ? 'build.gradle.kts' : null;
    },
    read: (text) => /^\s*versionName = "([^"]+)"/m.exec(text)?.[1],
    write: (text, version) =>
      text
        .replace(/^(\s*versionName = )"[^"]+"/m, `$1"${version}"`)
        .replace(/^(\s*versionCode = )(\d+)/m, (_, prefix, code) => `${prefix}${Number(code) + 1}`),
  },
  {
    find: (dir) => {
      const project = existsSync(dir) ? readdirSync(dir).find((name) => name.endsWith('.xcodeproj')) : null;
      return project && existsSync(join(dir, project, 'project.pbxproj')) ? join(project, 'project.pbxproj') : null;
    },
    read: (text) => /^\s*MARKETING_VERSION = ([^;]+);/m.exec(text)?.[1],
    write: (text, version) =>
      text
        .replace(/^(\s*MARKETING_VERSION = )[^;]+;/gm, `$1${version};`)
        .replace(/^(\s*CURRENT_PROJECT_VERSION = )(\d+);/gm, (_, prefix, build) => `${prefix}${Number(build) + 1};`),
  },
];

function manifestOf(path) {
  const dir = join(root, path);
  for (const kind of MANIFESTS) {
    const file = kind.find(dir);
    if (file) return {...kind, file: join(path, file)};
  }
  throw new ReleaseError(`${path} has no version manifest (package.json, pubspec.yaml, build.gradle.kts, *.xcodeproj).`);
}

function versionAt(path, ref) {
  const manifest = manifestOf(path);
  const text = ref ? git('show', `${ref}:${manifest.file}`) : readFileSync(join(root, manifest.file), 'utf8');
  const version = manifest.read(text);
  if (!version) throw new ReleaseError(`No version found in ${manifest.file}.`);
  return version;
}

function setVersion(path, version) {
  const manifest = manifestOf(path);
  if (!manifest.write) {
    run('npm', ['version', version, '--no-git-tag-version', '--ignore-scripts', '--allow-same-version'], {cwd: join(root, path)});
  } else {
    const file = join(root, manifest.file);
    writeFileSync(file, manifest.write(readFileSync(file, 'utf8'), version));
  }
  const lock = join(path, 'package-lock.json');
  return [manifest.file, ...(existsSync(join(root, lock)) ? [lock] : [])];
}

function baselineTag(path, version) {
  return releaseTag(path, version) ?? tagsOf(path, {merged: true})[0]?.tag;
}

function pullRequestsFor(shas) {
  const [owner, name] = repo.split('/');
  const byCommit = new Map();
  for (let i = 0; i < shas.length; i += 50) {
    const batch = shas.slice(i, i + 50);
    const fields = batch
      .map(
        (sha, j) =>
          `c${j}: object(oid: "${sha}") { ... on Commit { associatedPullRequests(first: 10) { nodes {` +
          ' number title url merged baseRefName headRefName labels(first: 50) { nodes { name } } } } } }',
      )
      .join('\n');
    const out = gh('api', 'graphql', '-f', `query={ repository(owner: "${owner}", name: "${name}") { ${fields} } }`);
    const data = JSON.parse(out).data.repository;
    batch.forEach((sha, j) => {
      const merged = (data[`c${j}`]?.associatedPullRequests.nodes ?? []).filter((pr) => pr.merged);
      byCommit.set(sha, merged.find((pr) => pr.baseRefName === branch) ?? merged[0] ?? null);
    });
  }
  return byCommit;
}

function plan() {
  const list = samples();
  const shasByPath = new Map();
  for (const sample of list) {
    const since = baselineTag(sample.path, versionAt(sample.path));
    const range = since ? `${since}..HEAD` : 'HEAD';
    shasByPath.set(sample.path, git('log', '--format=%H', range, '--', sample.path).split('\n').filter(Boolean));
  }
  const allShas = [...new Set([...shasByPath.values()].flat())];
  const prBySha = allShas.length > 0 ? pullRequestsFor(allShas) : new Map();

  return list.flatMap((sample) => {
    const pulls = new Map();
    for (const sha of shasByPath.get(sample.path)) {
      const pr = prBySha.get(sha);
      if (pr && !pr.headRefName.startsWith('release/')) pulls.set(pr.number, pr);
    }
    const prs = [...pulls.values()]
      .map((pr) => ({bump: bumpForLabels(pr.labels.nodes.map((label) => label.name)), number: pr.number, title: pr.title}))
      .filter((pr) => pr.bump !== 'none')
      .sort((a, b) => a.number - b.number);
    if (prs.length === 0) return [];
    const bump = maxBump(...prs.map((pr) => pr.bump));
    const currentVersion = versionAt(sample.path);
    return [{...sample, bump, currentVersion, prs, version: bumpVersion(currentVersion, bump)}];
  });
}

// Whether a tag has a GitHub release. Only asked for tags this flow made; the older `sample/` releases are left
// alone.
function hasGitHubRelease(tag) {
  try {
    run('gh', ['release', 'view', tag, '--repo', repo, '--json', 'tagName'], {stdio: ['ignore', 'pipe', 'pipe']});
    return true;
  } catch (error) {
    if (/release not found/i.test(String(error.stderr))) return false;
    throw error;
  }
}

function pending() {
  return samples()
    .map((sample) => ({...sample, version: versionAt(sample.path)}))
    .filter((sample) => {
      const tag = releaseTag(sample.path, sample.version);
      if (tag === null) return true;
      return Boolean(process.env.GITHUB_REPOSITORY) && tag === tagOf(sample.path, sample.version) && !hasGitHubRelease(tag);
    })
    .map((sample) => ({...sample, tag: tagOf(sample.path, sample.version)}));
}

function majors(baseSha) {
  return samples().flatMap((sample) => {
    let before;
    try {
      before = versionAt(sample.path, baseSha);
    } catch {
      return [];
    }
    const after = versionAt(sample.path);
    return Number(after.split('.')[0]) > Number(before.split('.')[0]) ? [`${sample.path}: ${before} → ${after}`] : [];
  });
}

function changelogSection(path, version) {
  const file = join(root, path, 'CHANGELOG.md');
  if (!existsSync(file)) return '';
  const lines = readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((line) => line.trim() === `## ${version}`);
  if (start === -1) return '';
  const end = lines.findIndex((line, i) => i > start && /^## /.test(line));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join('\n')
    .trim();
}

function openReleasePr() {
  const out = gh('pr', 'list', '--repo', repo, '--head', releaseBranch, '--base', branch, '--state', 'open', '--json', 'number,headRepositoryOwner');
  return JSON.parse(out).find((pr) => pr.headRepositoryOwner?.login === headOwner)?.number ?? null;
}

// A sample that checks its own formatting (`npm run format:check`, as the PR Builder runs it) gets the files the
// release wrote formatted with its own Prettier setup. GitHub's notes and a changed line length would otherwise
// fail that check on the release pull request.
function formatReleaseFiles(path, files) {
  const cwd = join(root, path);
  const manifest = join(cwd, 'package.json');
  if (!existsSync(manifest) || !JSON.parse(readFileSync(manifest, 'utf8')).scripts?.['format:check']) return;
  const own = files
    .filter((file) => file.startsWith(`${path}/`) && existsSync(join(root, file)))
    .map((file) => file.slice(path.length + 1));
  if (own.length === 0) return;
  if (!existsSync(join(cwd, 'node_modules'))) run('npm', ['ci', '--no-audit', '--no-fund', '--ignore-scripts'], {cwd});
  run('npx', ['--no-install', 'prettier', '--write', '--ignore-unknown', ...own], {cwd});
}

function releasePr(dryRun) {
  const next = plan();
  if (next.length === 0) {
    const number = openReleasePr();
    console.log(number === null ? 'Nothing to release.' : `Nothing to release. Closing #${number}.`);
    if (number !== null && !dryRun) {
      gh('pr', 'close', String(number), '--repo', repo, '--comment', 'Nothing left to release.');
      if (fork) git('push', pushTo, '--delete', releaseBranch);
    }
    return;
  }

  const workDir = process.env.RUNNER_TEMP ?? join(tmpdir(), 'thunderid-samples-release');
  mkdirSync(workDir, {recursive: true});
  git('checkout', '-B', releaseBranch);

  const files = [];
  const notes = [];
  for (const sample of next) {
    const written = [...setVersion(sample.path, sample.version), join(sample.path, 'CHANGELOG.md')];
    files.push(...written);
    const notesFile = join(workDir, `${sample.path.replaceAll('/', '__')}.md`);
    execFileSync('node', [join('.github', 'actions', 'release-notes', 'release-notes.mjs'), sample.path, sample.version, notesFile], {
      cwd: root,
      env: {...process.env, GITHUB_REPOSITORY: repo, GITHUB_REF_NAME: branch},
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    formatReleaseFiles(sample.path, written);
    notes.push(
      `<details><summary><b>${sample.emoji} ${sample.path}@${sample.version}</b></summary>\n\n` +
        `${readFileSync(notesFile, 'utf8').trim()}\n\n</details>`,
    );
  }

  const majors = next.filter((sample) => sample.bump === 'major');
  const title = prTitle(majors.length > 0);
  git('add', ...files);
  run('git', [
    '-c', `user.name=${botName}`,
    '-c', `user.email=${botEmail}`,
    'commit',
    '-m', prTitle(false),
    '-m', next.map((sample) => `- ${sample.path}@${sample.version}`).join('\n'),
    '-m', `Signed-off-by: ${botName} <${botEmail}>`,
  ]);

  const body = [
    'Merging this pull request tags the samples below, packs each one into a source zip and creates its GitHub release.',
    "It is updated on every merge to `main`. Edit a pull request's labels and re-run the 🚀 Release workflow to change a bump.",
    '',
    ...(majors.length > 0
      ? [
          '> [!WARNING]',
          `> This is a major release of ${majors.map((sample) => `\`${sample.path}\``).join(', ')}. It needs a second approval before it can be merged.`,
          '',
        ]
      : []),
    '| Sample | Current | Next | Bump | Pull requests |',
    '|---|---|---|---|---|',
    ...next.map(
      (sample) =>
        `| ${sample.emoji} \`${sample.path}\` | ${sample.currentVersion} | **${sample.version}** | ${sample.bump} | ` +
        `${sample.prs.map((pr) => `#${pr.number}`).join(', ')} |`,
    ),
    '',
    '## Release notes',
    '',
    ...notes,
    '',
  ].join('\n');
  const bodyFile = join(workDir, 'release-pr.md');
  writeFileSync(bodyFile, body);

  if (dryRun) {
    console.log(`--dry-run: committed to ${releaseBranch} locally. Pull request "${title}":\n\n${body}`);
    return;
  }
  git('push', '--force', pushTo, `HEAD:refs/heads/${releaseBranch}`);
  const number = openReleasePr();
  if (number === null) {
    gh('pr', 'create', '--repo', repo, '--base', branch, '--head', `${headOwner}:${releaseBranch}`, '--title', title, '--body-file', bodyFile, '--label', 'skip-changelog');
  } else {
    gh('pr', 'edit', String(number), '--repo', repo, '--title', title, '--body-file', bodyFile);
  }
}

function check(baseSha) {
  const changed = [];
  for (const sample of samples()) {
    let before;
    try {
      before = versionAt(sample.path, baseSha);
    } catch {
      continue;
    }
    const after = versionAt(sample.path);
    if (before !== after) changed.push(`${sample.path}: ${before} → ${after}`);
    if (git('diff', '--name-only', baseSha, 'HEAD', '--', join(sample.path, 'CHANGELOG.md'))) {
      changed.push(`${sample.path}/CHANGELOG.md`);
    }
  }
  if (changed.length > 0) {
    throw new ReleaseError(
      `Versions and CHANGELOGs are changed only by the release pull request:\n${changed.map((line) => `  - ${line}`).join('\n')}\n` +
        'Label this pull request instead (Type/Bug, Type/Improvement, Type/New Feature, breaking change); the release pull request picks the version.',
    );
  }
  console.log('No sample versions or CHANGELOGs changed.');
}

function output(key, value) {
  console.log(JSON.stringify(value, null, 2));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${JSON.stringify(value)}\n`);
}

const [mode, ...args] = process.argv.slice(2);
try {
  if (mode === 'plan') output('plan', plan());
  else if (mode === 'pending') output('pending', pending());
  else if (mode === 'pr') releasePr(args.includes('--dry-run'));
  else if (mode === 'notes') process.stdout.write(changelogSection(args[0], args[1]) || 'See CHANGELOG.md.');
  else if (mode === 'check') check(args[0]);
  else if (mode === 'majors') output('majors', majors(args[0]));
  else throw new ReleaseError('Usage: node .github/scripts/release.mjs <plan|pr|pending|notes|check|majors> [...]');
} catch (error) {
  if (!(error instanceof ReleaseError)) throw error;
  console.error(`❌ ${error.message}`);
  process.exit(1);
}
