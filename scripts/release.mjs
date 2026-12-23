#!/usr/bin/env node
// 发布助手 —— 把"发版"的机械尾巴一条命令跑完。
//
//   node scripts/release.mjs <版本号> [--notes <文件>] [--dry-run] [--skip-checks]
//   node scripts/release.mjs <版本号> --prepare   先把 package.json 与 CHANGELOG 骨架写好
//   node scripts/release.mjs <版本号> --resume    前 5 步已成功、6/7 步挂了：只补打包与 Release
//
// 做什么：
//   1) 前置校验：仓库根、版本号格式与递增、tag 未占用、engines.dsh 合法、CHANGELOG 有该版本小节
//   2) 构建 + 回归：node build.cjs → node --check → patch-semantics → host-api-smoke
//   3) 提交版本号与 CHANGELOG（chore: release <版本>）→ 打附注 tag → 推 main 与 tag
//   4) npm pack 到 temp/ → gh release create（正文默认取 CHANGELOG 该版本小节）
//   5) 打印装完后该重启还是该刷新（按本次改动文件判定）
//
// 不做什么：不替你写代码、不替你编 CHANGELOG 文案、绝不 force push、不碰 release/* 老线。
// 依赖：git、npm、gh（GitHub CLI 已登录）。需要代理时先设 HTTPS_PROXY。
//
// 详见 MAINTAINING.md。

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GIT = 'git';
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const GH = 'gh';
const PKG_NAME = '@oyang/dsh-poster-studio';

// 发布提交里允许出现的文件（其余改动必须先自行提交，避免功能改动混进 release 提交）
const RELEASE_COMMIT_ALLOW = new Set([
  'package.json',
  'CHANGELOG.md',
  'README.md',
  'MAINTAINING.md',
  'AGENTS.md',
  'scripts/release.mjs',
  'scripts/README.md',
]);
// 改了这些 → 需要重启桌面端（工具与路由在启动时注册）
const NEEDS_RESTART = new Set(['index.js', 'cordis.patch.yml', 'package.json', 'locale/en.json', 'locale/zh.json']);
// 改了这些 → 面板刷新（Ctrl+Shift+R）即可
const NEEDS_RELOAD = new Set(['src/client.template.js', 'build.cjs', 'presets/welcome.json', 'assets/qrcode.min.js']);
/**
 * package.json 在这个流程里经常只是被 --prepare 改了 version。
 * 只有 version 变化不影响启动时注册的 Host 工具与路由，因此不该报「要重启」；
 * engines.dsh 等其它字段变了才算真改动。比对不出来时按真改动处理（保守提示）。
 * @param {string} from - 区间起点（通常是上一个 tag）。
 * @param {string} to - 区间终点（本次 tag）。
 * @returns {boolean} 该区间对 package.json 的改动是否只有 version 行。
 */
function packageJsonVersionOnly(from, to) {
  try {
    const body = cap(GIT, ['diff', from, to, '--', 'package.json'])
      .split('\n')
      .filter((l) => /^[+-][^+-]/.test(l));
    return body.length > 0 && body.every((l) => /"version"\s*:/.test(l));
  } catch {
    return false;
  }
}

const opts = { version: '', notes: '', dryRun: false, skipChecks: false, prepare: false, resume: false };
for (let i = 2; i < process.argv.length; i += 1) {
  const a = process.argv[i];
  if (a === '--dry-run') opts.dryRun = true;
  else if (a === '--skip-checks') opts.skipChecks = true;
  else if (a === '--prepare') opts.prepare = true;
  else if (a === '--resume') opts.resume = true;
  else if (a === '--notes') opts.notes = process.argv[++i] || '';
  else if (!opts.version && !a.startsWith('-')) opts.version = a;
  else fail(`未识别的参数：${a}`);
}

const soft = [];
function fail(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}
function warn(msg) {
  soft.push(msg);
  console.log(`  ! ${msg}`);
}
function step(title) {
  console.log(`\n=== ${title} ===`);
}
// 捕获输出执行（git 类）
function cap(cmd, args, options = {}) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', ...options });
  if (r.status !== 0) {
    const err = (r.stderr || r.stdout || '').trim();
    throw new Error(`${cmd} ${args.join(' ')} 失败：${err || `退出码 ${r.status}`}`);
  }
  return r.stdout.trim();
}
// 不 trim 的捕获：git status --porcelain 每行的前两列是状态位，行首空格有意义
function capRaw(cmd, args, options = {}) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', ...options });
  if (r.status !== 0) {
    const err = (r.stderr || r.stdout || '').trim();
    throw new Error(`${cmd} ${args.join(' ')} 失败：${err || `退出码 ${r.status}`}`);
  }
  return r.stdout.replace(/\r/g, '');
}
// 直通输出执行（构建/测试/打包类）
function run(cmd, args) {
  console.log(`  $ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} 失败（退出码 ${r.status}）`);
}
function gitOk(args) {
  return spawnSync(GIT, args, { cwd: ROOT, stdio: 'ignore' }).status === 0;
}
function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function cmpVersion(a, b) {
  const [x, y, z] = a;
  const [p, q, r] = b;
  return x - p || y - q || z - r;
}

step('0. 仓库与参数');
if (!fs.existsSync(path.join(ROOT, 'package.json'))) fail('当前目录不是插件仓库根（没有 package.json）');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
if (pkg.name !== PKG_NAME) fail(`包名不是 ${PKG_NAME}，别在别的仓库跑这个脚本`);
if (!opts.version) fail('缺版本号。用法：node scripts/release.mjs 1.3.7 [--dry-run]');
const next = parseVersion(opts.version);
if (!next) {
  fail(
    `版本号 ${opts.version} 不合规矩：main 线只用三段 semver（x.y.z）。` +
      '\n  四段（1.3.4.1）npm 不收；1.3.4-1 会被当成比 1.3.4 更旧的预发布。' +
      '\n  老线（release/1.3.x）若必须出补丁，用 build metadata：1.3.4+1，并在那条线上手工发版。',
  );
}
const current = parseVersion(pkg.version);
if (!current) fail(`package.json 里的 version（${pkg.version}）不是三段 semver`);
const sameAsPkg = cmpVersion(next, current) === 0;
if (cmpVersion(next, current) < 0) fail(`版本号 ${opts.version} 小于 package.json 当前值 ${pkg.version}`);
if (sameAsPkg) {
  if (opts.resume) {
    // --resume 的场景里版本号必然已经写进 release 提交，同号是常态；
    // 真正的一致性由第 3 步的「HEAD 的 version == 目标版本」把关。
    console.log(`  --resume：package.json 已是 ${opts.version}（release 提交已包含），继续`);
  } else if (opts.prepare) {
    // --prepare 已经把 package.json 写成目标版本，正式发版就是同号再跑一次。
    fail(`package.json 已经是 ${opts.version}：这个版本已经 --prepare 过了，接着填 CHANGELOG 再 --dry-run`);
  } else {
    // 同号却干净，说明版本号被单独提交过而没发版，或者已经发过又在跑，都要人先看一眼。
    const pkgDirty = capRaw(GIT, ['status', '--porcelain', '--', 'package.json']).trim();
    if (!pkgDirty) {
      fail(
        `package.json 已经是 ${opts.version}，但它相对 HEAD 没有未提交改动。` +
          '\n  说明这个版本号要么已经发过，要么被单独提交而没走完发版；先 git log --oneline -3 -- package.json 看清再决定。',
      );
    }
    console.log(`  package.json 已由 --prepare 写成 ${opts.version}（未提交），继续`);
  }
}
if (typeof pkg.engines?.dsh !== 'string' || !pkg.engines.dsh.trim()) {
  fail('engines.dsh 为空或非法 —— 空/非法的范围会拒绝所有 DSH 版本，插件直接不加载');
}
console.log(`  包：${pkg.name}  当前版本：${pkg.version} → 目标：${opts.version}`);
console.log(`  engines.dsh：${pkg.engines.dsh}`);
if (!process.env.HTTPS_PROXY && !process.env.https_proxy) {
  warn('未设 HTTPS_PROXY：这台机器直连 GitHub 会超时，先 $env:HTTPS_PROXY="http://127.0.0.1:10808"');
}

step('1. 同步远端');
try {
  cap(GIT, ['fetch', 'origin', '--tags', '--prune']);
  console.log('  git fetch origin --tags --prune  OK');
} catch (e) {
  fail(`${e.message}\n  十有八九是代理没设。`);
}
const branch = cap(GIT, ['rev-parse', '--abbrev-ref', 'HEAD']);
const counts = cap(GIT, ['rev-list', '--left-right', '--count', 'HEAD...origin/main']).split('\t');
const [ahead, behind] = [Number(counts[0]), Number(counts[1])];
if (branch !== 'main') {
  if (opts.dryRun) warn(`当前分支是 ${branch}，正式发布要在 main 上`);
  else fail(`当前分支是 ${branch}，main 线发版请先 git checkout main`);
}
if (behind > 0) {
  if (opts.dryRun) warn(`落后 origin/main ${behind} 个提交，先 git pull --ff-only`);
  else fail(`落后 origin/main ${behind} 个提交，先 git pull --ff-only`);
}
if (ahead > 0) console.log(`  注意：本地领先 ${ahead} 个提交（正常：release 提交还没推）`);
console.log(`  分支 ${branch}  ahead=${ahead} behind=${behind}`);

step('2. tag 与 CHANGELOG');
const tag = `v${opts.version}`;
const hasTag = spawnSync(GIT, ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], { cwd: ROOT, stdio: 'ignore' }).status === 0;
const remoteTagNames = new Set(
  cap(GIT, ['ls-remote', '--tags', 'origin'])
    .split('\n')
    .filter(Boolean)
    .map((l) => (l.split('\t')[1] || '').replace(/^refs\/tags\//, '').replace(/\^\{\}$/, '')),
);
if (opts.resume) {
  if (!hasTag && !remoteTagNames.has(tag)) fail(`--resume 需要 ${tag} 已经打好；前 5 步没走完就不要用它`);
  console.log(`  tag ${tag} 已存在 —— --resume：跳过提交与推送，只补打包与 GitHub Release`);
} else if (hasTag) {
  fail(`本地已存在 tag ${tag}`);
} else if (remoteTagNames.has(tag)) {
  fail(`远端已存在 tag ${tag}`);
} else {
  console.log(`  tag ${tag} 本地与远端都未占用（远端现有 ${remoteTagNames.size} 个 tag）`);
}
const changelog = fs.existsSync(path.join(ROOT, 'CHANGELOG.md')) ? fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8') : '';
const lines = changelog.split('\n');
const start = lines.findIndex((l) => new RegExp(`^## \\[${opts.version}\\]`).test(l));
let notesBody = '';
if (start === -1) {
  const msg = `CHANGELOG.md 里还没有 ## [${opts.version}] 小节`;
  if (opts.prepare) console.log(`  ${msg} —— --prepare 会插入骨架`);
  else if (opts.dryRun) warn(msg);
  else fail(msg);
} else {
  const rest = lines.slice(start + 1);
  const endRel = rest.findIndex((l) => /^## \[/.test(l));
  notesBody = (endRel === -1 ? rest : rest.slice(0, endRel)).join('\n').replace(/\s+$/, '');
  console.log(`  CHANGELOG 小节：${lines[start]}（${notesBody.split('\n').filter(Boolean).length} 行）`);
}

if (opts.prepare) {
  step('2b. --prepare：把发版前置文件准备好（只写文件，不动 git）');
  const today = new Date().toLocaleDateString('sv-SE'); // 本机时区的 YYYY-MM-DD
  const rawPkg = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
  const bumped = rawPkg.replace(/("version":\s*")\d+\.\d+\.\d+(")/, `$1${opts.version}$2`);
  if (bumped === rawPkg && !rawPkg.includes(`"version": "${opts.version}"`)) fail('package.json 里没找到可替换的 version 字段');
  if (bumped !== rawPkg) {
    fs.writeFileSync(path.join(ROOT, 'package.json'), bumped, 'utf8');
    console.log(`  package.json version → ${opts.version}`);
  } else {
    console.log(`  package.json version 已是 ${opts.version}`);
  }
  if (start === -1) {
    const anchor = lines.findIndex((l) => /^## \[/.test(l));
    const scaffold = [
      `## [${opts.version}] - ${today}`,
      '',
      '### Added',
      '',
      '- TODO：本次新增（没有就删掉本节）',
      '',
      '### Changed',
      '',
      '- TODO：本次变更（没有就删掉本节）',
      '',
      '### Fixed',
      '',
      '- TODO：本次修复（没有就删掉本节）',
      '',
    ];
    const out = anchor === -1 ? [...lines, '', ...scaffold] : [...lines.slice(0, anchor), ...scaffold, ...lines.slice(anchor)];
    fs.writeFileSync(path.join(ROOT, 'CHANGELOG.md'), out.join('\n'), 'utf8');
    console.log(`  CHANGELOG.md 已插入 ## [${opts.version}] - ${today} 骨架（第 ${anchor === -1 ? out.length : anchor + 1} 行）`);
  } else {
    console.log(`  CHANGELOG.md 已有 ## [${opts.version}] 小节，未改动`);
  }
  console.log('\n→ 请把 CHANGELOG 里的 TODO 换成本次真实变更，再跑：node scripts/release.mjs ' + opts.version + ' --dry-run\n');
  process.exit(0);
}

step('3. 工作区');
const status = capRaw(GIT, ['status', '--porcelain']);
const dirty = status
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => l.slice(3).split(' -> ').pop());
if (opts.resume) {
  if (dirty.length) fail(`--resume 要求工作区干净（release 提交应已完成），当前还有：${dirty.join(', ')}`);
  const headVersion = JSON.parse(cap(GIT, ['show', 'HEAD:package.json'])).version;
  if (headVersion !== opts.version) fail(`HEAD 的 package.json 是 ${headVersion}，不是 ${opts.version}`);
  if (hasTag) {
    const [tagCommit, headCommit] = cap(GIT, ['rev-parse', `${tag}^{}`, 'HEAD']).split('\n');
    if (tagCommit && headCommit && tagCommit !== headCommit) warn(`tag ${tag} 不指向 HEAD，确认这就是你要补发的提交`);
  }
  console.log('  干净，且 HEAD 已是目标版本');
} else {
  const unexpected = dirty.filter((f) => !RELEASE_COMMIT_ALLOW.has(f));
  if (unexpected.length) {
    fail(
      `工作区有不属于发布提交的改动：\n  ${unexpected.join('\n  ')}\n` +
        '  先把功能改动单独提交（fix/feat），再跑发版。release 提交只含版本号与文档。',
    );
  }
  if (dirty.length) console.log(`  待提交：${dirty.join(', ')}`);
  else console.log('  干净（版本号与 CHANGELOG 应已提交）');
}

step('4. 构建 + 回归');
if (opts.skipChecks) {
  console.log('  --skip-checks：跳过（不推荐）');
} else {
  run('node', ['build.cjs']);
  run('node', ['--check', 'client.js']);
  run('node', ['--check', 'index.js']);
  run('node', ['scripts/patch-semantics.test.mjs']);
  run('node', ['scripts/host-api-smoke.mjs']);
  console.log('  构建与回归全部通过');
}

if (opts.dryRun) {
  step('dry-run 结束');
  console.log(`  将提交：${dirty.length ? dirty.join(', ') : '（无）'} → chore: release ${opts.version}`);
  console.log(`  将打 tag：${tag}（附注）并推送 main + ${tag}`);
  console.log(`  将打包：npm pack --pack-destination temp`);
  console.log(`  将发布：gh release create ${tag} <tgz> --title ${tag} --target main --notes-file <正文>`);
  if (notesBody) console.log(`\n--- Release 正文预览 ---\n${notesBody}\n`);
  if (soft.length) console.log(`软告警 ${soft.length} 条（见上）`);
  console.log('RESULT ' + JSON.stringify({ ok: true, mode: 'dry-run', version: opts.version, warnings: soft }));
  console.log('\n✓ dry-run 通过（未做任何写入）\n');
  process.exit(0);
}

step('5. 提交与推送');
if (opts.resume) {
  console.log('  --resume：跳过（提交、tag 与推送在上一轮已完成）');
} else if (dirty.length) {
  run(GIT, ['add', '--', ...dirty]);
  const committed = cap(GIT, ['status', '--porcelain']);
  if (committed) {
    run(GIT, ['commit', '-m', `chore: release ${opts.version}`]);
  } else {
    const headVersion = JSON.parse(cap(GIT, ['show', 'HEAD:package.json'])).version;
    if (headVersion !== opts.version) fail(`HEAD 的 package.json 版本是 ${headVersion}，不是 ${opts.version} —— 先改版本号再发`);
    console.log('  无需新提交，HEAD 已是该版本');
  }
  run(GIT, ['tag', '-a', tag, '-m', tag]);
  run(GIT, ['push', 'origin', 'main']);
  run(GIT, ['push', 'origin', tag]);
}

step('6. 打包');
// Windows 上 npm 是 npm.cmd：Node 的 spawn 安全补丁之后（18.20 / 20.12 / 22+）
// 不带 shell 直接 spawn .cmd 会被拒 —— status 为 null、stdout/stderr 全空，
// 于是报错信息一片空白，看着像 npm 自己挂了。走 shell 时把整条命令拼成
// 一个字符串：shell:true 配 args 只拼接不转义，会触发 DEP0190 警告。
const packed = process.platform === 'win32'
  ? spawnSync(`${NPM} pack --pack-destination "temp"`, { cwd: ROOT, encoding: 'utf8', shell: true })
  : spawnSync(NPM, ['pack', '--pack-destination', 'temp'], { cwd: ROOT, encoding: 'utf8' });
if (packed.status !== 0) {
  fail(`npm pack 失败：${(packed.stderr || packed.stdout || '').trim() || packed.error?.message || `退出码 ${packed.status}`}`);
}
const tgzName = packed.stdout
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l.endsWith('.tgz'))
  .pop();
if (!tgzName) fail('npm pack 没报出 tarball 名');
const tgz = path.join(ROOT, 'temp', tgzName);
if (!fs.existsSync(tgz)) fail(`找不到 ${tgz}`);
console.log(`  ${tgzName}  ${(fs.statSync(tgz).size / 1024).toFixed(1)} KiB`);

step('7. GitHub Release');
// 上一个发布 tag：既用于 Full Changelog 链接，也用于完成步比对「本版本到底发了什么」——
// release 提交本身永远只有版本号与 CHANGELOG，拿 tag^..tag 看会把真实代码改动全部漏掉。
const prevTag = cap(GIT, ['tag', '--sort=-v:refname'])
  .split('\n')
  .filter((t) => t !== tag)
  .find((t) => parseVersion(t.replace(/^v/, '')));
let notesFile = opts.notes;
if (notesFile) {
  if (!fs.existsSync(notesFile)) fail(`--notes 指向的文件不存在：${notesFile}`);
} else {
  const footer = prevTag ? `\n\n**Full Changelog**: https://github.com/amainoyo/Poster-Studio/compare/${prevTag}...${tag}\n` : '\n';
  fs.mkdirSync(path.join(ROOT, 'temp'), { recursive: true });
  notesFile = path.join(ROOT, 'temp', `NOTES-${opts.version}.md`);
  fs.writeFileSync(notesFile, `# ${tag}\n${notesBody}\n${footer}`, 'utf8');
  console.log(`  正文取自 CHANGELOG：${notesFile}`);
}
run(GH, ['release', 'create', tag, tgz, '--title', tag, '--target', 'main', '--notes-file', notesFile]);

step('完成');
console.log(`  ${pkg.name} ${opts.version}  tag ${tag}`);
let needs = { restart: true, reload: true }; // 比对不出来时保守：两种都提示
try {
  const base = prevTag || `${tag}^`;
  const changed = cap(GIT, ['diff', '--name-only', base, tag]).split('\n').filter(Boolean);
  const versionOnly = packageJsonVersionOnly(base, tag);
  const restart = changed.some((f) => NEEDS_RESTART.has(f) && !(f === 'package.json' && versionOnly));
  const reload = changed.some((f) => NEEDS_RELOAD.has(f) || f.startsWith('presets/') || f.startsWith('templates/'));
  const files = changed.filter((f) => !['CHANGELOG.md', 'README.md', 'MAINTAINING.md', 'AGENTS.md'].includes(f));
  needs = { restart, reload };
  console.log(`  本次改动文件：${files.length ? files.join(', ') : '（仅文档）'}${versionOnly ? '（package.json 只动了 version）' : ''}`);
  if (restart) console.log('  装好后请【重启桌面端 DSH】（Host 工具与路由在启动时注册）');
  if (reload) console.log('  面板/导出侧再按一次 Ctrl+Shift+R');
  if (!restart && !reload) console.log('  本次只有文档改动，无需重装');
} catch {
  console.log('  （无法比对改动文件，按老规矩：拿不准就重启 + 刷新）');
}
console.log('RESULT ' + JSON.stringify({ ok: true, mode: 'release', version: opts.version, tag, tgz: tgzName, notesFile, ...needs }));
console.log('');
