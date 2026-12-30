// Unit checks for the pure modules of lyric-ai-director-plus.
// Run: node dev/unit.mjs   (from the project folder)
import assert from 'node:assert/strict';
import { isHostSupported, createHostAdapter } from '../src/host-adapter.mjs';
import { MAX_SONGS, MAX_MODE_PROFILES, MAX_RECENT_MODES, createStore } from '../src/store.mjs';
import { MODE_PARAMS, buildDynamicSchema, sanitizeParams, paramSpecLine, sanitizeEffects, effectSpecLines, BEAT_EFFECTS } from '../src/params.mjs';
import { PROFILES, PROFILE_VERSION, TAGS } from '../src/profiles.mjs';
import { MOD_MODE_PROFILES, createModeCatalog } from '../src/mode-catalog.mjs';
import { buildSongContext, cleanLines, markChorus, songKeyOf } from '../src/song-context.mjs';
import { rankModes, inferSongAxes, pickTopCandidates } from '../src/ranker.mjs';
import { BRIEF_SYSTEM, buildBriefUser, buildBriefMessages, parseBrief, DECIDE_SYSTEM, buildDecideUser, buildDecideMessages, parseDecision, TUNE_SYSTEM, buildTuneUser, buildManualTuneMessages } from '../src/prompts.mjs';
import { readHostAnalysis, createAudioProbe, detectContradiction, summarizeAudioFingerprint } from '../src/audio-probe.mjs';
import { isSafeMoment, createDirector } from '../src/director.mjs';
import { parseLegacyData, mergeLegacyIntoStore, pickAndReadLegacyFile } from '../src/import.mjs';
import { mountPanel, computeRenderSignature } from '../src/panel.mjs';
import activateClient from '../src/client.mjs';
import fs from 'node:fs';
import { addFeedback, briefPrint, similarity, tasteBias, similarExamples, tasteSummary, describeItem, emptyTaste, TASTE_MAX } from '../src/taste.mjs';
import { chatJson, listModels, usageOf } from '../src/llm.mjs';
import { endpointUrl, thinkingMethodFor, baseUrlFor, isLocalUrl, normalizeServiceEndpoint, THINKING_OFF, PROVIDERS } from '../src/providers.mjs';
import { createCredentialManager } from '../src/credentials.mjs';

let passed = 0;
const pending = [];
const test = (name, fn) => {
  const run = async () => { await fn(); passed += 1; console.log(`ok  ${name}`); };
  pending.push(run);
};

const V1_BUILTIN_MODES = ['classic', 'cadenza', 'partita', 'fume', 'tilt', 'claddagh', 'monet', 'pendolo', 'cappella', 'diorama', 'sonnet', 'tempera', 'lumiere', 'hanabi', 'still'];

test('every profile knob is a whitelisted param, every tag is in the vocabulary, all 20 builtin modes have pace/valence', () => {
  assert.equal(PROFILE_VERSION, 4);
  for (const [mode, profile] of Object.entries(PROFILES)) {
    assert.ok(MODE_PARAMS[mode], `${mode} missing from MODE_PARAMS`);
    for (const key of Object.keys(profile.knobs ?? {})) assert.ok(MODE_PARAMS[mode].params[key], `${mode}.${key} not whitelisted`);
    for (const tag of [...profile.fit, ...profile.avoid]) assert.ok(TAGS.includes(tag), `${mode}: tag ${tag} not in TAGS`);
    assert.ok(['static', 'medium', 'dynamic'].includes(profile.pace), `${mode}: invalid pace ${profile.pace}`);
    assert.ok(['melancholic', 'neutral', 'upbeat'].includes(profile.valence), `${mode}: invalid valence ${profile.valence}`);
  }
  for (const required of ['machi', 'nebbia', 'metaphor', 'tune', 'miro']) {
    assert.ok(PROFILES[required], `missing new builtin mode ${required}`);
  }
  assert.equal(Object.keys(PROFILES).length, 20);
});

test('Task 3: 4-layer third-party mode catalog priority and AI describe normalization', async () => {
  assert.ok(Object.keys(MOD_MODE_PROFILES).length >= 15, 'at least 15 curated community mods');
  assert.ok(MOD_MODE_PROFILES['mod:huajian:stage'], 'curated huajian profile exists');

  const backing = new Map();
  const store = createStore({
    get: async (k) => (backing.has(k) ? JSON.parse(backing.get(k)) : undefined),
    set: async (k, v) => { backing.set(k, JSON.stringify(v)); },
    delete: async (k) => { backing.delete(k); },
  });
  await store.saveModeProfiles({
    'mod:cyber-grid:main': {
      label: '赛博网格 v1',
      host: '霓虹网格穿梭',
      axes: { motion: 0.85, density: 0.6, warmth: 0.2, space: 0.9, story: 0.3 },
      energy: [0.5, 1],
      pace: 'dynamic',
      valence: 'neutral',
      fit: ['电子', '科幻'],
      avoid: ['民谣'],
      keywords: ['霓虹'],
      at: 1000,
    },
  });
  await store.saveCasting({
    strategy: 'balanced',
    prefs: {
      'mod:huajian:stage': { status: 'fav', note: '偏爱宋词与烟雨慢歌', pace: 'static', valence: 'melancholic' },
    },
  });

  const catalog = createModeCatalog(store);
  await catalog.init();
  catalog.syncLiveModes([
    { id: 'machi', label: '町景', kind: 'builtin', tuning: {} },
    { id: 'mod:huajian:stage', label: '花笺', kind: 'mod', tuning: {} },
    { id: 'mod:huajian:alt-room', label: '花笺·副舞台', kind: 'mod', tuning: {} },
    { id: 'mod:cyber-grid:main', label: '赛博网格 v1', kind: 'mod', tuning: {} },
    { id: 'mod:mystery-box:one', label: '神秘盒子', kind: 'mod', tuning: { glow: { type: 'number', min: 0, max: 1 } } },
  ]);

  // Builtin
  const machi = catalog.profileOf('machi');
  assert.equal(machi.source, 'builtin');
  assert.equal(machi.pace, 'medium');

  // Layer 1: custom casting room override wins over curated Layer 2
  const huajianCustom = catalog.profileOf('mod:huajian:stage');
  assert.equal(huajianCustom.source, 'custom');
  assert.equal(huajianCustom.pace, 'static');
  assert.equal(huajianCustom.valence, 'melancholic');
  assert.match(huajianCustom.host, /偏爱宋词与烟雨慢歌/);

  // Layer 2: modId fallback for another mode under same curated modId
  const huajianFallback = catalog.profileOf('mod:huajian:alt-room');
  assert.equal(huajianFallback.source, 'curated');

  // Layer 3: cached AI profile hits when label matches, expires when label changes
  const cyberHit = catalog.profileOf('mod:cyber-grid:main');
  assert.equal(cyberHit.source, 'ai');
  assert.equal(cyberHit.pace, 'dynamic');

  // Layer 4: unknown mod falls back to neutral skeleton with 0.12 penalty
  const mystery = catalog.profileOf('mod:mystery-box:one');
  assert.equal(mystery.source, 'unknown');
  assert.equal(mystery.penalty, 0.12);
  assert.equal(mystery.pace, 'medium');
  assert.equal(mystery.valence, 'neutral');
  assert.deepEqual(catalog.listUnprofiledModes().map((m) => m.id), ['mod:mystery-box:one']);

  // Label change invalidates Layer 3 AI cache -> becomes unprofiled
  catalog.syncLiveModes([
    { id: 'mod:cyber-grid:main', label: '赛博网格 v2 重制版', kind: 'mod', tuning: {} },
    { id: 'mod:mystery-box:one', label: '神秘盒子', kind: 'mod', tuning: { glow: { type: 'number', min: 0, max: 1 } } },
  ]);
  assert.equal(catalog.profileOf('mod:cyber-grid:main').source, 'unknown');
  assert.deepEqual(catalog.listUnprofiledModes().map((m) => m.id).sort(), ['mod:cyber-grid:main', 'mod:mystery-box:one']);

  // Describe prompt & parseDescribeResponse normalization
  const prompt = catalog.buildDescribePrompt(catalog.listUnprofiledModes());
  assert.match(prompt.user, /mod:mystery-box:one/);
  assert.match(prompt.user, /glow/);
  const parsed = catalog.parseDescribeResponse({
    profiles: {
      'mod:mystery-box:one': {
        host: '漂浮玻璃匣与柔光字卡',
        axes: { motion: 1.5, density: -0.2, warmth: 0.6, space: 0.7, story: 0.5 },
        energy: [0.9, 0.2],
        pace: 'invalid-pace',
        valence: 'upbeat',
        fit: ['梦幻', '不存在的野标签'],
        avoid: ['愤怒'],
        keywords: ['玻璃', '微光'],
      },
      'mod:hallucinated:fake': { host: '不该留下' },
    },
  }, catalog.listUnprofiledModes());
  assert.equal('mod:hallucinated:fake' in parsed, false);
  const norm = parsed['mod:mystery-box:one'];
  assert.ok(norm);
  assert.equal(norm.axes.motion, 1);
  assert.equal(norm.axes.density, 0);
  assert.deepEqual(norm.energy, [0.2, 0.9]);
  assert.equal(norm.pace, 'medium');
  assert.equal(norm.valence, 'upbeat');
  assert.deepEqual(norm.fit, ['梦幻']);
});

test('Task 1: Folium 2.0/2.1 version support and dynamic schema/lazy snapshot', async () => {
  // 1) Folium 2.0/2.1 版本兼容（Review Focus #1）
  assert.equal(isHostSupported({ host: { folium: { major: 2, minor: 0 } }, visualizer: {} }), true);
  assert.equal(isHostSupported({ host: { folium: { major: 2, minor: 1 } }, visualizer: {} }), true);
  assert.equal(isHostSupported({ host: { folium: { major: 1, minor: 8 } }, visualizer: {} }), true);
  assert.equal(isHostSupported({ host: { folium: { major: 1, minor: 7 } }, visualizer: {} }), false);
  assert.equal(isHostSupported({ host: { folium: { major: 2, minor: 0 } }, visualizer: null }), false);

  // 2) 动态 tuning schema 透传新内置模式 & 第三方空参跳过
  const dynamicSchema = {
    snowNight: { type: 'boolean', defaultValue: false },
    themeColorMix: { type: 'number', min: 0, max: 1, step: 0.01, defaultValue: 0.5 },
    behind: { type: 'choice', options: ['street', 'station'], defaultValue: 'street' },
  };
  assert.deepEqual(
    sanitizeParams('miro', { snowNight: true, themeColorMix: 1.8, behind: 'station', ghost: 99 }, dynamicSchema),
    { snowNight: true, themeColorMix: 1, behind: 'station' },
  );
  assert.deepEqual(sanitizeParams('mod:huajian:stage', { any: 1 }, {}), {});
  assert.match(paramSpecLine('miro', dynamicSchema), /snowNight\(true\|false\)/);
  assert.match(paramSpecLine('miro', dynamicSchema), /behind\(street\|station\)/);

  // 3) 动态 beatEffects 支持 parts 分部强度并过滤无效 part key（Review Focus #3）
  const hostFx = [{
    id: 'machi.glow', mode: 'machi', label: '街灯脉动', source: 'drums',
    parts: [{ key: 'lamp', label: '路灯' }, { key: 'sign', label: '招牌' }],
  }];
  assert.deepEqual(
    sanitizeEffects('machi', { 'machi.glow': { on: true, strength: 1.5, parts: { lamp: 2.5, bad: 1 } } }, hostFx),
    { 'machi.glow': { on: true, parts: { lamp: 2 } } },
  );
  assert.match(effectSpecLines('machi', hostFx), /machi\.glow.*lamp.*sign/);
  assert.deepEqual(buildDynamicSchema({ tuning: dynamicSchema, beatEffects: hostFx }), { tuning: dynamicSchema, beatEffects: hostFx });

  // 4) 懒快照、parts 精确还原与 animationIntensity 写入 diff 跳过无变化调用
  const counts = { mode: 0, tuning: {}, fx: 0, intensity: 0, getTuning: {} };
  const state = {
    mode: 'classic',
    intensity: 'normal',
    tunings: {
      classic: { enableWordRotation: true },
      miro: { snowNight: false, themeColorMix: 0.4, behind: 'street' },
      sonnet: { cameraIntensity: 1 },
    },
    fx: {
      'machi.glow': { id: 'machi.glow', mode: 'machi', on: true, strength: 1, parts: { lamp: 0.8, sign: 1.2 } },
      'sonnet.lensTear': { id: 'sonnet.lensTear', mode: 'sonnet', on: true, strength: 1, parts: {} },
    },
  };
  const modes = [
    { id: 'classic', label: '流光', kind: 'builtin', tuning: { enableWordRotation: { type: 'boolean', defaultValue: true } }, beatEffects: [] },
    { id: 'miro', label: '米偌', kind: 'builtin', tuning: dynamicSchema, beatEffects: [] },
    { id: 'machi', label: '町景', kind: 'builtin', tuning: {}, beatEffects: hostFx },
    { id: 'sonnet', label: '商籁', kind: 'builtin', tuning: { cameraIntensity: { type: 'number', min: 0, max: 2, step: null, defaultValue: 1 } }, beatEffects: [{ id: 'sonnet.lensTear', mode: 'sonnet', label: '推镜裂光', source: 'beats', parts: [] }] },
  ];
  const lastFxPatches = [];
  const mockFolium = {
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 0 } },
    events: { on: () => () => {} },
    ui: { pickFile: async () => null },
    analysis: { getBeats: async () => null },
    visualizer: {
      listModes: () => modes,
      getMode: () => state.mode,
      setMode: (m) => { counts.mode += 1; state.mode = m; return { ok: true, mode: m }; },
      getTuning: (m) => { counts.getTuning[m] = (counts.getTuning[m] ?? 0) + 1; return { ...state.tunings[m] }; },
      setTuning: (m, patch) => {
        counts.tuning[m] = (counts.tuning[m] ?? 0) + 1;
        state.tunings[m] = { ...state.tunings[m], ...patch };
        return { ok: true, tuning: { ...state.tunings[m] }, ignored: [] };
      },
      getBeatEffects: () => ({ smartBeat: 'on', effects: Object.values(state.fx) }),
      setBeatEffects: (patch) => {
        counts.fx += 1;
        lastFxPatches.push(patch);
        for (const [id, p] of Object.entries(patch)) {
          if (p.on !== undefined) state.fx[id].on = p.on;
          if (p.strength !== undefined) state.fx[id].strength = p.strength;
          if (p.parts) state.fx[id].parts = { ...state.fx[id].parts, ...p.parts };
        }
        return { ok: true, state: { smartBeat: 'on', effects: Object.values(state.fx) }, ignored: [] };
      },
      getAnimationIntensity: () => state.intensity,
      setAnimationIntensity: (val) => { counts.intensity += 1; state.intensity = val; return { ok: true, intensity: val }; },
    },
  };
  const mem = new Map();
  const miniStore = {
    get: async (k) => mem.get(k),
    set: async (k, v) => { mem.set(k, structuredClone(v)); },
  };
  const host = createHostAdapter(mockFolium);
  assert.equal(host.available(), true);
  assert.deepEqual(host.capabilities(), { animationIntensity: true, pickFile: true, analysis: true });

  // Diff check: setting current intensity 'normal' skips write
  assert.equal(host.setAnimationIntensity('normal'), false);
  assert.equal(counts.intensity, 0);

  // Lazy snapshot before modifying miro, machi.glow, mode and intensity
  await host.ensureLazySnapshot(miniStore, { mode: true, tuningMode: 'miro', fxIds: ['machi.glow'], intensity: true });
  assert.equal(counts.getTuning.sonnet ?? 0, 0, 'lazy snapshot must not touch untouched modes');

  host.setMode('miro');
  host.setParams('miro', { snowNight: true, themeColorMix: 0.9 });
  // Diff check: writing identical params again skips host setTuning
  host.setParams('miro', { snowNight: true, themeColorMix: 0.9 });
  assert.equal(counts.tuning.miro, 1);

  host.setBeatEffects('machi', { 'machi.glow': { on: true, parts: { lamp: 1.8 } } });
  assert.equal('strength' in lastFxPatches[0]['machi.glow'], false, 'parts effect write must omit strength');
  host.setAnimationIntensity('calm');
  assert.equal(counts.intensity, 1);

  // Restore lazy snapshot: only miro, machi.glow, intensity and mode are restored
  counts.getTuning = {};
  await host.restore(await miniStore.get('snapshot'));
  assert.equal(state.mode, 'classic');
  assert.equal(state.intensity, 'normal');
  assert.deepEqual(state.tunings.miro, { snowNight: false, themeColorMix: 0.4, behind: 'street' });
  assert.deepEqual(state.fx['machi.glow'].parts, { lamp: 0.8, sign: 1.2 });
  assert.equal('strength' in lastFxPatches[lastFxPatches.length - 1]['machi.glow'], false, 'restore of parts effect must omit strength');
  assert.equal(counts.getTuning.sonnet ?? 0, 0, 'restore must not traverse untouched modes');
});

test('Task 2: store 450-song budget, audio/lock/casting persistence, and 3-round quota eviction', async () => {
  assert.equal(MAX_SONGS, 450);
  assert.equal(MAX_MODE_PROFILES, 100);
  assert.equal(MAX_RECENT_MODES, 4);

  const backing = new Map();
  let quotaFailCount = 0;
  const mockStorage = {
    get: async (k) => (backing.has(k) ? JSON.parse(backing.get(k)) : undefined),
    set: async (k, v) => {
      if (quotaFailCount > 0 && k.startsWith('song:')) {
        quotaFailCount -= 1;
        throw new Error('storage quota exceeded');
      }
      backing.set(k, JSON.stringify(v));
    },
    delete: async (k) => { backing.delete(k); },
  };
  const store = createStore(mockStorage);

  // 1) saveDecision strips redundant top field, preserves altMode/altParams/intensity
  await store.saveBrief('netease:1', { summary: '雨夜', pace: 'static', valence: 'melancholic', tags: ['伤感'], confidence: 0.9 });
  await store.saveDecision('netease:1', {
    mode: 'nebbia',
    params: { fogDensity: 1.2 },
    fx: { 'nebbia.drizzleRide': { on: true, parts: { rain: 1.2 } } },
    intensity: 'calm',
    altMode: 'miro',
    altParams: { snowNight: true },
    reason: '车窗雾气贴合雨夜',
    confidence: 0.88,
    top: [{ id: 'nebbia', score: 1.1 }],
  });
  let song1 = await store.getSong('netease:1');
  assert.equal('top' in song1.d, false, 'redundant top must be stripped');
  assert.equal(song1.d.altMode, 'miro');
  assert.deepEqual(song1.d.altParams, { snowNight: true });
  assert.equal(song1.d.intensity, 'calm');
  assert.equal(song1.b.pace, 'static');
  assert.equal(song1.b.valence, 'melancholic');

  // 2) saveAudio compact fingerprint < 70 bytes
  await store.saveAudio('netease:1', { e: 0.7234, b: 0.5412, d: 0.3199, p: 0.8812, ph: 'd', extraNoise: 123 });
  song1 = await store.getSong('netease:1');
  const serializedAudio = JSON.stringify(song1.a);
  assert.ok(serializedAudio.length < 70, `audio fingerprint too big: ${serializedAudio}`);
  assert.deepEqual(song1.a, { e: 0.72, b: 0.54, d: 0.32, p: 0.88, ph: 'd' });

  // 3) setLocked & setRecalibrate do not overwrite preferred mode
  await store.setLocked('netease:1', true);
  await store.setRecalibrate('netease:1', true);
  song1 = await store.getSong('netease:1');
  assert.equal(song1.locked, true);
  assert.equal(song1.recal, 1);
  assert.equal(song1.d.mode, 'nebbia');
  await store.setLocked('netease:1', false);
  await store.setRecalibrate('netease:1', false);
  song1 = await store.getSong('netease:1');
  assert.equal(Boolean(song1.locked), false);
  assert.equal(Boolean(song1.recal), false);
  assert.equal(song1.d.mode, 'nebbia');

  // 4) pushRecentMode caps at 4, newest at head, folds duplicates
  await store.pushRecentMode('machi');
  await store.pushRecentMode('machi');
  assert.deepEqual(await store.getRecentModes(), ['machi']);
  await store.pushRecentMode('miro');
  await store.pushRecentMode('nebbia');
  await store.pushRecentMode('tune');
  await store.pushRecentMode('metaphor');
  assert.deepEqual(await store.getRecentModes(), ['metaphor', 'tune', 'nebbia', 'miro']);

  // 5) modeProfiles cap at 100
  const bigProfiles = {};
  for (let i = 0; i < 110; i += 1) {
    bigProfiles[`mod:p${i}:stage`] = { label: `P${i}`, at: 1000 + i };
  }
  await store.saveModeProfiles(bigProfiles);
  const keptProfiles = await store.getModeProfiles();
  assert.equal(Object.keys(keptProfiles).length, MAX_MODE_PROFILES);
  assert.equal('mod:p0:stage' in keptProfiles, false);
  assert.equal('mod:p109:stage' in keptProfiles, true);

  // 6) Review Focus #5: safeSet survives 2 consecutive storage quota exceeded errors
  // by evicting oldest 1/4 songs per round while preserving taste/casting/snapshot
  await store.saveTaste({ v: 1, items: [{ k: 't1', kind: 'up', to: 'miro' }] });
  await store.saveCasting({ strategy: 'mod', prefs: { 'mod:huajian:stage': { status: 'fav', note: '适合古风' } } });
  await store.saveSnapshot({ v: 2, mode: 'classic', tunings: {}, effects: {} });
  for (let i = 2; i <= 20; i += 1) {
    await store.saveDecision(`netease:${i}`, { mode: 'classic', params: {}, reason: 'ok', confidence: 0.8 });
  }
  assert.equal(await store.count(), 20);
  quotaFailCount = 2; // fail 2 rounds -> evicts 1/4 (5) then 1/4 of remaining 15 (~4)
  await store.saveDecision('netease:999', { mode: 'sonnet', params: {}, reason: 'quota-test', confidence: 0.9 });
  assert.equal(quotaFailCount, 0);
  const afterCount = await store.count();
  assert.ok(afterCount < 20 && afterCount >= 11, `expected multi-round eviction, got ${afterCount}`);
  assert.equal((await store.getSong('netease:999'))?.d?.mode, 'sonnet');
  assert.equal((await store.getSong('netease:1')), null, 'oldest song evicted');
  assert.equal((await store.getTaste()).items.length, 1, 'taste preserved');
  assert.equal((await store.getCasting()).strategy, 'mod', 'casting preserved');
  assert.equal((await store.getSnapshot()).mode, 'classic', 'snapshot preserved');
});

test('sanitizeParams drops unknown keys and clamps', () => {
  assert.deepEqual(sanitizeParams('sonnet', { cameraIntensity: 5, bogus: 1, showOnlyText: 'false' }), { cameraIntensity: 2, showOnlyText: false });
  assert.deepEqual(sanitizeParams('hanabi', { anything: 1 }), {});
  assert.match(paramSpecLine('sonnet', ['mgDensity']), /mgDensity\(0~2\)\[需 showBackgroundMg=true 且 showOnlyText=false\]/);
});

test('beat effects: sanitized to the allowed ids, strength clamped; depth values marked as needing 墨染奥行', () => {
  const allowed = [{ id: 'tempera.inkFlash', mode: 'tempera', label: '墨染奥行', source: 'drums', parts: [] }];
  assert.deepEqual(sanitizeEffects('tempera', { 'tempera.inkFlash': { on: true, strength: 3.33 }, 'sonnet.lensTear': { on: true } }, allowed),
    { 'tempera.inkFlash': { on: true, strength: 2 } });
  assert.deepEqual(sanitizeEffects('tempera', { 'tempera.inkFlash': { on: 'false' } }, allowed), { 'tempera.inkFlash': { on: false } });
  assert.deepEqual(sanitizeEffects('tempera', { 'tempera.inkFlash': { strength: 1 } }, allowed), {});
  assert.deepEqual(sanitizeEffects('tempera', null, allowed), {});
  assert.match(paramSpecLine('tempera', ['depthOfField']), /depthOfField\(0~2\)\[需效果 tempera\.inkFlash 开\]景深/);
  assert.match(effectSpecLines('tempera', allowed), /tempera\.inkFlash/);
  for (const id of Object.keys(BEAT_EFFECTS)) assert.match(id, /^[a-z]+\.[A-Za-z]+$/);
});

const line = (t, text, extra = {}) => ({ startTime: t, endTime: t + 2.5, fullText: text, words: [], ...extra });
const lyrics = [
  line(0, '编曲 : 伍佰 & China Blue'),
  line(1, '作词：某人'),
  line(10, '第一句主歌'),
  line(13, '第二句主歌'),
  line(16, '不要让我懂 真的不想懂', { isChorus: true }),
  line(19, '心里的深处 思念依然在', { isChorus: true }),
  line(30, '第三句主歌'),
  line(33, '不要让我懂 真的不想懂'),
  line(36, '心里的深处 思念依然在'),
  line(39, '啊'),
  line(45, '啊'),
];

test('credit lines are removed', () => {
  const cleaned = cleanLines(lyrics);
  assert.equal(cleaned.length, 9);
  assert.ok(!cleaned.some((l) => /编曲|作词/.test(l.fullText)));
});

test('untagged repeated chorus lines are marked, a lone repeated interjection is not', () => {
  const marked = markChorus(cleanLines(lyrics));
  const flags = Object.fromEntries(marked.map((m, i) => [`${i}:${m.line.fullText}`, m.chorus]));
  assert.equal(marked[5].chorus, true); // untagged repeat at 33s
  assert.equal(marked[6].chorus, true);
  assert.equal(marked[7].chorus, false, JSON.stringify(flags)); // "啊" is too short
  assert.equal(marked[0].chorus, false);
});

test('song context and brief prompt', () => {
  const context = buildSongContext({
    song: { id: '1', source: 'netease', title: '真的吗', artist: '莫文蔚', album: 'x' },
    lines: lyrics,
    durationSeconds: 322,
    theme: { name: '雨夜思念', description: '雨夜的思念' },
  });
  assert.equal(context.key, 'netease:1');
  assert.equal(context.structure.lines, 9);
  assert.ok(context.structure.charsPerSecond > 0);
  assert.match(context.lyrics, /^0:10 V 第一句主歌/);
  assert.match(context.lyrics, /0:33 C 不要让我懂/);
  const user = buildBriefUser(context);
  assert.match(user, /播放器主题：雨夜思念/);
  assert.ok(BRIEF_SYSTEM.includes('tags 只能从这个列表里选'));
  assert.equal(songKeyOf({ id: null, title: 'a', artist: 'b' }), 't:a|b');
});

const allModes = ['sonnet', 'tempera', 'lumiere', 'hanabi', 'classic', 'cadenza', 'partita', 'fume', 'tilt', 'claddagh',
  'monet', 'pendolo', 'cappella', 'diorama', 'still', 'mod:visualizer52hz:rings'];

test('ranking: a quiet folk story leans to calm narrative modes, never still', () => {
  const brief = {
    tags: ['民谣', '叙事', '怀旧', '温柔'], energy: { overall: 0.3 },
    visual: { motion: 0.3, density: 0.45, warmth: 0.6, space: 0.4, story: 0.8 }, confidence: 0.8,
  };
  const { ranked, unprofiled } = rankModes(brief, allModes);
  console.log('    folk top5:', ranked.slice(0, 5).map((r) => `${r.id} ${r.score}`).join(', '));
  assert.ok(['partita', 'pendolo', 'monet'].includes(ranked[0].id), ranked[0].id);
  assert.notEqual(ranked[0].id, 'still');
  assert.deepEqual(unprofiled, ['mod:visualizer52hz:rings']);
});

test('ranking: a high-energy electronic sci-fi track leans to diorama', () => {
  const brief = {
    tags: ['电子', '科幻', '激昂'], energy: { overall: 0.85 },
    visual: { motion: 0.85, density: 0.5, warmth: 0.25, space: 0.9, story: 0.3 }, confidence: 0.9,
  };
  const { ranked } = rankModes(brief, allModes);
  console.log('    edm top5:', ranked.slice(0, 5).map((r) => `${r.id} ${r.score}`).join(', '));
  assert.equal(ranked[0].id, 'diorama');
});

test('ranking: a playful duet leans to cappella', () => {
  const brief = {
    tags: ['对唱', '俏皮', '流行', '青春'], energy: { overall: 0.55 },
    visual: { motion: 0.45, density: 0.55, warmth: 0.85, space: 0.2, story: 0.6 }, confidence: 0.8,
  };
  const { ranked } = rankModes(brief, allModes);
  console.log('    duet top5:', ranked.slice(0, 5).map((r) => `${r.id} ${r.score}`).join(', '));
  assert.equal(ranked[0].id, 'cappella');
});

test('Task 4: inferSongAxes, dual-axis hard guardrails, cooldown anti-repeat, casting weights and exhaustion fallback', () => {
  const full20 = Object.keys(PROFILES);
  const catalog = createModeCatalog();

  // 1) inferSongAxes: explicit brief fields, legacy deterministic inference, and audio override ("丧词炸曲")
  assert.deepEqual(
    inferSongAxes({ pace: 'static', valence: 'melancholic', energy: { overall: 0.2 } }, null),
    { pace: 'static', valence: 'melancholic', audioOverrode: false },
  );
  assert.deepEqual(
    inferSongAxes({ tags: ['伤感', '孤独'], energy: { overall: 0.25 }, visual: { motion: 0.25 } }, null),
    { pace: 'static', valence: 'melancholic', audioOverrode: false },
  );
  assert.deepEqual(
    inferSongAxes({ pace: 'static', valence: 'melancholic', energy: { overall: 0.3 } }, { ph: 'd', e: 0.78 }),
    { pace: 'dynamic', valence: 'melancholic', audioOverrode: true },
  );

  // 2) Energy hard guardrail: dynamic song blocks all pace === 'static' modes (monet, nebbia, miro, still)
  const highEnergyBrief = {
    pace: 'dynamic', valence: 'neutral', tags: ['摇滚', '激昂'],
    energy: { overall: 0.88 }, visual: { motion: 0.85, density: 0.65, warmth: 0.5, space: 0.6, story: 0.6 },
  };
  const dynRes = rankModes(highEnergyBrief, full20, { profileOf: catalog.profileOf, isModMode: catalog.isModMode });
  assert.equal(dynRes.guardRelaxed, 'none');
  for (const staticId of ['monet', 'nebbia', 'miro', 'still']) {
    assert.equal(dynRes.ranked.some((r) => r.id === staticId), false, `${staticId} must be blocked for dynamic song`);
  }

  // 3) Valence hard guardrail: melancholic song blocks all valence === 'upbeat' modes (cappella, hanabi, tempera, tune, mod:dopamine:stage)
  const sadBrief = {
    pace: 'medium', valence: 'melancholic', tags: ['伤感', '离别', '抒情'],
    energy: { overall: 0.4 }, visual: { motion: 0.35, density: 0.4, warmth: 0.55, space: 0.5, story: 0.8 },
  };
  const sadRes = rankModes(sadBrief, [...full20, 'mod:dopamine:stage'], { profileOf: catalog.profileOf, isModMode: catalog.isModMode });
  assert.equal(sadRes.guardRelaxed, 'none');
  for (const upbeatId of ['cappella', 'hanabi', 'tempera', 'tune', 'mod:dopamine:stage']) {
    assert.equal(sadRes.ranked.some((r) => r.id === upbeatId), false, `${upbeatId} must be blocked for melancholic song`);
  }

  // 4) Cooldown anti-repeat penalties [-0.45, -0.22, -0.10, -0.04]: 2nd place overtakes just-played 1st place
  const baseSad = rankModes(sadBrief, full20, { profileOf: catalog.profileOf }).ranked;
  const firstId = baseSad[0].id;
  const secondId = baseSad[1].id;
  const slots = ['fume', 'classic', 'claddagh', 'machi'].filter((id) => id !== firstId && id !== secondId).slice(0, 3);
  const cooled = rankModes(sadBrief, full20, {
    profileOf: catalog.profileOf,
    recentModes: [firstId, ...slots],
  }).ranked;
  assert.equal(cooled[0].id, secondId, `expected ${secondId} to overtake ${firstId} after -0.45 cooldown`);
  assert.equal(cooled.find((r) => r.id === firstId).cooldownPenalty, 0.45);
  assert.equal(cooled.find((r) => r.id === slots[0]).cooldownPenalty, 0.22);
  assert.equal(cooled.find((r) => r.id === slots[1]).cooldownPenalty, 0.1);
  assert.equal(cooled.find((r) => r.id === slots[2]).cooldownPenalty, 0.04);

  const top4 = pickTopCandidates(cooled, [cooled[0].id, cooled[1].id], 4);
  assert.equal(top4.length, 4);
  assert.ok(top4.filter((item) => ![cooled[0].id, cooled[1].id].includes(item.id)).length >= 2);

  // 5) Casting room weights & ban
  const casting = {
    strategy: 'mod',
    prefs: {
      [firstId]: { status: 'ban' },
      'mod:huajian:stage': { status: 'fav' },
    },
  };
  const castRes = rankModes(sadBrief, [...full20, 'mod:huajian:stage'], {
    profileOf: catalog.profileOf,
    isModMode: catalog.isModMode,
    casting,
  });
  assert.equal(castRes.ranked.some((r) => r.id === firstId), false);
  assert.ok(castRes.banned.includes(firstId));
  const hjItem = castRes.ranked.find((r) => r.id === 'mod:huajian:stage');
  assert.equal(hjItem.castingBoost, 0.2); // +0.12 fav + 0.08 strategy==='mod'

  // 6) Review Focus #2: Guardrail candidate exhaustion fallback (relax valence first, then energy)
  // For sad + dynamic song, strict allows non-static & non-upbeat modes. Ban all of them except 1, leaving upbeat modes available.
  const sadDynBrief = {
    pace: 'dynamic', valence: 'melancholic', tags: ['摇滚', '伤感'],
    energy: { overall: 0.8 }, visual: { motion: 0.8, density: 0.6, warmth: 0.4, space: 0.6, story: 0.6 },
  };
  const strictSurvivors = rankModes(sadDynBrief, full20, { profileOf: catalog.profileOf }).ranked.map((r) => r.id);
  const heavyBans = Object.fromEntries(strictSurvivors.slice(1).map((id) => [id, { status: 'ban' }]));
  const valenceRelaxed = rankModes(sadDynBrief, full20, {
    profileOf: catalog.profileOf,
    casting: { strategy: 'balanced', prefs: heavyBans },
  });
  assert.equal(valenceRelaxed.guardRelaxed, 'valence');
  assert.ok(valenceRelaxed.ranked.length >= 2);
  assert.equal(valenceRelaxed.ranked[0].id, strictSurvivors[0], 'strict survivor ranks above relaxed fallback');

  // Now also ban all upbeat non-static modes so only 1 non-static mode + static modes remain -> relaxes energy too ('both')
  const nonStaticAll = full20.filter((id) => PROFILES[id].pace !== 'static');
  const extremeBans = Object.fromEntries(nonStaticAll.slice(1).map((id) => [id, { status: 'ban' }]));
  const bothRelaxed = rankModes(sadDynBrief, full20, {
    profileOf: catalog.profileOf,
    casting: { strategy: 'balanced', prefs: extremeBans },
  });
  assert.equal(bothRelaxed.guardRelaxed, 'both');
  assert.ok(bothRelaxed.ranked.length >= 2);
});

test('Task 5: dual-axis brief prompt, primary+alt+intensity decision prompt, hallucination guard, pure-music & AbortSignal', async () => {
  // 1) buildBriefMessages includes pace/valence instructions and injects audioSummary
  const ctx = buildSongContext({
    song: { id: '20', source: 'netease', title: '夜驱', artist: 'YOASOBI', album: 'THE BOOK' },
    lines: [line(1, '纯音乐，请欣赏'), line(5, '沉むように溶けてゆくように')],
    durationSeconds: 260,
    isPureMusicText: (text) => text.includes('纯音乐，请欣赏'),
  });
  assert.equal(ctx.structure.lines, 1, 'isPureMusicText lines are stripped');
  const briefMsgs = buildBriefMessages(ctx, 'BPM 130，鼓点冲击 0.82，实测高能动感');
  assert.equal(briefMsgs.length, 2);
  assert.match(briefMsgs[0].content, /"pace"/);
  assert.match(briefMsgs[0].content, /"valence"/);
  assert.match(briefMsgs[1].content, /BPM 130，鼓点冲击 0.82/);

  const pureCtx = buildSongContext({
    song: { id: '21', source: 'netease', title: '无词曲', artist: '某人', album: '' },
    lines: [line(0, '纯音乐，请欣赏')],
    durationSeconds: 180,
    isPureMusicText: (text) => text.includes('纯音乐'),
  });
  assert.equal(pureCtx.instrumental, true);

  const normBrief = parseBrief({
    summary: '快节奏反差舞曲',
    pace: 'dynamic',
    valence: 'melancholic',
    tags: ['流行', '不存在标签'],
    energy: { overall: 1.4, verse: 0.5, chorus: 0.9 },
    visual: { motion: 0.85, density: 0.6, warmth: 0.5, space: 0.5, story: 0.7 },
    confidence: 0.9,
  });
  assert.equal(normBrief.pace, 'dynamic');
  assert.equal(normBrief.valence, 'melancholic');
  assert.deepEqual(normBrief.tags, ['流行']);
  assert.equal(normBrief.energy.overall, 1);

  // 2) buildDecideMessages handles third-party mods outside static PROFILES without throwing,
  //    notes no-tuning for third-party mods, and requests altMode / altParams / animationIntensity
  const catalog = createModeCatalog();
  const candidates = [
    {
      id: 'mod:huajian:stage',
      score: 0.94,
      profile: catalog.profileOf('mod:huajian:stage'),
      modeInfo: { id: 'mod:huajian:stage', label: '花笺', kind: 'mod', tuning: {}, beatEffects: [] },
    },
    {
      id: 'miro',
      score: 0.89,
      profile: catalog.profileOf('miro'),
      modeInfo: {
        id: 'miro',
        label: '米偌',
        kind: 'builtin',
        tuning: { snowNight: { type: 'boolean', defaultValue: false } },
        beatEffects: [],
      },
    },
  ];
  const decideMsgs = buildDecideMessages(normBrief, candidates, [{ id: 'machi', label: '町景' }], {
    title: '夜驱',
    artist: 'YOASOBI',
    recentModes: ['nebbia', 'partita'],
    audioSummary: 'BPM 130，高能动感',
  });
  assert.equal(decideMsgs.length, 2);
  assert.match(decideMsgs[0].content, /altMode/);
  assert.match(decideMsgs[0].content, /altParams/);
  assert.match(decideMsgs[0].content, /animationIntensity/);
  assert.match(decideMsgs[1].content, /mod:huajian:stage（花笺/);
  assert.match(decideMsgs[1].content, /第三方模组无需调参/);
  assert.match(decideMsgs[1].content, /nebbia/);

  // Manual tune messages also accept dynamic modeInfo + profile
  const tuneMsgs = buildManualTuneMessages(normBrief, candidates[1].modeInfo, candidates[1].profile, { title: '夜驱', artist: 'YOASOBI' });
  assert.equal(tuneMsgs.length, 2);
  assert.match(tuneMsgs[1].content, /snowNight\(true\|false\)/);

  // 3) parseDecision guards against hallucinated mode / altMode, clamps animationIntensity, enforces altMode !== mode
  const validSet = new Set(['mod:huajian:stage', 'miro', 'machi']);
  const d1 = parseDecision({
    mode: 'mod:hallucinated:999',
    altMode: 'miro',
    altParams: { snowNight: true },
    animationIntensity: 'turbo-ultra',
    params: { foo: 1 },
    beatEffects: { 'machi.neonPulse': { on: true, strength: 1.2 } },
    reason: '测试防幻觉',
    confidence: 0.8,
  }, validSet);
  assert.equal(d1.mode, null, 'hallucinated mode rejected');
  assert.equal(d1.altMode, 'miro');
  assert.equal(d1.animationIntensity, 'normal', 'invalid intensity falls back to normal');

  const d2 = parseDecision({
    mode: 'miro',
    altMode: 'miro',
    animationIntensity: 'calm',
    reason: '主备撞名拦截',
    confidence: 0.75,
  }, validSet);
  assert.equal(d2.mode, 'miro');
  assert.equal(d2.altMode, null, 'altMode equal to mode rejected');
  assert.equal(d2.animationIntensity, 'calm');

  // 4) llm supports reasoning_effort: 'none' fallback and AbortSignal cancellation
  const pickyReasoningServer = fakeServer({ rejects: [] });
  const origFetch = pickyReasoningServer.fetch;
  let sawNone = false;
  const customFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.reasoning_effort === 'none') {
      sawNone = true;
      return {
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: () => JSON.stringify({ error: { message: "Invalid value: 'none'. Supported values are: 'low', 'medium', 'high'." } }),
        json: () => ({}),
      };
    }
    return origFetch(url, init);
  };
  const rRes = await chatJson({
    fetch: customFetch,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: 'sk-test',
    model: 'o3-mini',
    temperature: 0.3,
    thinkingFields: { reasoning_effort: 'none' },
    system: 's',
    user: 'u',
  });
  assert.equal(sawNone, true);
  assert.equal(rRes.compat.reasoningEffort, 'low');
  assert.equal(pickyReasoningServer.seen[0].body.reasoning_effort, 'low');

  const controller = new AbortController();
  const slowFetch = () => new Promise((resolve) => { setTimeout(() => resolve({ ok: true, json: () => ({}) }), 5000).unref?.(); });
  setTimeout(() => controller.abort(), 15);
  await assert.rejects(
    chatJson({
      fetch: slowFetch,
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-test',
      model: 'gpt-4o-mini',
      temperature: 0.3,
      system: 's',
      user: 'u',
      signal: controller.signal,
    }),
    (err) => err.name === 'AbortError' || /取消/.test(err.message),
  );
});

test('Task 6: dual-layer audio probe (folium.analysis + 100ms throttled stageLayer + contradiction detector)', async () => {
  const testSong = { id: '301', source: 'netease', title: '反差夜曲', artist: '某人', ref: 'r301' };

  // 1) readHostAnalysis: returns null safely when folium.analysis is absent; computes BPM/impact/paceHint when cached
  assert.equal(await readHostAnalysis({}, testSong), null);
  assert.equal(await readHostAnalysis({ analysis: { getBeats: async () => null, getDrums: async () => null } }, testSong), null);

  // 130 BPM -> beat interval ~0.4615s, high impact & kicks
  const beatTimes = Array.from({ length: 64 }, (_, i) => i * (60 / 130));
  const drumTimes = Array.from({ length: 80 }, (_, i) => i * 0.35);
  const analysisRes = await readHostAnalysis({
    analysis: {
      getBeats: async () => ({
        key: 'k',
        times: beatTimes,
        strengths: beatTimes.map(() => 0.8),
        kinds: beatTimes.map((_, i) => (i % 4 === 0 ? 1 : 0)),
        downbeats: beatTimes.filter((_, i) => i % 4 === 0),
        accents: {
          impact: beatTimes.map(() => 0.78),
          low: beatTimes.map(() => 0.62),
          mid: beatTimes.map(() => 0.25),
          high: beatTimes.map(() => 0.13),
          rhythmic: beatTimes.map(() => true),
          pulse: beatTimes.map(() => true),
          trackScale: 0.95,
        },
      }),
      getDrums: async () => ({
        key: 'k',
        times: drumTimes,
        strengths: drumTimes.map(() => 0.75),
        kinds: drumTimes.map((_, i) => i % 3),
      }),
    },
  }, testSong);
  assert.ok(analysisRes);
  assert.ok(analysisRes.bpm >= 128 && analysisRes.bpm <= 132, `unexpected bpm ${analysisRes.bpm}`);
  assert.equal(analysisRes.ph, 'd');
  assert.match(summarizeAudioFingerprint(analysisRes), /130|高能|动感/);

  // 2) createAudioProbe: 100ms throttling, survives stageLayer remount on same songKey, flushes compact <60B fingerprint at >=45s
  const flushed = [];
  const probe = createAudioProbe({
    enabled: () => true,
    onFingerprintReady: (key, fp) => flushed.push({ key, fp }),
  });

  const makeCtx = (power, bass, lineIdx = 0) => ({
    song: testSong,
    lines: [{ startTime: 0, endTime: 10, fullText: 'v', isChorus: false }, { startTime: 10, endTime: 30, fullText: 'c', isChorus: true }],
    isPreview: false,
    staticMode: false,
    isPaused: () => false,
    getDuration: () => 200,
    getLineIndex: () => lineIdx,
    audio: {
      getPower: () => power,
      getBands: () => ({ bass, lowMid: bass * 0.8, mid: 0.4, vocal: 0.5, treble: 0.3 }),
    },
  });

  // First mount: feed 60fps frames (~16.7ms apart) for 25 seconds (0..25000ms) -> ~250 samples
  let frameListeners = [];
  const fakeContainer = { style: {} };
  const unmount1 = probe.mount(fakeContainer, {
    ...makeCtx(0.72, 0.65, 0),
    onFrame: (fn) => { frameListeners.push(fn); return () => {}; },
  });
  for (let t = 0; t < 25000; t += 16.67) {
    frameListeners[0](t);
  }
  const midStatus = probe.getLiveStatus('netease:301');
  assert.ok(midStatus.sampledSeconds >= 24.5 && midStatus.sampledSeconds <= 25.5, `throttled seconds=${midStatus.sampledSeconds}`);
  assert.equal(probe.flushIfReady('netease:301'), null, 'not yet 45s');
  unmount1();

  // Second mount (mode switch remounts stageLayer): accumulator must NOT reset! Feed 25000..46000ms
  frameListeners = [];
  probe.mount(fakeContainer, {
    ...makeCtx(0.84, 0.72, 1),
    onFrame: (fn) => { frameListeners.push(fn); return () => {}; },
  });
  for (let t = 25000; t <= 46000; t += 16.67) {
    frameListeners[0](t);
  }
  const fp = probe.flushIfReady('netease:301');
  assert.ok(fp, 'fingerprint ready after 45s cumulative across remounts');
  assert.ok(JSON.stringify(fp).length < 60, `serialized size=${JSON.stringify(fp).length}`);
  assert.equal(fp.ph, 'd');
  assert.equal(flushed.length, 1);
  assert.equal(flushed[0].key, 'netease:301');
  assert.match(summarizeAudioFingerprint(fp), /音频|能量/);

  // 3) detectContradiction: static brief + 'd' audio -> true; dynamic brief + 's' audio -> true; consistent/medium -> false
  assert.equal(detectContradiction('static', { ph: 'd' }), true);
  assert.equal(detectContradiction('dynamic', { ph: 's' }), true);
  assert.equal(detectContradiction('medium', { ph: 'd' }), false);
  assert.equal(detectContradiction('dynamic', { ph: 'd' }), false);
  assert.equal(probe.detectContradiction({ pace: 'static' }, { ph: 'd' }), true);
});

test('decision prompt carries top-3 detail and the rest as one-liners', () => {
  const brief = { tags: ['摇滚', '激昂'], energy: { overall: 0.8 }, visual: { motion: 0.8, density: 0.7, warmth: 0.5, space: 0.6, story: 0.7 }, confidence: 0.8 };
  const { ranked } = rankModes(brief, allModes);
  const user = buildDecideUser({
    brief, title: 't', artist: 'a', candidates: ranked.slice(0, 3),
    others: [{ id: 'mod:visualizer52hz:rings', label: '52Hz' }], previous: null, recentModes: ['tilt'], userHint: '',
  });
  assert.match(user, /### sonnet（商籁/);
  assert.match(user, /其他模式：mod:visualizer52hz:rings（52Hz）/);
  assert.ok(DECIDE_SYSTEM.includes('"mode"'));
  assert.doesNotMatch(user, /鼓点效果/);
  const withFx = buildDecideUser({
    brief, title: 't', artist: 'a', candidates: ranked.slice(0, 3), others: [], previous: null, recentModes: [], userHint: '',
    effects: { sonnet: ['sonnet.lensTear'] },
  });
  assert.match(withFx, /鼓点效果（智能动感）：\n- sonnet\.lensTear（推镜裂光，跟节拍）/);
  assert.ok(DECIDE_SYSTEM.includes('"effects"'));
});

test('taste: one verdict per song, newest 30 kept, similar songs weigh more', () => {
  const calm = { summary: '安静怀旧', tags: ['民谣', '怀旧', '叙事'], visual: { motion: 0.3, density: 0.4, warmth: 0.7, space: 0.5, story: 0.8 }, energy: { overall: 0.35 } };
  const loud = { summary: '激昂摇滚', tags: ['摇滚', '激昂'], visual: { motion: 0.9, density: 0.8, warmth: 0.5, space: 0.6, story: 0.5 }, energy: { overall: 0.9 } };
  assert.equal(similarity(briefPrint(calm), briefPrint(calm)), 1);
  assert.ok(similarity(briefPrint(calm), briefPrint(loud)) < 0.3);

  let taste = emptyTaste();
  taste = addFeedback(taste, { k: 'a', t: '甲', ...briefPrint(calm), kind: 'switch', from: 'tilt', to: 'partita' });
  taste = addFeedback(taste, { k: 'a', t: '甲', ...briefPrint(calm), kind: 'down', from: 'partita' }); // replaces the first
  assert.equal(taste.items.length, 1);
  assert.equal(taste.items[0].kind, 'down');
  for (let i = 0; i < 40; i += 1) taste = addFeedback(taste, { k: `s${i}`, ...briefPrint(calm), kind: 'up', to: 'classic' });
  assert.equal(taste.items.length, TASTE_MAX);

  let t2 = emptyTaste();
  t2 = addFeedback(t2, { k: 'x', t: '安静的歌', ...briefPrint(calm), kind: 'switch', from: 'tilt', to: 'partita' });
  t2 = addFeedback(t2, { k: 'y', t: '另一首', ...briefPrint(calm), kind: 'switch', from: 'tilt', to: 'partita' });
  const near = tasteBias(t2, briefPrint(calm));
  const far = tasteBias(t2, briefPrint(loud));
  assert.ok(near.partita > far.partita && far.partita > 0, JSON.stringify({ near, far }));
  assert.ok(near.tilt < 0 && near.tilt >= -0.15);
  assert.deepEqual(similarExamples(t2, briefPrint(calm), 'x').map((item) => item.k), ['y']);
  assert.equal(similarExamples(t2, briefPrint(loud), 'z').length, 0);
  const summary = tasteSummary(t2);
  assert.deepEqual(summary.liked.map((item) => item.mode), ['partita']);
  assert.deepEqual(summary.disliked.map((item) => item.mode), ['tilt']);
  assert.match(describeItem(t2.items[0]), /《安静的歌》（安静怀旧，民谣、怀旧、叙事）：AI 选了 tilt，用户改成 partita/);
});

test('taste reaches the ranking and the prompt', () => {
  const brief = { tags: ['民谣', '怀旧'], energy: { overall: 0.35 }, visual: { motion: 0.3, density: 0.4, warmth: 0.7, space: 0.5, story: 0.8 }, confidence: 0.8 };
  const plain = rankModes(brief, allModes).ranked;
  const leader = plain[0].id;
  const pushed = rankModes(brief, allModes, { [leader]: -0.15, monet: 0.12 }).ranked;
  assert.equal(pushed.find((item) => item.id === leader).score, Math.round((plain[0].score - 0.15) * 1000) / 1000);
  assert.equal(pushed.find((item) => item.id === 'monet').why.taste, 0.12);
  const user = buildDecideUser({
    brief, title: 't', artist: 'a', candidates: plain.slice(0, 3), others: [], previous: null, recentModes: [], userHint: '',
    taste: { summary: '常主动选 云阶', examples: ['《甲》：AI 选了 倾诉，用户改成 云阶'] }, avoid: 'tilt（倾诉）',
  });
  assert.match(user, /用户口味（从用户过去的修改学到的）：\n- 整体：常主动选 云阶\n- 《甲》：AI 选了 倾诉，用户改成 云阶/);
  assert.match(user, /这次要避开的模式：tilt（倾诉）/);
  assert.ok(DECIDE_SYSTEM.includes('用户口味'));
});

test('tuning prompt: only the chosen mode, its knobs and its beat effects', () => {
  const brief = { summary: '说唱', tags: ['说唱'], visual: { motion: 0.7 }, energy: { overall: 0.7 } };
  const user = buildTuneUser({ brief, title: 't', artist: 'a', mode: 'tempera', effects: ['tempera.inkFlash'], userHint: '' });
  assert.match(user, /用户选定的模式：\n### tempera（凝彩）/);
  assert.match(user, /depthOfField\(0~2\)\[需效果 tempera\.inkFlash 开\]/);
  assert.match(user, /- tempera\.inkFlash（墨染奥行/);
  assert.doesNotMatch(user, /### sonnet/);
  assert.ok(TUNE_SYSTEM.includes('模式不能改') && TUNE_SYSTEM.includes('"params"') && !TUNE_SYSTEM.includes('"mode"'));
});

test('safe moments: line-boundary window (before first line, 0.35s short gaps, early next-line start, after last line)', () => {
  const shortGapLines = [
    { startTime: 10, endTime: 12.5, fullText: '第一句主歌', words: [] },
    { startTime: 12.85, endTime: 15.5, fullText: '第二句主歌（仅 0.35s 间隙）', words: [] },
    { startTime: 18, endTime: 21, fullText: '第三句主歌', words: [] },
  ];
  assert.equal(isSafeMoment(shortGapLines, 5), true); // well before first line
  assert.equal(isSafeMoment(shortGapLines, 9.85), false); // 0.15s right before first line breath
  assert.equal(isSafeMoment(shortGapLines, 11.2), false); // middle of sung line 1
  assert.equal(isSafeMoment(shortGapLines, 12.65), true); // inside 0.35s gap (was false in 1.1.0)
  assert.equal(isSafeMoment(shortGapLines, 13.1), true); // 0.25s into line 2 start (<= +0.35s boundary)
  assert.equal(isSafeMoment(shortGapLines, 14.0), false); // middle of sung line 2
  assert.equal(isSafeMoment(shortGapLines, 21.1), true); // after last line
  assert.equal(isSafeMoment([], 100), true); // untimed / instrumental
});

test('Task 7: legacy data import (song:* + decisions:online:*), gap-fill only, dead mode pruning & malformed safety', async () => {
  // Malformed JSON never throws (Review Focus #5)
  assert.equal(parseLegacyData('{broken-json'), null);
  assert.equal(parseLegacyData(null), null);
  assert.equal(parseLegacyData('[]'), null);

  const legacyPayload = JSON.stringify({
    'song:netease:100': {
      b: { summary: '已有老歌', tags: ['流行'], confidence: 0.8 },
      d: { mode: 'machi', params: {}, reason: '老记忆', confidence: 0.8 },
      u: { mode: 'miro', params: { snowNight: true }, at: 1234 },
      locked: true, // imported u must reset locked to false per spec
    },
    'song:netease:101': {
      b: { summary: '卸载模组老歌', tags: ['电子'], confidence: 0.8 },
      d: { mode: 'mod:uninstalled-dead:stage', params: {}, reason: '死模式' },
    },
    'decisions:online:qq:202': {
      mode: 'partita',
      params: { staggerMax: 120 },
      reason: '初代模组记录',
      at: 5678,
    },
    taste: {
      v: 1,
      items: [
        { k: 'netease:100', kind: 'up', to: 'miro' },
        { k: 'netease:dead', kind: 'up', to: 'mod:uninstalled-dead:stage' },
      ],
    },
    modeProfiles: {
      'mod:huajian:stage': { label: '花笺', host: '花笺旧画像', at: 100 },
      'mod:uninstalled-dead:stage': { label: '死模组', host: '死', at: 100 },
    },
  });

  const parsed = parseLegacyData(legacyPayload);
  assert.ok(parsed);
  assert.ok(parsed.songs['netease:100']);
  assert.ok(parsed.songs['qq:202'], 'online: prefix stripped from decisions:online:*');

  const backing = new Map();
  const store = createStore({
    get: async (k) => (backing.has(k) ? JSON.parse(backing.get(k)) : undefined),
    set: async (k, v) => { backing.set(k, JSON.stringify(v)); },
    delete: async (k) => { backing.delete(k); },
  });
  // Seed existing local decision for netease:100 -> must NOT be overwritten!
  await store.saveDecision('netease:100', { mode: 'sonnet', params: {}, reason: '本机最新选择', confidence: 0.95 });

  const liveModes = new Set(['sonnet', 'machi', 'miro', 'partita', 'mod:huajian:stage']);
  const report = await mergeLegacyIntoStore(store, parsed, liveModes);
  assert.equal((await store.getSong('netease:100')).d.mode, 'sonnet', 'existing memory not overwritten');
  assert.equal((await store.getSong('netease:100')).u, undefined, 'existing song choice not clobbered');
  assert.equal((await store.getSong('qq:202')).d.mode, 'partita', 'missing legacy decision imported');
  assert.equal((await store.getSong('netease:101'))?.d, undefined, 'uninstalled dead mode stripped');
  assert.ok(report.skippedDead >= 1);
  assert.equal(report.mergedTaste, 1, 'dead taste item skipped, live one merged');
  assert.equal(Object.keys(await store.getModeProfiles()).includes('mod:uninstalled-dead:stage'), false);

  // Also check imported u sets locked: false on fresh song
  const parsed2 = parseLegacyData({
    'song:netease:303': { u: { mode: 'miro', at: 1 }, locked: true },
  });
  await mergeLegacyIntoStore(store, parsed2, liveModes);
  const s303 = await store.getSong('netease:303');
  assert.equal(s303.u.mode, 'miro');
  assert.equal(Boolean(s303.locked), false, 'imported manual record is unlocked preferred mode');

  // pickAndReadLegacyFile via folium.ui.pickFile
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, text: async () => (url === 'folia-mod://legacy.json' ? '{"recent":["miro"]}' : '') });
  try {
    const pickedRes = await pickAndReadLegacyFile({
      ui: { pickFile: async () => ({ url: 'folia-mod://legacy.json', name: 'legacy.json', size: 19 }) },
    });
    assert.equal(pickedRes.ok, true);
    assert.match(pickedRes.raw, /miro/);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('Task 7: director timeout fallback, 3-state anti-repeat routing, rapid chooseMode epoch guard & independent yielding', async () => {
  const backing = new Map();
  const store = createStore({
    get: async (k) => (backing.has(k) ? JSON.parse(backing.get(k)) : undefined),
    set: async (k, v) => { backing.set(k, JSON.stringify(v)); },
    delete: async (k) => { backing.delete(k); },
  });
  const hostState = {
    mode: 'classic',
    intensity: 'normal',
    tunings: {
      classic: { breathingFloatMultiplier: 1 },
      machi: { cameraIntensity: 1 },
      miro: { snowNight: false, rippleIntensity: 0.5 },
      nebbia: { fogDensity: 0.8 },
      partita: { staggerMax: 90 },
    },
  };
  const liveModes = [
    { id: 'classic', label: '流光', kind: 'builtin', tuning: { breathingFloatMultiplier: { type: 'number', min: 0, max: 2, step: null, defaultValue: 1 } }, beatEffects: [] },
    { id: 'machi', label: '町景', kind: 'builtin', tuning: { cameraIntensity: { type: 'number', min: 0, max: 2, step: null, defaultValue: 1 } }, beatEffects: [] },
    { id: 'miro', label: '米偌', kind: 'builtin', tuning: { snowNight: { type: 'boolean', defaultValue: false }, rippleIntensity: { type: 'number', min: 0, max: 2, step: null, defaultValue: 0.5 } }, beatEffects: [] },
    { id: 'nebbia', label: '雾笺', kind: 'builtin', tuning: { fogDensity: { type: 'number', min: 0, max: 2, step: null, defaultValue: 0.8 } }, beatEffects: [] },
    { id: 'partita', label: '云阶', kind: 'builtin', tuning: { staggerMax: { type: 'number', min: 0, max: 180, step: null, defaultValue: 90 } }, beatEffects: [] },
  ];
  const playState = {
    song: { id: '1', source: 'netease', title: '连绵长句', artist: '歌手A', ref: 's1' },
    position: 10, // permanently inside [0, 100] sung line!
    duration: 120,
    state: 'playing',
  };
  let currentLines = [{ startTime: 0, endTime: 100, fullText: '一整首不间断连绵说唱长句', words: [] }];
  let llmHandler = async () => ({ mode: 'partita', altMode: 'machi', altParams: { cameraIntensity: 1.5 }, params: { staggerMax: 140 }, animationIntensity: 'normal', reason: '合适', confidence: 0.85 });

  const mockFolium = {
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 1 } },
    log: { info() {}, warn() {}, error() {} },
    events: { on: () => () => {} },
    ui: { toast() {}, pickFile: async () => null },
    playback: {
      getState: () => ({ ...playState }),
      getLoopMode: () => 'off',
      getQueue: () => ({ items: [], length: 0, currentIndex: -1, kind: 'queue', version: 'v1' }),
    },
    lyrics: { getLines: () => currentLines, isPureMusicText: () => false },
    omni: { getLyrics: async () => ({ lines: currentLines, isPureMusic: false }) },
    secrets: { get: async () => 'sk-test-key' },
    net: {
      fetch: async (_url, init) => {
        if ('signal' in (init ?? {})) throw new TypeError('invalid-arguments: signal is not allowed in FoliumFetchInit');
        structuredClone(init); // [P0-1] Electron IPC structured clone sentinel
        const body = JSON.parse(init.body);
        const sys = body.messages[0].content;
        let payload;
        if (sys.includes('音乐分析师')) {
          payload = { summary: '舒缓叙事', pace: 'medium', valence: 'neutral', tags: ['叙事', '流行'], energy: { overall: 0.45 }, visual: { motion: 0.4, density: 0.45, warmth: 0.6, space: 0.45, story: 0.8 }, known: true, confidence: 0.85 };
        } else {
          payload = await llmHandler(body);
        }
        return {
          ok: true,
          status: 200,
          statusText: 'OK',
          text: () => JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
          json: () => ({ choices: [{ message: { content: JSON.stringify(payload) }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
        };
      },
    },
    visualizer: {
      listModes: () => liveModes,
      getMode: () => hostState.mode,
      setMode: (m) => { hostState.mode = m; return { ok: true, mode: m }; },
      getTuning: (m) => ({ ...(hostState.tunings[m] ?? {}) }),
      setTuning: (m, p) => { hostState.tunings[m] = { ...(hostState.tunings[m] ?? {}), ...p }; return { ok: true, tuning: { ...hostState.tunings[m] }, ignored: [] }; },
      getBeatEffects: () => ({ smartBeat: 'off', effects: [] }),
      setBeatEffects: () => ({ ok: true, state: { smartBeat: 'off', effects: [] }, ignored: [] }),
      getAnimationIntensity: () => hostState.intensity,
      setAnimationIntensity: (v) => { hostState.intensity = v; return { ok: true, intensity: v }; },
    },
  };

  const host = createHostAdapter(mockFolium);
  const director = createDirector({
    folium: mockFolium,
    host,
    store,
    maxSafeWaitMs: 120, // short timeout injected for unit test
    userChangeGraceMs: 20,
    settings: () => ({
      provider: 'openai', baseUrl: '', model: 'gpt-4o-mini', thinking: 'none', temperature: 0.3,
      autoDecide: true, applyParams: true, beatFx: true, adjustIntensity: true,
      audioProbe: true, describeMods: false, learnTaste: true, remember: true, prefetch: false, economy: false,
      userHint: '', currency: '¥', priceIn: 0, priceOut: 0,
    }),
  });

  // 1) Timeout fallback & busy decoupling: song stays mid-line, waits ~120ms (busy === false during wait!), then force-applies
  await director.confirmLegacyKeyForCurrentEndpoint();
  await director.start();
  const waitStart = performance.now();
  while (hostState.mode !== 'partita' && performance.now() - waitStart < 1000) {
    if (director.getState().current?.phase === 'waiting-gap') {
      assert.equal(director.getState().busy, false, 'waiting-gap must not hold global busy lock');
    }
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.equal(hostState.mode, 'partita', 'must force-apply after maxSafeWaitMs instead of hanging forever');

  // 2) Rapid chooseMode race (Review Focus #4): machi (delayed 80ms) then 10ms later miro (fast 10ms)
  playState.position = 105; // safe moment
  llmHandler = async (body) => {
    const u = body.messages[1].content;
    if (u.includes('### machi')) {
      await new Promise((r) => setTimeout(r, 80));
      return { params: { cameraIntensity: 1.95 }, reason: '过期调参' };
    }
    await new Promise((r) => setTimeout(r, 10));
    return { params: { snowNight: true, rippleIntensity: 1.6 }, reason: '米偌生效' };
  };
  const pSwap1 = director.chooseMode('machi');
  assert.equal(hostState.mode, 'machi', 'first chooseMode switches immediately');
  await new Promise((r) => setTimeout(r, 10));
  const pSwap2 = director.chooseMode('miro');
  assert.equal(hostState.mode, 'miro', 'second chooseMode switches immediately without busy rejection');
  await Promise.all([pSwap1, pSwap2]);
  await new Promise((r) => setTimeout(r, 90));
  assert.equal(hostState.mode, 'miro');
  assert.equal(hostState.tunings.machi.cameraIntensity, 1, 'stale machi background tuning silently discarded by manualTuneEpoch');
  assert.equal(hostState.tunings.miro.snowNight, true, 'latest miro tuning applied');

  // 3) 3-state remembered song anti-repeat routing
  // Seed song 2 with primary 'miro' and altMode 'nebbia' (altParams: { fogDensity: 1.7 })
  await store.saveBrief('netease:2', { summary: '静歌2', pace: 'static', valence: 'melancholic', tags: ['伤感'], confidence: 0.9 });
  await store.saveDecision('netease:2', {
    mode: 'miro', params: { snowNight: true }, altMode: 'nebbia', altParams: { fogDensity: 1.7 },
    intensity: 'calm', reason: '静谧手写', confidence: 0.9,
  });
  // Currently recentModes[0] === 'miro'! Playing unlocked song 2 must collide and slide 0-cost to altMode 'nebbia' + altParams!
  playState.song = { id: '2', source: 'netease', title: '熟歌二号', artist: '歌手B', ref: 's2' };
  await director.onSongChanged(playState.song);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(hostState.mode, 'nebbia', 'colliding unlocked song slides 0-cost to altMode');
  assert.equal(hostState.tunings.nebbia.fogDensity, 1.7, 'altParams applied on anti-repeat slide');
  assert.equal(director.getState().current.phase, 'anti-repeat');

  // Now lock song 2 while anti-repeat is showing 'nebbia' -> [P2-2] WYSIWYL: locks 'nebbia' on screen!
  await director.toggleLockCurrent();
  assert.equal((await store.getSong('netease:2')).locked, true);
  assert.equal((await store.getSong('netease:2')).u?.mode, 'nebbia', 'WYSIWYL locks currently displayed anti-repeat mode');
  await store.pushRecentMode('nebbia'); // force collision on nebbia
  hostState.mode = 'classic';
  await director.onSongChanged(playState.song);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(hostState.mode, 'nebbia', 'locked song keeps WYSIWYL mode even on collision');
  assert.equal(director.getState().current.phase, 'locked');

  // 4) Independent dimension yielding & [P1-1] grace period protection:
  //    Within userChangeGraceMs (20ms), host theme switch emitting origin='user' is ignored;
  //    After userChangeGraceMs (30ms), user changing animationIntensity yields intensity only, NOT mode/params!
  playState.song = { id: '3', source: 'netease', title: '新歌三号', artist: '歌手C', ref: 's3' };
  llmHandler = async () => {
    await new Promise((r) => setTimeout(r, 60));
    return { mode: 'machi', altMode: 'partita', params: { cameraIntensity: 1.4 }, animationIntensity: 'chaotic', reason: '微缩夜景', confidence: 0.9 };
  };
  const song3Promise = director.onSongChanged(playState.song);
  await new Promise((r) => setTimeout(r, 5)); // 5ms < 20ms grace -> must be ignored!
  director.onAnimationIntensityChanged('normal', { kind: 'user', modId: null });
  assert.equal(director.getState().current.userOverrodeIntensity, false, 'host theme bounce within grace period must be ignored');
  await new Promise((r) => setTimeout(r, 25)); // 30ms > 20ms grace -> real user override!
  hostState.intensity = 'calm';
  director.onAnimationIntensityChanged('calm', { kind: 'user', modId: null });
  assert.equal(director.getState().current.userOverrodeIntensity, true);
  await song3Promise;
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(hostState.mode, 'machi', 'mode still applied despite user overriding animationIntensity');
  assert.equal(hostState.tunings.machi.cameraIntensity, 1.4, 'params still applied');
  assert.equal(hostState.intensity, 'calm', 'user-overridden animationIntensity preserved');

  director.stop();
});

const createMiniDom = () => {
  const makeNode = (tag, doc) => {
    const listeners = new Map();
    const node = {
      tagName: String(tag).toUpperCase(),
      ownerDocument: doc,
      className: '',
      style: {},
      type: '',
      value: '',
      open: false,
      disabled: false,
      dataset: {},
      children: [],
      parentNode: null,
      _text: '',
      get textContent() {
        if (this.children.length === 0) return this._text;
        return this._text + this.children.map((c) => c.textContent).join('');
      },
      set textContent(val) {
        this._text = String(val ?? '');
        this.children = [];
      },
      append(...items) {
        for (const item of items) {
          if (item === null || item === undefined) continue;
          const child = typeof item === 'string' ? makeNode('#text', doc) : item;
          if (typeof item === 'string') child._text = item;
          child.parentNode = this;
          this.children.push(child);
        }
      },
      appendChild(child) { this.append(child); return child; },
      insertBefore(child, ref) {
        child.parentNode = this;
        const idx = this.children.indexOf(ref);
        if (idx === -1) this.children.push(child);
        else this.children.splice(idx, 0, child);
        return child;
      },
      replaceChildren(...items) {
        this.children = [];
        this._text = '';
        this.append(...items);
      },
      remove() {
        if (!this.parentNode) return;
        const idx = this.parentNode.children.indexOf(this);
        if (idx !== -1) this.parentNode.children.splice(idx, 1);
        this.parentNode = null;
      },
      contains(target) {
        let cur = target;
        while (cur) {
          if (cur === this) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      setAttribute(k, v) { this[k] = v; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
      },
      dispatchEvent(evt) {
        const event = { target: this, preventDefault() {}, stopPropagation() {}, ...evt };
        for (const fn of [...(listeners.get(event.type) ?? [])]) fn(event);
      },
    };
    return node;
  };
  const doc = {
    activeElement: null,
    createElement(tag) { return makeNode(tag, doc); },
  };
  doc.body = makeNode('body', doc);
  return { doc, root: makeNode('div', doc) };
};

test('Task 8: zero-drop panel rendering, 2000ms pointer guard, plain-language red line & Folium 2.0 client entry', async () => {
  // 1) computeRenderSignature deterministic equality & mutation sensitivity
  const baseState = {
    current: {
      key: 'netease:1',
      song: { title: '晴天', artist: '周杰伦' },
      phase: 'anti-repeat',
      message: '',
      locked: false,
      audioBadge: 'calibrated',
      decision: { mode: 'machi', intensity: 'normal', reason: '街景贴合校园回忆', confidence: 0.88 },
      brief: { summary: '晴朗校园', mood: ['怀旧'], tags: ['流行', '怀旧'], confidence: 0.85 },
      ranked: [{ id: 'machi', score: 0.95, why: { fit: ['流行'], avoid: [] } }, { id: 'partita', score: 0.91, why: { fit: ['怀旧'], avoid: [] } }],
      usage: { calls: 0, input: 0, output: 0, cached: 0, cost: 0 },
    },
    next: null,
    totals: { calls: 2, input: 1000, output: 120, cached: 400, cost: 0 },
    describingMods: false,
    beat: 'on',
    intensity: 'normal',
    intensitySupported: true,
    casting: { strategy: 'balanced', prefs: {} },
    modes: [
      { id: 'machi', label: '町景', kind: 'builtin', source: 'builtin', baseSource: 'builtin', status: 'normal', note: '' },
      { id: 'mod:huajian:stage', label: '花笺', kind: 'mod', source: 'curated', baseSource: 'curated', status: 'fav', note: '' },
      { id: 'mod:new:one', label: '未知新模组', kind: 'mod', source: 'unknown', baseSource: 'unknown', status: 'normal', note: '' },
    ],
  };
  const sig1 = computeRenderSignature(baseState);
  const sig2 = computeRenderSignature(structuredClone(baseState));
  assert.equal(sig1, sig2);
  const mutatedState = structuredClone(baseState);
  mutatedState.current.locked = true;
  assert.notEqual(sig1, computeRenderSignature(mutatedState));

  // 2) Pointer-hold deferred rendering + pointerup flush + >2000ms auto-unlock (Review Focus #4)
  const { root } = createMiniDom();
  let liveState = structuredClone(baseState);
  const renderSubs = new Set();
  let everyCalled = false;
  const fakeDirector = {
    getState: () => liveState,
    onRender: (fn) => { renderSubs.add(fn); return () => renderSubs.delete(fn); },
    getTaste: () => ({ items: [], summary: '' }),
    decideNow: async () => 'ok',
    restoreSnapshot: async () => 'ok',
    restore: async () => 'ok',
    testConnection: async () => ({}),
    toggleLockCurrent: async () => 'ok',
    feedback: async () => 'ok',
    chooseMode: async () => 'ok',
    setCastingStrategy: async () => 'ok',
    setCastingPref: async () => 'ok',
    redescribeMods: async () => 'ok',
    importLegacyData: async () => 'ok',
    clearTaste: async () => 'ok',
  };
  const fakeCtx = {
    locale: 'zh-CN',
    every: () => { everyCalled = true; return () => {}; },
    onDispose: () => {},
  };
  const unmountPanel = mountPanel(root, fakeCtx, {
    director: fakeDirector,
    settings: () => ({ provider: 'openai', baseUrl: '', model: 'gpt-4o-mini', learnTaste: true, beatFx: true, priceIn: 0, priceOut: 0, currency: '¥', devTools: false }),
  });
  assert.equal(everyCalled, false, 'ctx.every(1000) polling must be completely removed');
  assert.match(root.textContent, /晴天 - 周杰伦/);
  assert.match(root.textContent, /防撞车，临时换了个同风格/);
  assert.match(root.textContent, /已听过校准/);
  assert.match(root.textContent, /宁静|正常|狂热/);
  assert.match(root.textContent, /📌 锁定这首歌/);

  const panelRoot = root.children.find((c) => c.className === 'ad') ?? root;

  // Hold pointer down -> update song within 500ms -> DOM must NOT rebuild yet
  panelRoot.dispatchEvent({ type: 'pointerdown' });
  liveState = structuredClone(liveState);
  liveState.current.song.title = '按下期间的新歌';
  renderSubs.forEach((fn) => fn());
  assert.doesNotMatch(root.textContent, /按下期间的新歌/, 'DOM must not rebuild while pointer is held');

  // Release pointerup -> schedules flush on next macrotask so click on live DOM is never swallowed
  panelRoot.dispatchEvent({ type: 'pointerup' });
  await new Promise((r) => setTimeout(r, 15));
  assert.match(root.textContent, /按下期间的新歌/, 'DOM flushes on next macrotask after pointerup');

  // Now simulate host swallowing pointerup for > 2000ms -> must auto-unlock and render!
  panelRoot.dispatchEvent({ type: 'pointerdown' });
  liveState = structuredClone(liveState);
  liveState.current.song.title = '超时自动解锁后的歌';
  renderSubs.forEach((fn) => fn());
  assert.doesNotMatch(root.textContent, /超时自动解锁后的歌/, 'still held before 2000ms');
  await new Promise((r) => setTimeout(r, 2100));
  assert.match(root.textContent, /超时自动解锁后的歌/, 'must auto-release pointer hold after 2000ms');

  // 3) Plain-language red line check on rendered text (all 6 terms) AND panel.mjs source literals
  const panelSource = fs.readFileSync(new URL('../src/panel.mjs', import.meta.url), 'utf8');
  for (const forbidden of ['软锁', '硬锁', 'altMode', 'recentModes', '分位', '冷却权重']) {
    assert.equal(root.textContent.includes(forbidden), false, `rendered panel must not contain jargon: ${forbidden}`);
  }
  for (const forbiddenSrc of ['软锁', '硬锁', 'recentModes', '分位', '冷却权重', '"altMode"', "'altMode'", '`altMode`']) {
    assert.equal(panelSource.includes(forbiddenSrc), false, `panel.mjs source must not contain jargon copy: ${forbiddenSrc}`);
  }
  unmountPanel();

  // 4) client.mjs activates cleanly on Folium { major: 2, minor: 0 }, registering settings, panel & stageLayers
  const regCalls = {};
  const clientFolium = {
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 0 } },
    log: { info() {}, warn() {}, error() {} },
    ui: { toast() { throw new Error('must not toast version error on Folium 2.0'); }, openPlayerPanel() {} },
    visualizer: {
      listModes: () => [{ id: 'classic', label: '流光', kind: 'builtin', tuning: {}, beatEffects: [] }],
      getMode: () => 'classic',
      setMode: () => ({ ok: true, mode: 'classic' }),
      getTuning: () => ({}),
      setTuning: () => ({ ok: true, tuning: {}, ignored: [] }),
      getBeatEffects: () => ({ smartBeat: 'off', effects: [] }),
      setBeatEffects: () => ({ ok: true, state: { smartBeat: 'off', effects: [] }, ignored: [] }),
      getAnimationIntensity: () => 'normal',
      setAnimationIntensity: () => ({ ok: true, intensity: 'normal' }),
    },
    events: { on: () => () => {} },
    playback: { getState: () => ({ song: null, position: 0, duration: 0, state: 'stopped' }), getLoopMode: () => 'off', getQueue: () => ({ items: [], length: 0, currentIndex: -1, kind: 'queue', version: 'v' }) },
    lyrics: { getLines: () => [], isPureMusicText: () => false },
    storage: { get: async () => undefined, set: async () => {}, delete: async () => {} },
    secrets: { get: async () => '', subscribe: () => () => {} },
    net: { fetch: async () => ({ ok: false, status: 500, text: () => '', json: () => ({}) }) },
    registries: new Proxy({}, {
      get: (_, name) => ({
        register: (def) => {
          regCalls[name] = regCalls[name] ?? [];
          regCalls[name].push(def);
          if (name === 'settingsSections') {
            const defaults = Object.fromEntries(def.settings.filter((s) => s.type !== 'secret').map((s) => [s.key, s.defaultValue]));
            return { id: def.id, unregister() {}, settings: { get: () => defaults, set() {}, onChange: () => () => {} } };
          }
          return { id: def.id, unregister() {} };
        },
      }),
    }),
  };
  const clientDispose = await activateClient(clientFolium);
  assert.equal(typeof clientDispose, 'function');
  assert.equal(regCalls.settingsSections?.length, 1);
  assert.equal(regCalls.playerPanelTabs?.length, 1);
  assert.equal(regCalls.stageLayers?.length, 1);
  clientDispose();
});

test('provider presets and URL building', () => {
  assert.equal(endpointUrl('api.deepseek.com', 'chat/completions'), 'https://api.deepseek.com/v1/chat/completions');
  assert.equal(endpointUrl('https://x.com/v1/', 'chat/completions'), 'https://x.com/v1/chat/completions');
  assert.equal(endpointUrl('https://x.com/v1/chat/completions', 'models'), 'https://x.com/v1/models');
  assert.equal(endpointUrl(PROVIDERS.gemini.url, 'chat/completions'), 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
  assert.equal(endpointUrl(PROVIDERS.volcengine.url, 'chat/completions'), 'https://ark.cn-beijing.volces.com/api/v3/chat/completions');
  assert.equal(endpointUrl(PROVIDERS.ollama.url, 'models'), 'http://localhost:11434/v1/models');
  assert.equal(endpointUrl('https://gw.example.com/v1?api-version=2', 'chat/completions'), 'https://gw.example.com/v1/chat/completions?api-version=2');
  assert.equal(baseUrlFor({ provider: 'openai', baseUrl: '' }), 'https://api.openai.com/v1');
  assert.equal(baseUrlFor({ provider: 'openai', baseUrl: ' https://my.proxy/v1 ' }), 'https://my.proxy/v1');
  assert.equal(baseUrlFor({ provider: 'custom', baseUrl: '' }), '');
  assert.equal(thinkingMethodFor({ method: 'auto', provider: 'custom', url: 'https://api.deepseek.com' }), 'thinking');
  assert.equal(thinkingMethodFor({ method: 'auto', provider: 'dashscope', url: '' }), 'enable_thinking');
  assert.equal(thinkingMethodFor({ method: 'auto', provider: 'custom', url: 'https://unknown.ai/v1' }), 'none');
  assert.equal(thinkingMethodFor({ method: 'none', provider: 'deepseek', url: '' }), 'none');
  assert.ok(isLocalUrl('http://localhost:11434/v1') && isLocalUrl('http://127.0.0.1:1234') && !isLocalUrl('https://api.openai.com/v1'));
  assert.deepEqual(usageOf({ prompt_tokens: 10, completion_tokens: 3, prompt_cache_hit_tokens: 4 }), { input: 10, output: 3, cached: 4, reasoning: 0 });
});

/* A fake OpenAI-compatible server that rejects the fields a picky provider would. */
const fakeServer = ({ rejects = [], requireCompletionTokens = false, thinks = false, models = ['m-1'] }) => {
  const seen = [];
  const reply = (status, data) => ({ ok: status < 300, status, statusText: '', text: () => JSON.stringify(data), json: () => data });
  const fetch = async (url, init) => {
    if ('signal' in (init ?? {})) throw new TypeError('invalid-arguments: signal is not allowed in FoliumFetchInit');
    structuredClone(init); // [P0-1] Electron IPC structured clone sentinel
    if (url.endsWith('/models')) return reply(200, { data: models.map((id) => ({ id })) });
    const body = JSON.parse(init.body);
    seen.push({ url, body, auth: init.headers.Authorization });
    for (const field of rejects) if (field in body) return reply(400, { error: { message: `Unrecognized request argument supplied: ${field}` } });
    if (requireCompletionTokens && 'max_tokens' in body) return reply(400, { error: { message: "Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead." } });
    const message = { content: '```json\n{"ok":true}\n```', ...(thinks ? { reasoning_content: '...' } : {}) };
    return reply(200, { choices: [{ message, finish_reason: 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 2 } });
  };
  return { fetch, seen };
};

test('adaptive requests: drops what a provider rejects and remembers it', async () => {
  const server = fakeServer({ rejects: ['response_format', 'reasoning_effort', 'temperature'], requireCompletionTokens: true });
  const args = { fetch: server.fetch, baseUrl: 'https://picky.example/v1', apiKey: 'sk-x', model: 'm-1', temperature: 0.3, thinkingFields: THINKING_OFF.reasoning_effort, system: 's', user: 'u' };
  const result = await chatJson(args);
  assert.deepEqual(result.json, { ok: true });
  assert.equal(result.compat.maxTokensField, 'max_completion_tokens');
  assert.deepEqual([...result.compat.drop].sort(), ['reasoning_effort', 'response_format', 'temperature']);
  const calls = server.seen.length;
  const again = await chatJson({ ...args, compat: result.compat });
  assert.deepEqual(again.json, { ok: true });
  assert.equal(server.seen.length, calls + 1, 'second call goes straight through');
});

test('local endpoint: no key, no Authorization header; thinking is reported', async () => {
  const server = fakeServer({ thinks: true });
  const result = await chatJson({ fetch: server.fetch, baseUrl: PROVIDERS.ollama.url, apiKey: '', model: 'qwen3', temperature: 0.3, system: 's', user: 'u' });
  assert.equal(server.seen[0].auth, undefined);
  assert.equal(result.thought, true);
  assert.deepEqual(await listModels({ fetch: server.fetch, baseUrl: PROVIDERS.ollama.url, apiKey: '' }), ['m-1']);
});

test('errors are explained and never echo the key', async () => {
  const fetch = async () => ({ ok: false, status: 401, statusText: 'Unauthorized', text: () => '{"error":"bad key sk-secret-123456789"}', json: () => ({}) });
  await assert.rejects(
    chatJson({ fetch, baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-secret-123456789', model: 'x', temperature: 0.3, system: 's', user: 'u' }),
    (error) => /密钥无效/.test(error.message) && !error.message.includes('sk-secret-123456789'),
  );
});

test('evaluation set: valid labels, every animated mode covered', async () => {
  const { EVAL_SET } = await import('../src/eval-set.mjs');
  assert.ok(EVAL_SET.length >= 25);
  const covered = new Set();
  for (const item of EVAL_SET) {
    assert.ok(item.accept.length >= 1 && item.accept.length <= 3, item.title);
    for (const mode of item.accept) {
      assert.ok(PROFILES[mode], `${item.title}: unknown mode ${mode}`);
      covered.add(mode);
    }
  }
  const missing = V1_BUILTIN_MODES.filter((mode) => mode !== 'still' && !covered.has(mode));
  assert.deepEqual(missing, []);
});

test('Blind Review Regression Suite: P0-1/P0-2, P1-1..P1-7, P2-1..P2-4 and mod.json metadata', async () => {
  // [Manifest] repository & bugs fields present alongside 7 permissions & secrets
  const manifest = JSON.parse(fs.readFileSync(new URL('../lyric-ai-director-plus/mod.json', import.meta.url), 'utf8'));
  assert.equal(manifest.repository, 'https://github.com/wittyfunn/lyric-ai-director-plus');
  assert.equal(manifest.bugs, 'https://github.com/wittyfunn/lyric-ai-director-plus/issues');
  assert.deepEqual(manifest.secrets, ['apiKey']);

  // [P0-1] chatJson with AbortSignal never leaks AbortSignal into folium.net.fetch init (structuredClone passes)
  const cloneCheckedServer = fakeServer({});
  const sigCtrl = new AbortController();
  const cloneOk = await chatJson({
    fetch: cloneCheckedServer.fetch,
    baseUrl: 'https://api.openai.com/v1',
    apiKey: 'sk-1',
    model: 'm-1',
    temperature: 0.2,
    system: 's',
    user: 'u',
    signal: sigCtrl.signal,
  });
  assert.deepEqual(cloneOk.json, { ok: true });

  // [P0-2] readHostAnalysis without `accents` must NOT treat placeholder all-1 `beats.strengths` as high impact 'd'
  const slow60BpmTimes = Array.from({ length: 30 }, (_, i) => i * 1.0); // 60 BPM ballad, no accents, no drums
  const slowAnalysis = await readHostAnalysis({
    analysis: {
      getBeats: async () => ({
        key: 'slow-1',
        times: slow60BpmTimes,
        strengths: slow60BpmTimes.map(() => 1), // Folium contract: all 1s when accents not measured
        kinds: slow60BpmTimes.map((_, i) => (i % 4 === 0 ? 1 : 0)),
        downbeats: slow60BpmTimes.filter((_, i) => i % 4 === 0),
      }),
      getDrums: async () => null,
    },
  }, { id: 'slow', source: 'netease', title: '慢歌', artist: 'A', ref: 'r' });
  assert.ok(slowAnalysis);
  assert.notEqual(slowAnalysis.ph, 'd', '60 BPM ballad without accents must never be misclassified as dynamic');
  assert.ok(slowAnalysis.e <= 0.5, `expected conservative impact <= 0.5, got ${slowAnalysis.e}`);

  // [P1-4] & [P2-4] Audio probe ignores all-zero dead signal (p < 0.02), enforces >=12s floor on short duration, and fires onCollectingStart once
  let collectingStarts = 0;
  let silentFlushes = 0;
  const silentProbe = createAudioProbe({
    enabled: () => true,
    onCollectingStart: () => { collectingStarts += 1; },
    onFingerprintReady: () => { silentFlushes += 1; },
  });
  const silentSong = { id: 'sil', source: 'netease', title: '静音外部源', artist: 'X' };
  for (let t = 0; t <= 50000; t += 100) {
    silentProbe.onFrame({
      song: silentSong,
      lines: [],
      isPreview: false,
      staticMode: false,
      isPaused: () => false,
      getDuration: () => 4, // short glitchy duration (<12s floor)
      getLineIndex: () => -1,
      audio: { getPower: () => 0, getBands: () => ({ bass: 0, lowMid: 0, mid: 0, vocal: 0, treble: 0 }) },
    }, t);
  }
  assert.equal(silentFlushes, 0, 'all-zero dead signal must never flush ph=s fingerprint');
  assert.equal(collectingStarts, 0, 'dead silent signal must not trigger collecting badge');

  // Feed audible frames on short 16s song: <12s not ready, >=12s ready, onCollectingStart fires exactly once on first audible frame
  const shortSong = { id: 'sh', source: 'netease', title: '短曲', artist: 'Y' };
  for (let t = 0; t < 8000; t += 100) {
    silentProbe.onFrame({
      song: shortSong, lines: [], isPreview: false, staticMode: false, isPaused: () => false,
      getDuration: () => 10, // 50% is 5s, but 12s minimum floor must block flush at 8s!
      getLineIndex: () => -1,
      audio: { getPower: () => 0.4, getBands: () => ({ bass: 0.35, lowMid: 0.3 }) },
    }, t);
  }
  assert.equal(collectingStarts, 1, 'onCollectingStart fires once on first audible frame');
  assert.equal(silentFlushes, 0, '12s floor prevents premature flush at 8s even when duration=10s');
  for (let t = 8000; t <= 12500; t += 100) {
    silentProbe.onFrame({
      song: shortSong, lines: [], isPreview: false, staticMode: false, isPaused: () => false,
      getDuration: () => 10,
      getLineIndex: () => -1,
      audio: { getPower: () => 0.4, getBands: () => ({ bass: 0.35, lowMid: 0.3 }) },
    }, t);
  }
  assert.equal(silentFlushes, 1, 'flushes after reaching 12s floor');

  // [P1-6] Store serializes concurrent putSong calls (no lost fields) and registers every new song:* in index (no orphans)
  const rawMap = new Map();
  const slowStore = createStore({
    get: async (k) => {
      await new Promise((r) => setTimeout(r, 5));
      return rawMap.has(k) ? JSON.parse(rawMap.get(k)) : undefined;
    },
    set: async (k, v) => {
      await new Promise((r) => setTimeout(r, 5));
      rawMap.set(k, JSON.stringify(v));
    },
    delete: async (k) => { rawMap.delete(k); },
  });
  await Promise.all([
    slowStore.saveBrief('netease:race1', { summary: '并发简报', tags: ['流行'], confidence: 0.8 }),
    slowStore.saveDecision('netease:race1', { mode: 'machi', params: {}, reason: '并发决策', confidence: 0.85 }),
    slowStore.saveAudio('netease:race1', { e: 0.5, b: 0.4, d: 0.2, p: 0.7, ph: 'm' }),
    slowStore.setLocked('netease:race1', true),
  ]);
  const raced = await slowStore.getSong('netease:race1');
  assert.ok(raced.b && raced.d && raced.a && raced.locked === true, `concurrent writes lost fields: ${JSON.stringify(raced)}`);
  await slowStore.saveAudio('netease:new-audio-only', { e: 0.6, b: 0.5, d: 0.2, p: 0.8, ph: 'd' });
  assert.ok((await slowStore.keys()).includes('netease:new-audio-only'), 'any created song:* must enter index to avoid permanent orphans');

  // [P2-3] pickAndReadLegacyFile rejects > 10 MB files and non-200 responses
  const hugePick = await pickAndReadLegacyFile({
    ui: { pickFile: async () => ({ url: 'folia-mod://huge.bin', name: 'huge.bin', size: 15 * 1024 * 1024 }) },
  });
  assert.equal(hugePick.ok, false);
  assert.match(hugePick.reason, /10 MB/);
  const origGlobalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 404, text: async () => 'Not Found' });
  try {
    const badHttp = await pickAndReadLegacyFile({
      ui: { pickFile: async () => ({ url: 'folia-mod://missing.json', name: 'missing.json', size: 120 }) },
    });
    assert.equal(badHttp.ok, false);
  } finally {
    globalThis.fetch = origGlobalFetch;
  }

  // [P1-2] Startup `visualizer-unavailable-in-main-context` deferral + toast safety + [P2-1] restore rate-limit retry & 1.1.0 parts compat
  let startupReady = false;
  let rateLimitOnce = true;
  const hostSt = {
    mode: 'still', // make still index 0 to test [P1-3] never picks still!
    intensity: 'normal', // temporary pre-theme default; real user theme is 'chaotic'!
    fx: { 'nebbia.drizzleRide': { id: 'nebbia.drizzleRide', mode: 'nebbia', on: false, strength: 1, parts: { rain: 0.9, bus: 0.7 } } },
  };
  const themeHandlers = [];
  const startupModes = [
    { id: 'still', label: '静止', kind: 'builtin', tuning: {}, beatEffects: [] },
    { id: 'hanabi', label: '花火', kind: 'builtin', tuning: {}, beatEffects: [] },
    { id: 'machi', label: '町景', kind: 'builtin', tuning: {}, beatEffects: [] },
    { id: 'nebbia', label: '雾笺', kind: 'builtin', tuning: {}, beatEffects: [{ id: 'nebbia.drizzleRide', mode: 'nebbia', label: '疏雨轻车', source: 'stems', parts: [{ key: 'rain', label: '雨' }, { key: 'bus', label: '车' }] }] },
    { id: 'miro', label: '米偌', kind: 'builtin', tuning: {}, beatEffects: [] },
  ];
  const lastBeatPatches = [];
  const startupFolium = {
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 1 } },
    log: { info() {}, warn() {}, error() {} },
    events: { on: (type, fn) => { if (type === 'theme.changed') themeHandlers.push(fn); return () => {}; } },
    ui: { toast: () => { throw new Error('ui-not-ready-during-startup'); } },
    playback: {
      getState: () => ({ song: { id: 'boot1', source: 'netease', title: '启动曲', artist: 'S' }, position: 0, duration: 180, state: 'paused' }),
      getLoopMode: () => 'off',
      getQueue: () => ({ items: [], length: 0, currentIndex: -1, kind: 'queue', version: 'v' }),
    },
    lyrics: { getLines: () => [], isPureMusicText: () => false },
    secrets: { get: async () => 'sk-1' },
    net: { fetch: cloneCheckedServer.fetch },
    visualizer: {
      listModes: () => startupModes,
      getMode: () => hostSt.mode,
      setMode: (m) => {
        if (rateLimitOnce && m === 'still') { rateLimitOnce = false; return { ok: false, reason: 'rate-limited' }; }
        hostSt.mode = m;
        return { ok: true, mode: m };
      },
      getTuning: () => ({}),
      setTuning: () => ({ ok: true, tuning: {}, ignored: [] }),
      getBeatEffects: () => ({ smartBeat: 'on', effects: Object.values(hostSt.fx) }),
      setBeatEffects: (patch) => {
        lastBeatPatches.push(patch);
        for (const [id, p] of Object.entries(patch)) {
          if (p.on !== undefined) hostSt.fx[id].on = p.on;
          if (p.parts) hostSt.fx[id].parts = { ...hostSt.fx[id].parts, ...p.parts };
        }
        return { ok: true, state: { smartBeat: 'on', effects: Object.values(hostSt.fx) }, ignored: [] };
      },
      getAnimationIntensity: () => hostSt.intensity,
      setAnimationIntensity: (v) => {
        if (!startupReady) throw new Error('visualizer-unavailable-in-main-context');
        hostSt.intensity = v;
        return { ok: true, intensity: v };
      },
    },
  };
  const bootMap = new Map();
  const bootStore = createStore({
    get: async (k) => (bootMap.has(k) ? JSON.parse(bootMap.get(k)) : undefined),
    set: async (k, v) => { bootMap.set(k, JSON.stringify(v)); },
    delete: async (k) => { bootMap.delete(k); },
  });
  await bootStore.saveDecision('netease:boot1', { mode: 'nebbia', params: {}, intensity: 'calm', reason: '记住的静歌', confidence: 0.9 });
  const bootHost = createHostAdapter(startupFolium);
  const bootDir = createDirector({
    folium: startupFolium,
    host: bootHost,
    store: bootStore,
    settings: () => ({
      provider: 'openai', baseUrl: '', model: 'm-1', thinking: 'none', temperature: 0.2,
      autoDecide: true, applyParams: true, beatFx: true, adjustIntensity: true,
      audioProbe: true, describeMods: false, learnTaste: true, remember: true, prefetch: false, economy: false,
      userHint: '', currency: '¥', priceIn: 0, priceOut: 0,
    }),
  });
  await bootDir.confirmLegacyKeyForCurrentEndpoint();
  await bootDir.start();
  assert.equal(hostSt.mode, 'nebbia');
  assert.equal((await bootStore.getSnapshot())?.intensity, undefined, 'must not snapshot fake pre-theme intensity during cold start');

  // Now real theme arrives with user's true original intensity 'chaotic'!
  startupReady = true;
  hostSt.intensity = 'chaotic';
  bootDir.onThemeChanged({ name: '真实主题', animationIntensity: 'chaotic' });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal((await bootStore.getSnapshot())?.intensity, 'chaotic', 'true user theme intensity captured before applying deferred intensity');
  assert.equal(hostSt.intensity, 'calm', 'deferred animationIntensity applied on first theme.changed');

  // [P1-5] Same-song decideNow() must NOT self-collide with its own mode!
  await bootDir.decideNow();
  assert.equal(hostSt.mode, 'nebbia', 'decideNow() on current song must not self-collide against itself');

  // [P1-5] Multiple swaps within one song occupy ONLY 1 slot at recentModes[0], preserving prior songs' slots!
  await bootStore.setRecentModes(['miro', 'hanabi']);
  startupFolium.playback.getState = () => ({ song: { id: 'slot1', source: 'netease', title: '单槽测试', artist: 'S' }, position: 0, duration: 180, state: 'paused' });
  await bootStore.saveDecision('netease:slot1', { mode: 'nebbia', params: {}, reason: 'ok', confidence: 0.8 });
  await bootDir.onSongChanged({ id: 'slot1', source: 'netease', title: '单槽测试', artist: 'S' });
  await bootDir.chooseMode('machi');
  await bootDir.chooseMode('still');
  await bootDir.chooseMode('nebbia');
  assert.deepEqual(await bootStore.getRecentModes(), ['nebbia', 'miro', 'hanabi'], 'multiple swaps in 1 song must not evict prior songs from recentModes');

  // [P1-6] Instrumental song playing >45s must NOT leave an orphan song:* key in storage
  startupFolium.playback.getState = () => ({ song: { id: 'inst99', source: 'netease', title: '纯音乐无词', artist: 'S' }, position: 0, duration: 100, state: 'playing' });
  await bootDir.onSongChanged({ id: 'inst99', source: 'netease', title: '纯音乐无词', artist: 'S' });
  for (let t = 0; t <= 46000; t += 100) {
    bootDir.audioProbe.onFrame({
      song: { id: 'inst99', source: 'netease', title: '纯音乐无词', artist: 'S' },
      lines: [], isPreview: false, staticMode: false, isPaused: () => false, getDuration: () => 100, getLineIndex: () => -1,
      audio: { getPower: () => 0.5, getBands: () => ({ bass: 0.4, lowMid: 0.4 }) },
    }, t);
  }
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(await bootStore.getSong('netease:inst99'), null, 'instrumental song must not create orphan audio-only song:* record');

  // [P1-3] Brief-less song colliding with recent mode must skip 'still' (liveModes[0]) and pick medium/neutral 'machi' (not dynamic/upbeat 'hanabi')!
  await bootStore.setRecentModes(['nebbia']);
  await bootStore.saveDecision('netease:nobrief', { mode: 'nebbia', params: {}, reason: '初代无简报导入', confidence: 0.8 });
  startupFolium.playback.getState = () => ({ song: { id: 'nobrief', source: 'netease', title: '无简报老歌', artist: 'S' }, position: 0, duration: 180, state: 'paused' });
  await bootDir.onSongChanged({ id: 'nobrief', source: 'netease', title: '无简报老歌', artist: 'S' });
  assert.equal(hostSt.mode, 'machi', `brief-less fallback must skip still & upbeat hanabi and pick medium/neutral machi, got ${hostSt.mode}`);

  // [P1-3] Song WITH dynamic brief whose legacy altMode is static 'miro' must reject 'miro' via hard guardrail!
  await bootStore.saveBrief('netease:dynlegacy', { summary: '高能摇滚', pace: 'dynamic', valence: 'neutral', tags: ['摇滚', '激昂'], energy: { overall: 0.9 }, visual: { motion: 0.9 } });
  await bootStore.saveDecision('netease:dynlegacy', { mode: 'machi', altMode: 'miro', params: {}, reason: '旧记忆', confidence: 0.8 });
  startupFolium.playback.getState = () => ({ song: { id: 'dynlegacy', source: 'netease', title: '高能旧备选', artist: 'S' }, position: 0, duration: 180, state: 'paused' });
  await bootDir.onSongChanged({ id: 'dynlegacy', source: 'netease', title: '高能旧备选', artist: 'S' });
  assert.notEqual(hostSt.mode, 'miro', 'static altMode must be blocked by dynamic song hard guardrail');
  assert.notEqual(hostSt.mode, 'still');

  // [P1-4] Medium brief that picked static mode 'nebbia' + calm intensity, followed by 'd' audio -> MUST flag recal=1!
  await bootStore.saveBrief('netease:medtrap', { summary: '看似中速流行', pace: 'medium', valence: 'melancholic', tags: ['流行', '伤感'], energy: { overall: 0.45 } });
  await bootStore.saveDecision('netease:medtrap', { mode: 'nebbia', intensity: 'calm', params: {}, reason: '误选静态', confidence: 0.75 });
  startupFolium.playback.getState = () => ({ song: { id: 'medtrap', source: 'netease', title: '中速丧词炸曲', artist: 'S' }, position: 0, duration: 100, state: 'playing' });
  await bootDir.onSongChanged({ id: 'medtrap', source: 'netease', title: '中速丧词炸曲', artist: 'S' });
  for (let t = 0; t <= 46000; t += 100) {
    bootDir.audioProbe.onFrame({
      song: { id: 'medtrap', source: 'netease', title: '中速丧词炸曲', artist: 'S' },
      lines: [], isPreview: false, staticMode: false, isPaused: () => false, getDuration: () => 100, getLineIndex: () => -1,
      audio: { getPower: () => 0.82, getBands: () => ({ bass: 0.78, lowMid: 0.7 }) },
    }, t);
  }
  await new Promise((r) => setTimeout(r, 40));
  assert.equal((await bootStore.getSong('netease:medtrap'))?.recal, 1, 'medium brief with static mode + dynamic audio must flag recal=1');

  // [P2-1] Restore retries on rate-limited and handles 1.1.0 { on, strength } snapshot on parts effect by restoring `on` only
  const snapBeforeRestore = await bootStore.getSnapshot();
  await bootStore.saveSnapshot({
    ...snapBeforeRestore,
    mode: 'still',
    effects: { 'nebbia.drizzleRide': { on: true, strength: 1.5 } }, // 1.1.0 legacy shape without parts
  });
  lastBeatPatches.length = 0;
  await bootDir.restoreSnapshot();
  assert.equal(hostSt.mode, 'still', 'restore retried after rate-limited refusal and succeeded');
  assert.equal(hostSt.fx['nebbia.drizzleRide'].on, true);
  assert.equal('strength' in (lastBeatPatches[0]?.['nebbia.drizzleRide'] ?? {}), false, '1.1.0 legacy fx restore on parts effect must omit strength');
  assert.equal(await bootStore.getSnapshot(), null, 'snapshot cleared after successful restore');
  bootDir.stop();

  // [P1-7] ShadowRoot activeElement protection & deferred casting room refresh on focusout
  const { doc: sDoc, root: shadowContainer } = createMiniDom();
  const shadowRoot = { activeElement: null };
  shadowContainer.getRootNode = () => shadowRoot;
  sDoc.activeElement = { tagName: 'FOLIUM-PANEL-HOST' }; // outer document points to shadow host, NOT inner input!

  let pState = {
    current: null, next: null, totals: { calls: 0, input: 0, output: 0, cached: 0, cost: 0 },
    describingMods: false, beat: 'off', intensity: 'normal', intensitySupported: true,
    casting: { strategy: 'balanced', prefs: {} },
    modes: [{ id: 'mod:x:1', label: '模组X', kind: 'mod', source: 'unknown', baseSource: 'unknown', status: 'normal', note: '' }],
  };
  const pSubs = new Set();
  const pDir = {
    getState: () => pState,
    onRender: (fn) => { pSubs.add(fn); return () => pSubs.delete(fn); },
    getTaste: () => ({ items: [], summary: '' }),
    decideNow: async () => 'ok', restoreSnapshot: async () => 'ok', testConnection: async () => ({}),
    toggleLockCurrent: async () => 'ok', feedback: async () => 'ok', chooseMode: async () => 'ok',
    setCastingStrategy: async () => 'ok', setCastingPref: async () => 'ok', redescribeMods: async () => 'ok',
    importLegacyData: async () => 'ok', clearTaste: async () => 'ok',
  };
  const disposeShadowPanel = mountPanel(shadowContainer, { locale: 'zh-CN', onDispose: () => {} }, pDir);
  // Click '备注' button to open note input inside ShadowRoot
  const findNodes = (node, pred, acc = []) => {
    if (pred(node)) acc.push(node);
    for (const c of node.children ?? []) findNodes(c, pred, acc);
    return acc;
  };
  const noteBtn = findNodes(shadowContainer, (n) => n.tagName === 'BUTTON' && n.textContent === '备注')[0];
  noteBtn.dispatchEvent({ type: 'click' });
  const noteInput = findNodes(shadowContainer, (n) => n.tagName === 'INPUT')[0];
  assert.ok(noteInput, 'note input opened');
  noteInput.value = '正在输入的一半备注';
  shadowRoot.activeElement = noteInput; // focus is inside ShadowRoot!

  // Background describeMods finishes and updates mode source to 'ai'
  pState = structuredClone(pState);
  pState.modes[0].source = 'ai';
  pState.modes[0].baseSource = 'ai';
  pSubs.forEach((fn) => fn());

  const currentInputAfterBg = findNodes(shadowContainer, (n) => n.tagName === 'INPUT')[0];
  assert.equal(currentInputAfterBg, noteInput, 'ShadowRoot focused input must NOT be destroyed during background update');
  assert.equal(currentInputAfterBg.value, '正在输入的一半备注');
  assert.match(shadowContainer.textContent, /待认识/, 'casting list deferred while focused');

  // Now user blurs input -> focusout triggers deferred casting room refresh to 'AI认识'!
  shadowRoot.activeElement = null;
  const castingDetailsNode = findNodes(shadowContainer, (n) => n.tagName === 'DETAILS' && n.className === 'casting')[0];
  const castingBodyNode = castingDetailsNode.children[1];
  castingBodyNode.dispatchEvent({ type: 'focusout' });
  await new Promise((r) => setTimeout(r, 20));
  assert.match(shadowContainer.textContent, /AI认识/, 'casting list refreshes on focusout without locking stale signature');
  disposeShadowPanel();
});

test('Round-2 Blind Review Regressions: button focus inside casting room & pointerup->click non-swallowing', async () => {
  const { doc: sDoc, root: shadowContainer } = createMiniDom();
  const shadowRoot = { activeElement: null };
  shadowContainer.getRootNode = () => shadowRoot;
  sDoc.activeElement = { tagName: 'FOLIUM-PANEL-HOST' };

  let lockClicks = 0;
  const savedPrefs = [];
  let pState = {
    current: {
      key: 'netease:r2',
      song: { title: '测试曲', artist: '歌手' },
      phase: 'applied',
      message: '',
      locked: false,
      audioBadge: 'lyrics-only',
      decision: { mode: 'machi', intensity: 'normal', reason: '合适', confidence: 0.9 },
      brief: null,
      ranked: [],
      usage: { calls: 0, input: 0, output: 0, cached: 0, cost: 0 },
    },
    next: null,
    totals: { calls: 0, input: 0, output: 0, cached: 0, cost: 0 },
    describingMods: false,
    beat: 'off',
    intensity: 'normal',
    intensitySupported: true,
    casting: { strategy: 'balanced', prefs: {} },
    modes: [{ id: 'mod:x:1', label: '模组X', kind: 'mod', source: 'unknown', baseSource: 'unknown', status: 'normal', note: '' }],
  };
  const pSubs = new Set();
  const notify = () => pSubs.forEach((fn) => fn());
  const pDir = {
    getState: () => pState,
    onRender: (fn) => { pSubs.add(fn); return () => pSubs.delete(fn); },
    getTaste: () => ({ items: [], summary: '' }),
    decideNow: async () => 'ok',
    restoreSnapshot: async () => 'ok',
    testConnection: async () => ({}),
    toggleLockCurrent: async () => {
      lockClicks += 1;
      pState = structuredClone(pState);
      pState.current.locked = !pState.current.locked;
      notify();
      return 'ok';
    },
    feedback: async () => 'ok',
    chooseMode: async () => 'ok',
    setCastingStrategy: async () => 'ok',
    setCastingPref: async (id, patch) => {
      savedPrefs.push({ id, patch });
      pState = structuredClone(pState);
      const m = pState.modes.find((item) => item.id === id);
      if (m) {
        if (patch.status !== undefined) m.status = patch.status;
        if (patch.note !== undefined) m.note = patch.note;
      }
      pState.casting.prefs[id] = { ...(pState.casting.prefs[id] ?? {}), ...patch };
      notify();
      return '已保存';
    },
    redescribeMods: async () => 'ok',
    importLegacyData: async () => 'ok',
    clearTaste: async () => 'ok',
  };

  const findNodes = (node, pred, acc = []) => {
    if (pred(node)) acc.push(node);
    for (const c of node.children ?? []) findNodes(c, pred, acc);
    return acc;
  };

  const dispose = mountPanel(shadowContainer, { locale: 'zh-CN', onDispose: () => {} }, pDir);
  const panelNode = shadowContainer.children.find((c) => c.className === 'ad') ?? shadowContainer;
  const castingDetailsNode = findNodes(shadowContainer, (n) => n.tagName === 'DETAILS' && n.className === 'casting')[0];
  const castingBodyNode = castingDetailsNode.children[1];

  // 1) Clicking 3-state button ('⭐ 常用') focuses that BUTTON in Chromium before click fires -> must still re-render highlight
  const favBtn = findNodes(castingBodyNode, (n) => n.tagName === 'BUTTON' && n.textContent === '⭐ 常用')[0];
  shadowRoot.activeElement = favBtn;
  favBtn.dispatchEvent({ type: 'click' });
  await new Promise((r) => setTimeout(r, 10));
  const favBtnAfter = findNodes(castingBodyNode, (n) => n.tagName === 'BUTTON' && n.textContent === '⭐ 常用')[0];
  assert.match(favBtnAfter.className, /\bactive\b/, '3-state button must refresh active highlight even when button is activeElement');

  // 2) Clicking '备注' button focuses noteBtn -> must still re-render castingBody and expand note <input>
  const noteBtn = findNodes(castingBodyNode, (n) => n.tagName === 'BUTTON' && n.textContent === '备注')[0];
  shadowRoot.activeElement = noteBtn;
  noteBtn.dispatchEvent({ type: 'click' });
  const noteInput = findNodes(castingBodyNode, (n) => n.tagName === 'INPUT')[0];
  assert.ok(noteInput, 'clicking 备注 with activeElement=noteBtn must expand note input');

  // 3) User types in noteInput while background describeMods updates state -> input stays intact;
  //    then user clicks '保存备注' via real pointerdown -> focusout -> pointerup -> click chain -> click must NOT be swallowed!
  shadowRoot.activeElement = noteInput;
  noteInput.value = '古风慢歌专属';
  pState = structuredClone(pState);
  pState.modes[0].source = 'ai';
  pState.modes[0].baseSource = 'ai';
  notify();
  assert.equal(findNodes(castingBodyNode, (n) => n.tagName === 'INPUT')[0], noteInput, 'focused INPUT remains protected');

  const saveBtn = findNodes(castingBodyNode, (n) => n.tagName === 'BUTTON' && n.textContent === '保存备注')[0];
  panelNode.dispatchEvent({ type: 'pointerdown' });
  shadowRoot.activeElement = saveBtn; // mousedown shifts focus from input to saveBtn
  castingBodyNode.dispatchEvent({ type: 'focusout' });
  await new Promise((r) => setTimeout(r, 10)); // focusout timer runs during pointer hold -> sets deferredRender = true

  panelNode.dispatchEvent({ type: 'pointerup' });
  assert.equal(shadowContainer.contains(saveBtn), true, 'saveBtn must remain connected synchronously after pointerup so click fires');
  if (shadowContainer.contains(saveBtn)) {
    saveBtn.dispatchEvent({ type: 'click' });
  }
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(savedPrefs.some((c) => c.id === 'mod:x:1' && c.patch.note === '古风慢歌专属'), true, 'saveBtn click must not be swallowed');
  assert.equal(findNodes(castingBodyNode, (n) => n.tagName === 'INPUT').length, 0, 'note input collapses after saving');
  assert.match(castingBodyNode.textContent, /古风慢歌专属/, 'saved note is rendered');
  assert.match(castingBodyNode.textContent, /AI认识/, 'deferred background update is also flushed');

  // 4) Main panel button: pointerdown -> background state mutation -> pointerup -> click chain must NOT swallow click
  const lockBtn = findNodes(shadowContainer, (n) => n.tagName === 'BUTTON' && n.textContent.includes('锁定这首歌'))[0];
  assert.ok(lockBtn, 'lock button present');
  panelNode.dispatchEvent({ type: 'pointerdown' });
  pState = structuredClone(pState);
  pState.current.message = '按住鼠标期间到的后台状态';
  notify();
  panelNode.dispatchEvent({ type: 'pointerup' });
  assert.equal(shadowContainer.contains(lockBtn), true, 'main view button must stay mounted across pointerup until click completes');
  if (shadowContainer.contains(lockBtn)) {
    lockBtn.dispatchEvent({ type: 'click' });
  }
  assert.equal(lockClicks, 1, 'lock button click handler executed without being swallowed');
  await new Promise((r) => setTimeout(r, 20));
  assert.match(shadowContainer.textContent, /按住鼠标期间到的后台状态/, 'deferred state update flushed after click macrotask');
  assert.match(shadowContainer.textContent, /🔓 取消锁定/, 'click mutation also rendered');

  dispose();
});

test('Panel 2.0 Aesthetic Polish: backup stage hint, collapsed readable params (no raw JSON), compact rank list & dual-row casting', async () => {
  const { root } = createMiniDom();
  const stateA = {
    current: {
      key: 'netease:aes1',
      song: { title: '夜航星', artist: '不才' },
      phase: 'applied',
      message: '',
      locked: false,
      audioBadge: 'calibrated',
      decision: {
        mode: 'nebbia',
        altMode: 'mod:huajian:stage',
        intensity: 'calm',
        params: { showGuideLines: true, fogDensity: 0.72, cameraIntensity: 1.15 },
        fx: { 'nebbia.drizzleRide': { on: true, strength: 1, parts: { rain: 1.2 } } },
        reason: '雾气留白贴合星空独白',
        confidence: 0.91,
      },
      applied: {
        mode: 'nebbia',
        written: { showGuideLines: true, fogDensity: 0.72, cameraIntensity: 1.15 },
        fx: { 'nebbia.drizzleRide': { on: true, strength: 1, parts: { rain: 1.2 } } },
        notes: [],
      },
      brief: {
        summary: '静谧辽阔的宇宙抒情歌',
        mood: ['宁静', '辽阔'],
        tags: ['古风', '抒情'],
        visual: { motion: 0.3, density: 0.35, warmth: 0.45, space: 0.9, story: 0.8 },
        known: true,
        confidence: 0.9,
      },
      ranked: [
        { id: 'nebbia', score: 1.12, why: { fit: ['抒情'], avoid: [] } },
        { id: 'mod:huajian:stage', score: 1.06, why: { fit: ['古风', '叙事'], avoid: ['说唱'] } },
      ],
      usage: { calls: 2, input: 820, output: 95, cached: 300, cost: 0 },
    },
    next: null,
    totals: { calls: 2, input: 820, output: 95, cached: 300, cost: 0 },
    describingMods: false,
    beat: 'on',
    intensity: 'calm',
    intensitySupported: true,
    casting: { strategy: 'balanced', prefs: { 'mod:noisy:stage': { status: 'ban', note: '太吵不用' } } },
    modes: [
      { id: 'nebbia', label: '雾笺', kind: 'builtin', source: 'builtin', baseSource: 'builtin', status: 'normal', note: '' },
      { id: 'mod:huajian:stage', label: '花笺', kind: 'mod', source: 'curated', baseSource: 'curated', status: 'fav', note: '古风首选' },
      { id: 'mod:noisy:stage', label: '霓虹爆闪', kind: 'mod', source: 'ai', baseSource: 'ai', status: 'ban', note: '太吵不用' },
    ],
  };

  // Signature must react to altMode changes
  const stateB = structuredClone(stateA);
  stateB.current.decision.altMode = 'miro';
  assert.notEqual(computeRenderSignature(stateA), computeRenderSignature(stateB), 'computeRenderSignature must track decision.altMode');

  const findNodes = (node, pred, acc = []) => {
    if (pred(node)) acc.push(node);
    for (const c of node.children ?? []) findNodes(c, pred, acc);
    return acc;
  };
  const visibleTextOutsideFold = (node) => {
    if (!node) return '';
    if (node.tagName === 'DETAILS' && !node.open) {
      const sum = (node.children ?? []).find((c) => c.tagName === 'SUMMARY');
      return sum ? sum.textContent : '';
    }
    if (!node.children || node.children.length === 0) return node.textContent ?? '';
    return (node._text ?? '') + node.children.map(visibleTextOutsideFold).join('');
  };

  const dispose = mountPanel(root, { locale: 'zh-CN', onDispose: () => {} }, {
    getState: () => stateA,
    onRender: () => () => {},
    getTaste: () => ({ items: [], summary: '' }),
    decideNow: async () => 'ok',
    restoreSnapshot: async () => 'ok',
    testConnection: async () => ({}),
    toggleLockCurrent: async () => 'ok',
    feedback: async () => 'ok',
    chooseMode: async () => 'ok',
    setCastingStrategy: async () => 'ok',
    setCastingPref: async () => 'ok',
    redescribeMods: async () => 'ok',
    importLegacyData: async () => 'ok',
    clearTaste: async () => 'ok',
  });

  // 1) Main stage renders "防撞备选" in plain language and never exposes raw JSON in visible main view (or anywhere in DOM)
  const visibleMainText = visibleTextOutsideFold(root);
  assert.match(visibleMainText, /防撞备选：花笺（mod:huajian:stage）（撞车时自动换用）/, 'main stage shows plain-language backup stage hint');
  assert.doesNotMatch(root.textContent, /\{"/, 'panel must never dump raw JSON.stringify object strings');
  assert.doesNotMatch(visibleMainText, /showGuideLines|fogDensity/, 'parameter details must be tucked inside collapsed detail-fold out of main view');

  // 2) Parameter & beat-effect details live inside a default-collapsed <details class="detail-fold"> as readable key: value
  const detailFold = findNodes(root, (n) => n.tagName === 'DETAILS' && n.className.includes('detail-fold'))[0];
  assert.ok(detailFold, 'detail-fold <details> exists');
  assert.equal(Boolean(detailFold.open), false, 'detail-fold is collapsed by default');
  assert.match(detailFold.textContent, /showGuideLines: true · fogDensity: 0\.72 · cameraIntensity: 1\.15/, 'readable key-value param formatting');

  // 3) Compact Top-5 rank list uses friendly short names with full ID in title tooltip, and elastic percentage bar tracks
  const rankItems = findNodes(root, (n) => n.className.split(/\s+/).includes('rank-item'));
  assert.equal(rankItems.length, 2, 'renders compact rank-item rows instead of squeezed 4-col table');
  const secondRankName = findNodes(rankItems[1], (n) => n.className.split(/\s+/).includes('rank-name'))[0];
  assert.equal(secondRankName?.textContent, '花笺', 'rank list displays concise friendly label');
  assert.match(String(secondRankName?.title ?? ''), /mod:huajian:stage/, 'tooltip preserves full modeId');
  const barTracks = findNodes(root, (n) => n.className.split(/\s+/).includes('bar-track'));
  assert.equal(barTracks.length, 5, 'five visual axes use elastic .bar-track');
  assert.equal(barTracks[0]?.children?.[0]?.style?.width, '30%', 'bar fill uses percentage width');

  // 4) Casting room dual-layer structure & banned strikethrough class
  const bannedName = findNodes(root, (n) => n.className.includes('cast-name') && n.className.includes('is-ban'))[0];
  assert.equal(bannedName?.textContent, '霓虹爆闪', 'banned mode title gets is-ban strikethrough class');
  const notePreviews = findNodes(root, (n) => n.className.includes('cast-note-preview'));
  assert.equal(notePreviews.length, 2, 'non-empty notes render on dedicated second line');

  dispose();
});

test('Live Folia 0.8.4 Regressions: duplicate songChanged self-collision, restart same-song immunity, freshly-prepared applied phase & stageLayers id:null key preservation', async () => {
  const rawStorage = new Map();
  const storageObj = {
    get: async (k) => (rawStorage.has(k) ? structuredClone(rawStorage.get(k)) : undefined),
    set: async (k, v) => { rawStorage.set(k, structuredClone(v)); },
    delete: async (k) => { rawStorage.delete(k); },
  };

  const sampleLines = [
    { startTime: 2, endTime: 5, fullText: '天津老巷腊八醋素饺子', isChorus: false },
    { startTime: 6, endTime: 10, fullText: '小王攥着车票离开故乡', isChorus: true },
  ];
  const songPrev = { id: '1423299026', source: 'netease', title: 'CHO-DARI- COVER', artist: '久遠千歳 / 23.exe', ref: 'r_prev' };
  const songNext = { id: '2061718708', source: 'netease', title: '津味儿素', artist: '黑麦(BlackMic)', ref: 'r_next' };

  let curPlaying = songPrev;
  let curMode = 'classic';
  let curIntensity = 'normal';
  const tunings = {
    classic: {},
    tempera: { cameraIntensity: 1 },
    pendolo: { tickSnappiness: 1 },
    sonnet: { cameraIntensity: 1 },
    machi: { motionSpeed: 1 },
  };

  const makeMockFolium = () => ({
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 4 } },
    log: { info() {}, warn() {}, error() {} },
    ui: { toast() {}, openPlayerPanel() {} },
    visualizer: {
      listModes: () => [
        { id: 'classic', label: '流光', kind: 'builtin', tuning: {}, beatEffects: [] },
        { id: 'tempera', label: '蛋彩', kind: 'builtin', tuning: { cameraIntensity: { type: 'number', min: 0.5, max: 2 } }, beatEffects: [] },
        { id: 'pendolo', label: '摆锤', kind: 'builtin', tuning: { tickSnappiness: { type: 'number', min: 0.5, max: 2 } }, beatEffects: [] },
        { id: 'sonnet', label: '商籁', kind: 'builtin', tuning: { cameraIntensity: { type: 'number', min: 0.5, max: 2 } }, beatEffects: [] },
        { id: 'machi', label: '町景', kind: 'builtin', tuning: { motionSpeed: { type: 'number', min: 0.5, max: 2 } }, beatEffects: [] },
      ],
      getMode: () => curMode,
      setMode: (m) => { curMode = m; return { ok: true, mode: m }; },
      getTuning: (m) => ({ ...(tunings[m] ?? {}) }),
      setTuning: (m, p) => { tunings[m] = { ...(tunings[m] ?? {}), ...p }; return { ok: true, tuning: tunings[m], ignored: [] }; },
      getBeatEffects: () => ({ smartBeat: 'off', effects: [] }),
      setBeatEffects: () => ({ ok: true, state: { smartBeat: 'off', effects: [] }, ignored: [] }),
      getAnimationIntensity: () => curIntensity,
      setAnimationIntensity: (v) => { curIntensity = v; return { ok: true, intensity: v }; },
    },
    events: { on: () => () => {} },
    playback: {
      getState: () => ({ song: curPlaying, position: 0, duration: 180, state: 'playing' }),
      getLoopMode: () => 'off',
      getQueue: ({ offset = 0 } = {}) => {
        const items = [{ index: 0, song: songPrev }, { index: 1, song: songNext }];
        const curIdx = curPlaying?.id === songPrev.id ? 0 : 1;
        return { kind: 'queue', version: 'v1', length: 2, currentIndex: curIdx, items: items.filter((it) => it.index >= offset) };
      },
    },
    omni: {
      getLyrics: async () => ({ isPureMusic: false, lines: sampleLines }),
    },
    lyrics: { getLines: () => sampleLines, isPureMusicText: () => false },
    storage: storageObj,
    secrets: { get: async () => 'sk-live', subscribe: () => () => {} },
    net: {
      fetch: async (_url, init) => {
        const body = JSON.parse(init.body);
        const sys = body.messages[0].content;
        const usr = body.messages[1].content;
        let reply;
        if (sys.includes('你是音乐分析师')) {
          reply = {
            summary: '天津老巷怀旧叙事',
            pace: 'medium',
            valence: 'melancholic',
            mood: ['怀旧'],
            tags: ['说唱', '叙事'],
            energy: { overall: 0.45 },
            visual: { motion: 0.45, density: 0.5, warmth: 0.5, space: 0.5, story: 0.85 },
            known: false,
            confidence: 0.82,
          };
        } else if (usr.includes('CHO-DARI- COVER')) {
          reply = { mode: 'machi', altMode: 'classic', animationIntensity: 'normal', params: {}, beatEffects: {}, reason: '前曲选町景', confidence: 0.86 };
        } else {
          reply = { mode: 'pendolo', altMode: 'sonnet', animationIntensity: 'calm', params: { tickSnappiness: 1.2 }, beatEffects: {}, reason: '钟表摆锤贴合老巷叙事', confidence: 0.84 };
        }
        const payload = { choices: [{ message: { content: JSON.stringify(reply) } }], usage: { prompt_tokens: 50, completion_tokens: 20 } };
        return {
          ok: true,
          status: 200,
          json: () => payload,
          text: () => JSON.stringify(payload),
        };
      },
    },
  });

  const folium1 = makeMockFolium();
  const store1 = createStore(storageObj);
  const host1 = createHostAdapter(folium1);
  const settingsFn = () => ({
    provider: 'openai', baseUrl: '', model: 'gpt-4o-mini', thinking: 'none', temperature: 0.2,
    autoDecide: true, applyParams: true, beatFx: false, adjustIntensity: true,
    audioProbe: true, describeMods: false, learnTaste: false, remember: true,
    prefetch: true, economy: false, userHint: '', currency: '¥', priceIn: 0, priceOut: 0,
  });
  const dir1 = createDirector({ folium: folium1, host: host1, store: store1, settings: settingsFn, userChangeGraceMs: 20, maxSafeWaitMs: 60 });
  await dir1.confirmLegacyKeyForCurrentEndpoint();
  await dir1.start();

  // Wait until songPrev ('machi') is applied AND prepare() finishes prefetching songNext ('pendolo', alt 'sonnet')
  for (let i = 0; i < 60; i += 1) {
    if (curMode === 'machi' && dir1.getState().next?.phase === 'ready') break;
    await new Promise((r) => setTimeout(r, 40));
  }
  assert.equal(curMode, 'machi', 'previous song applied machi');
  assert.equal(dir1.getState().next?.phase, 'ready', 'songNext was prefetched while songPrev played');
  assert.equal(dir1.getState().next?.decision?.mode, 'pendolo', 'prefetched primary mode for songNext is pendolo');

  // ③ Switch to freshly-prepared songNext (#1 playback.songChanged): must apply 'pendolo' with phase === 'applied' (NOT 'remembered')!
  curPlaying = songNext;
  await dir1.onSongChanged(songNext);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(curMode, 'pendolo', '1st songChanged applies primary mode pendolo');
  assert.equal(dir1.getState().current?.phase, 'applied', 'freshly-prepared unheard song must show phase="applied", not "remembered"');
  assert.equal(dir1.getState().current?.prepared, true, 'current.prepared flag remains true');

  // ① 50ms later, Folia 0.8.4 emits a 2nd playback.songChanged for the SAME song (with enriched coverUrl/album):
  //    MUST NOT self-collide into altMode 'sonnet', and recentModes MUST occupy only 1 slot for songNext!
  const enrichedSameSong = { ...songNext, album: '津门旧事', coverUrl: 'https://example.com/cover.jpg' };
  curPlaying = enrichedSameSong;
  await dir1.onSongChanged(enrichedSameSong);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(curMode, 'pendolo', '2nd playback.songChanged for same song MUST NOT self-collide into altMode sonnet');
  assert.notEqual(dir1.getState().current?.phase, 'anti-repeat', 'must never enter anti-repeat against itself');
  assert.deepEqual(await store1.getRecentModes(), ['pendolo', 'machi'], 'each song occupies strictly 1 slot in recentModes');

  // ④ stageLayers passes ctx.song with `{ id: null, title, artist }`:
  //    audio fingerprint & recalibration MUST land on `song:netease:2061718708`, with ZERO `song:t:*` orphan keys!
  let frameHandler = null;
  const stageCtxIdNull = {
    song: { id: null, title: '津味儿素', artist: '黑麦(BlackMic)', album: '津门旧事' },
    lines: sampleLines,
    isPreview: false,
    staticMode: false,
    isPaused: () => false,
    getDuration: () => 40, // short duration -> ready threshold = max(12, 20) = 20s
    getLineIndex: () => 0,
    audio: { getPower: () => 0.78, getBands: () => ({ bass: 0.76, lowMid: 0.7 }) },
    onFrame: (cb) => { frameHandler = cb; return () => {}; },
  };
  const unmountStage = dir1.audioProbe.mount({ style: {} }, stageCtxIdNull);
  for (let ts = 0; ts <= 21000; ts += 100) frameHandler(ts);
  await new Promise((r) => setTimeout(r, 40));
  unmountStage();

  const orphanKeys = [...rawStorage.keys()].filter((k) => k.startsWith('song:t:'));
  assert.deepEqual(orphanKeys, [], 'stageLayers ctx.song with id:null must NEVER create song:t:* orphan keys');
  const mainEntry = await store1.getSong('netease:2061718708');
  assert.equal(mainEntry?.a?.ph, 'd', 'measured audio fingerprint lands directly on primary song:netease:2061718708 record');
  assert.equal(mainEntry?.recal, 1, 'contradiction with calm/medium decision flags recal=1 on primary record');

  // Clear recal so we can directly test ② restart/reload remembered routing immunity on the exact same song!
  await store1.setRecalibrate('netease:2061718708', false);
  dir1.stop();

  // ② Simulate Folia restart / mod hot-reload while `netease:2061718708` is STILL the active song and `recentModes[0] === 'pendolo'`:
  //    New director instance must recognize `lastRecentSong` owns `recentModes[0]` and NEVER self-collide!
  const folium2 = makeMockFolium();
  const store2 = createStore(storageObj);
  const host2 = createHostAdapter(folium2);
  const dir2 = createDirector({ folium: folium2, host: host2, store: store2, settings: settingsFn, userChangeGraceMs: 20, maxSafeWaitMs: 60 });
  await dir2.start();
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(curMode, 'pendolo', 'restarting/reloading on the same song must NOT self-collide into altMode sonnet');
  assert.equal(dir2.getState().current?.phase, 'remembered', 'replaying an already-persisted song shows phase="remembered"');
  assert.deepEqual(await store2.getRecentModes(), ['pendolo', 'machi'], 'prior recent history preserved across reload');
  dir2.stop();
});

test('v2.0.1 Security Review (#495): strict HTTPS/loopback URL whitelist, per-endpoint key binding, keyless local safety & legacy key migration pause', async () => {
  // 0) Deterministic endpoint normalization & strict protocol/loopback whitelist
  assert.equal(typeof normalizeServiceEndpoint, 'function', 'normalizeServiceEndpoint must be exported');
  const eqPreset = normalizeServiceEndpoint(PROVIDERS.openai.url);
  const eqManual = normalizeServiceEndpoint('HTTPS://API.OPENAI.COM:443/v1/chat/completions/');
  assert.equal(eqPreset.ok && eqManual.ok, true);
  assert.equal(eqPreset.endpointKey, 'https://api.openai.com/v1');
  assert.equal(eqManual.endpointKey, eqPreset.endpointKey, 'preset and equivalent custom URL normalize to identical binding key');

  const diffPathA = normalizeServiceEndpoint('https://gw.example.com/team-a/v1?api-version=2#frag');
  const diffPathB = normalizeServiceEndpoint('https://gw.example.com/team-b/v1');
  assert.equal(diffPathA.endpointKey, 'https://gw.example.com/team-a/v1', 'query and hash stripped from binding key');
  assert.notEqual(diffPathA.endpointKey, diffPathB.endpointKey, 'different base paths on same origin produce distinct binding keys');

  for (const okLocal of ['http://127.0.0.1:11434/v1', 'http://localhost:1234/v1', 'http://[::1]:11434/v1', 'http://LOCALHOST:80/v1/']) {
    const res = normalizeServiceEndpoint(okLocal);
    assert.equal(res.ok && res.isLoopback, true, `loopback HTTP must be allowed: ${okLocal}`);
  }

  const badUrls = [
    'http://api.example.com/v1',
    'http://192.168.1.2:8080/v1',
    'http://10.0.0.8:11434/v1',
    'http://172.16.0.2:8000/v1',
    'http://0.0.0.0:11434/v1',
    'http://[::]:11434/v1',
    'http://localhost.evil.com/v1',
    'http://127.0.0.1.evil.com/v1',
    'http://user:pass@127.0.0.1:11434/v1',
    'https://token@api.example.com/v1',
    'ftp://127.0.0.1:11434/v1',
    '//api.example.com/v1',
  ];
  for (const bad of badUrls) {
    const res = normalizeServiceEndpoint(bad);
    assert.equal(res.ok, false, `must reject unsafe URL: ${bad}`);
    assert.equal(isLocalUrl(bad), false, `isLocalUrl must reject: ${bad}`);
    assert.throws(() => endpointUrl(bad, 'models'), `endpointUrl(models) must throw on: ${bad}`);
    assert.throws(() => endpointUrl(bad, 'chat/completions'), `endpointUrl(chat) must throw on: ${bad}`);
    let leakedCall = false;
    await assert.rejects(
      listModels({ fetch: async () => { leakedCall = true; throw new Error('should not fetch'); }, baseUrl: bad, apiKey: '' }),
      `listModels must block before fetch: ${bad}`,
    );
    await assert.rejects(
      chatJson({ fetch: async () => { leakedCall = true; throw new Error('should not fetch'); }, baseUrl: bad, apiKey: '', model: 'm', system: 's', user: 'u' }),
      `chatJson must block before fetch: ${bad}`,
    );
    assert.equal(leakedCall, false, `zero network packets allowed on rejected URL: ${bad}`);
  }

  // Build full director harness with network spy for Scenarios 1, 2, 3, 4
  const storageMap = new Map();
  const storageApi = {
    get: async (k) => (storageMap.has(k) ? structuredClone(storageMap.get(k)) : undefined),
    set: async (k, v) => { storageMap.set(k, structuredClone(v)); },
    delete: async (k) => { storageMap.delete(k); },
  };
  let secretSlot = 'sk-legacy-from-200'; // Scenario 4: pre-existing unbound secret from v1.1.0 / v2.0.0 upgrade!
  const secretSubs = new Set();
  const secretsApi = {
    get: async (k) => (k === 'apiKey' ? secretSlot : null),
    has: async (k) => k === 'apiKey' && Boolean(secretSlot),
    set: async (k, v) => {
      if (k !== 'apiKey') throw new Error(`secret-undeclared:${k}`);
      secretSlot = v || null;
      for (const fn of [...secretSubs]) fn('apiKey');
    },
    subscribe: (fn) => { secretSubs.add(fn); return () => secretSubs.delete(fn); },
  };

  const spyRequests = [];
  const songA = { id: 's1', source: 'netease', title: '第一首歌', artist: '歌手甲', ref: 'ra' };
  const songB = { id: 's2', source: 'netease', title: '第二首歌', artist: '歌手乙', ref: 'rb' };
  const songC = { id: 's3', source: 'netease', title: '第三首歌', artist: '歌手丙', ref: 'rc' };
  const songD = { id: 's4', source: 'netease', title: '第四首歌', artist: '歌手丁', ref: 'rd' };
  const lines = [
    { startTime: 2, endTime: 5, fullText: '夜色温柔海风吹拂', isChorus: false },
    { startTime: 6, endTime: 9, fullText: '星光落在远方海岸', isChorus: true },
  ];
  let activeSong = songA;
  let hostMode = 'classic';
  const cfg = {
    provider: 'deepseek',
    baseUrl: '',
    model: 'deepseek-chat',
    thinking: 'none',
    temperature: 0.2,
    autoDecide: true,
    applyParams: true,
    beatFx: false,
    adjustIntensity: true,
    audioProbe: false,
    describeMods: false,
    learnTaste: false,
    remember: true,
    prefetch: true,
    economy: false,
    userHint: '',
    currency: '¥',
    priceIn: 0,
    priceOut: 0,
  };

  const foliumMock = {
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 4 } },
    log: { info() {}, warn() {}, error() {} },
    ui: { toast() {}, openPlayerPanel() {} },
    visualizer: {
      listModes: () => [
        { id: 'classic', label: '流光', kind: 'builtin', tuning: {}, beatEffects: [] },
        { id: 'machi', label: '町景', kind: 'builtin', tuning: {}, beatEffects: [] },
        { id: 'nebbia', label: '雾笺', kind: 'builtin', tuning: {}, beatEffects: [] },
      ],
      getMode: () => hostMode,
      setMode: (m) => { hostMode = m; return { ok: true, mode: m }; },
      getTuning: () => ({}),
      setTuning: () => ({ ok: true, tuning: {}, ignored: [] }),
      getBeatEffects: () => ({ smartBeat: 'off', effects: [] }),
      setBeatEffects: () => ({ ok: true, state: { smartBeat: 'off', effects: [] }, ignored: [] }),
      getAnimationIntensity: () => 'normal',
      setAnimationIntensity: () => ({ ok: true, intensity: 'normal' }),
    },
    events: { on: () => () => {} },
    playback: {
      getState: () => ({ song: activeSong, position: 0, duration: 180, state: 'playing' }),
      getLoopMode: () => 'off',
      getQueue: ({ offset = 0 } = {}) => {
        const list = [{ index: 0, song: songA }, { index: 1, song: songB }, { index: 2, song: songC }, { index: 3, song: songD }];
        const curIdx = list.findIndex((x) => x.song.id === activeSong.id);
        return { kind: 'queue', version: 'v1', length: list.length, currentIndex: curIdx, items: list.filter((x) => x.index >= offset) };
      },
    },
    omni: { getLyrics: async () => ({ isPureMusic: false, lines }) },
    lyrics: { getLines: () => lines, isPureMusicText: () => false },
    storage: storageApi,
    secrets: secretsApi,
    net: {
      fetch: async (url, init) => {
        spyRequests.push({
          url,
          headers: structuredClone(init?.headers ?? {}),
          rawInit: JSON.stringify(init ?? {}),
        });
        if (url.endsWith('/models')) {
          const data = { data: [{ id: 'deepseek-chat' }, { id: 'gpt-4o-mini' }, { id: 'qwen3' }] };
          return { ok: true, status: 200, json: () => data, text: () => JSON.stringify(data) };
        }
        const body = JSON.parse(init.body);
        const sys = body.messages[0].content;
        const reply = sys.includes('你是音乐分析师')
          ? { summary: '海风夜晚', pace: 'medium', valence: 'neutral', mood: ['温柔'], tags: ['流行', '抒情'], energy: { overall: 0.45 }, visual: { motion: 0.4, density: 0.4, warmth: 0.6, space: 0.6, story: 0.7 }, known: false, confidence: 0.8 }
          : { mode: 'machi', altMode: 'nebbia', animationIntensity: 'normal', params: {}, beatEffects: {}, reason: '贴合夜晚', confidence: 0.85 };
        const data = { choices: [{ message: { content: JSON.stringify(reply) } }], usage: { prompt_tokens: 20, completion_tokens: 10 } };
        return { ok: true, status: 200, json: () => data, text: () => JSON.stringify(data) };
      },
    },
  };

  const store = createStore(storageApi);
  const host = createHostAdapter(foliumMock);
  const dir = createDirector({ folium: foliumMock, host, store, settings: () => ({ ...cfg }), userChangeGraceMs: 15, maxSafeWaitMs: 40 });
  const unsubSecret = secretsApi.subscribe((key) => { if (key === 'apiKey') dir.onSecretChanged?.(); });

  // Scenario 4: Legacy migration on startup & song switch — unbound legacy `apiKey` MUST pause auto-decide & prefetch (0 requests!)
  await dir.start();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(spyRequests.length, 0, 'legacy unbound apiKey must NOT auto-fire on cold start');
  assert.equal(dir.getState().current?.phase, 'auth-pending', 'phase must pause in auth-pending on unbound legacy key');

  activeSong = songB;
  dir.onLyricsLoaded(songB, lines);
  await dir.onSongChanged(songB);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(spyRequests.length, 0, 'switching song while legacy key is unconfirmed must send 0 requests and pause prefetch');
  const unconfirmedTest = await dir.testConnection();
  assert.equal(spyRequests.length, 0, 'testConnection on unconfirmed remote endpoint must NOT leak legacy key');
  assert.ok(unconfirmedTest.modelsError, 'testConnection explains confirmation is required');

  // Verify panel renders clear Chinese confirmation prompt & button without exposing secret
  const { root: panelDom } = createMiniDom();
  const unmountP = mountPanel(panelDom, { locale: 'zh-CN', onDispose: () => {} }, { director: dir, settings: () => ({ ...cfg }) });
  assert.match(panelDom.textContent, /待确认|归属/, 'panel prompts user to confirm or re-enter key');
  assert.equal(panelDom.textContent.includes('sk-legacy-from-200'), false, 'panel never leaks plaintext key');

  // Explicit user confirmation binds legacy key ONLY to normalized `https://api.deepseek.com/v1` and resumes auto-decide!
  await dir.confirmLegacyKeyForCurrentEndpoint();
  for (let i = 0; i < 40 && hostMode !== 'machi'; i += 1) await new Promise((r) => setTimeout(r, 25));
  assert.equal(hostMode, 'machi', 'explicit confirmation resumes automatic decision on bound endpoint');
  assert.ok(spyRequests.length >= 2, 'bound requests sent to DeepSeek');
  assert.ok(spyRequests.every((r) => r.url.startsWith('https://api.deepseek.com/v1/') && r.headers.Authorization === 'Bearer sk-legacy-from-200'));
  // Ensure `mod-data.json` (`storageMap`) NEVER stores plaintext secret!
  assert.equal(JSON.stringify([...storageMap.entries()]).includes('sk-legacy-from-200'), false, 'mod-data.json must never contain plaintext secret');

  // Scenario 1: Switch provider (`deepseek` -> `openai`) -> auto-decide & prefetch pause, old DeepSeek key NEVER sent!
  spyRequests.length = 0;
  cfg.provider = 'openai';
  cfg.model = 'gpt-4o-mini';
  await dir.onSetupChanged();
  activeSong = songC;
  dir.onLyricsLoaded(songC, lines);
  await dir.onSongChanged(songC);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(spyRequests.length, 0, 'switching provider must immediately pause auto-decide and prefetch');
  assert.equal(dir.getState().current?.phase, 'auth-pending');
  const switchedTest = await dir.testConnection();
  assert.equal(spyRequests.some((r) => r.rawInit.includes('sk-legacy-from-200')), false, 'old DeepSeek key never sent on OpenAI testConnection');
  assert.equal(spyRequests.length, 0, 'unconfirmed remote provider makes 0 network calls');
  assert.ok(switchedTest.modelsError);

  // Bind a fresh OpenAI key via Folia Settings secret field (`secrets.set('apiKey', 'sk-openai-only')`)
  await secretsApi.set('apiKey', 'sk-openai-only');
  for (let i = 0; i < 40 && spyRequests.length < 2; i += 1) await new Promise((r) => setTimeout(r, 25));
  assert.ok(spyRequests.length >= 2, 'entering new key for OpenAI resumes requests');
  assert.ok(spyRequests.every((r) => r.url.startsWith('https://api.openai.com/v1/') && r.headers.Authorization === 'Bearer sk-openai-only'));

  // Equivalent custom URL (`HTTPS://API.OPENAI.COM:443/v1/`) shares the exact normalized OpenAI binding!
  spyRequests.length = 0;
  cfg.provider = 'custom';
  cfg.baseUrl = 'HTTPS://API.OPENAI.COM:443/v1/';
  await dir.onSetupChanged();
  const eqReport = await dir.testConnection();
  assert.ok(eqReport.models && eqReport.chat, 'equivalent normalized URL reuses bound OpenAI key');
  assert.ok(spyRequests.every((r) => r.headers.Authorization === 'Bearer sk-openai-only'));

  // Scenario 2: Modify custom URL to a different host AND test non-loopback HTTP rejection across all paths!
  spyRequests.length = 0;
  cfg.baseUrl = 'https://other-proxy.example.com/v1';
  await dir.onSetupChanged();
  activeSong = songD;
  dir.onLyricsLoaded(songD, lines);
  await dir.onSongChanged(songD);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(spyRequests.length, 0, 'changing custom baseUrl pauses auto-decide & prefetch');
  const otherProxyTest = await dir.testConnection();
  assert.equal(spyRequests.length, 0, 'changing custom baseUrl never sends previous key');
  assert.ok(otherProxyTest.modelsError);

  for (const unsafeCustom of ['http://api.example.com/v1', 'http://192.168.1.2:8080/v1', 'http://localhost.evil.com/v1', 'http://127.0.0.1.evil.com/v1']) {
    spyRequests.length = 0;
    cfg.baseUrl = unsafeCustom;
    await dir.onSetupChanged();
    await dir.onSongChanged({ id: `unsafe-${unsafeCustom}`, source: 'netease', title: '不安全地址测试', artist: 'X', ref: 'rx' });
    await new Promise((r) => setTimeout(r, 50));
    const unsafeRep = await dir.testConnection();
    assert.equal(spyRequests.length, 0, `unsafe HTTP custom URL must make 0 calls across auto/prefetch/test/models: ${unsafeCustom}`);
    assert.ok(unsafeRep.modelsError, `testConnection must report error on: ${unsafeCustom}`);
  }

  // Scenario 3: Switch to keyless loopback local services (`127.0.0.1`, `localhost`, `[::1]`) -> HTTP allowed, ZERO old key headers!
  for (const localUrl of ['http://127.0.0.1:11434/v1', 'http://localhost:1234/v1', 'http://[::1]:11434/v1']) {
    spyRequests.length = 0;
    cfg.provider = 'custom';
    cfg.baseUrl = localUrl;
    cfg.model = 'qwen3';
    await dir.onSetupChanged();

    // Auto-decide & prefetch pause until user confirms keyless local mode
    const localSong = { id: `loc-${localUrl}`, source: 'netease', title: '本机无密钥曲', artist: '本地歌手', ref: 'rloc' };
    activeSong = localSong;
    dir.onLyricsLoaded(localSong, lines);
    await dir.onSongChanged(localSong);
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(spyRequests.length, 0, `auto-decide pauses before keyless confirmation on: ${localUrl}`);

    // Manual testConnection on loopback is allowed over HTTP and MUST strip all old credentials!
    const preConfirmTest = await dir.testConnection();
    assert.ok(preConfirmTest.models && preConfirmTest.chat, `loopback HTTP testConnection succeeds cleanly on: ${localUrl}`);
    assert.ok(spyRequests.length >= 2);
    for (const req of spyRequests) {
      assert.equal('Authorization' in req.headers, false, `must not send Authorization header to loopback: ${localUrl}`);
      assert.equal('authorization' in req.headers, false);
      assert.equal('x-api-key' in req.headers, false);
      assert.equal(req.rawInit.includes('sk-openai-only') || req.rawInit.includes('sk-legacy-from-200'), false, 'zero credential leak to loopback');
    }

    // Confirm keyless local mode -> auto-decide resumes cleanly with zero credential headers!
    spyRequests.length = 0;
    await dir.confirmKeylessLocalEndpoint();
    for (let i = 0; i < 40 && spyRequests.length < 2; i += 1) await new Promise((r) => setTimeout(r, 25));
    assert.ok(spyRequests.length >= 2, `confirming keyless local mode resumes auto-decide on: ${localUrl}`);
    for (const req of spyRequests) {
      assert.equal('Authorization' in req.headers, false, `auto-decide on loopback carries zero Authorization: ${localUrl}`);
      assert.equal(req.rawInit.includes('sk-openai-only') || req.rawInit.includes('sk-legacy-from-200'), false);
    }
  }

  // Switching BACK to DeepSeek remembers DeepSeek's own bound encrypted key without leaking to others!
  spyRequests.length = 0;
  cfg.provider = 'deepseek';
  cfg.baseUrl = '';
  cfg.model = 'deepseek-chat';
  await dir.onSetupChanged();
  const backToDeepseek = await dir.testConnection();
  assert.ok(backToDeepseek.models && backToDeepseek.chat);
  assert.ok(spyRequests.every((r) => r.url.startsWith('https://api.deepseek.com/v1/') && r.headers.Authorization === 'Bearer sk-legacy-from-200'));

  unmountP();
  unsubSecret();
  dir.stop();
});

test('v2.0.1 Round-2 Blind Review Regressions: P1-1..P1-4 & P2-1..P2-2', async () => {
  // 1) [P1-3] Scheme-less remote host:port auto-prepends https://; scheme-less loopback explicitly requires http:// or https://
  const remoteHostPort = normalizeServiceEndpoint('my-proxy.example.com:8443/v1');
  assert.equal(remoteHostPort.ok, true, 'scheme-less remote host:port/path must auto-prepend https://');
  assert.equal(remoteHostPort.endpointKey, 'https://my-proxy.example.com:8443/v1');

  for (const bareLoopback of ['127.0.0.1:11434/v1', 'localhost:11434/v1', '[::1]:11434/v1', 'localhost']) {
    const res = normalizeServiceEndpoint(bareLoopback);
    assert.equal(res.ok, false, `bare loopback without scheme must be rejected with guidance: ${bareLoopback}`);
    assert.equal(res.code, 'invalid-url');
    assert.match(res.reason, /http:\/\/|https:\/\//);
  }
  assert.equal(normalizeServiceEndpoint('ftp://api.openai.com/v1').code, 'insecure-url');
  assert.equal(normalizeServiceEndpoint('javascript:alert(1)').ok, false);
  assert.equal(normalizeServiceEndpoint('http:127.0.0.1:11434/v1').ok, false);
  assert.equal(normalizeServiceEndpoint('bad-scheme:notaport/v1').ok, false);

  // 2) [P2-2 ③] Standalone `listModels` security enforcement (non-loopback HTTP reject, mismatched boundEndpointKey reject, loopback header strip)
  const standaloneCalls = [];
  const rawMockFetch = async (url, init) => {
    standaloneCalls.push({ url, headers: structuredClone(init?.headers ?? {}) });
    const data = { data: [{ id: 'm-local' }] };
    return { ok: true, status: 200, json: () => data, text: () => JSON.stringify(data) };
  };
  await assert.rejects(
    () => listModels({ fetch: rawMockFetch, baseUrl: 'http://api.example.com/v1', apiKey: 'sk-1' }),
    (err) => err?.code === 'insecure-url',
  );
  await assert.rejects(
    () => listModels({
      fetch: rawMockFetch,
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-deepseek',
      boundEndpointKey: 'https://api.deepseek.com/v1',
      authMode: 'key',
    }),
    (err) => err?.code === 'auth-pending',
  );
  await assert.rejects(
    () => listModels({
      fetch: rawMockFetch,
      baseUrl: 'http://127.0.0.1:11434/v1',
      apiKey: 'sk-deepseek',
      boundEndpointKey: 'https://api.deepseek.com/v1',
      authMode: 'key',
    }),
    (err) => err?.code === 'auth-pending',
  );
  assert.equal(standaloneCalls.length, 0, 'rejected listModels calls must send 0 packets');

  const tmpStoreMap = new Map();
  const tmpStore = createStore({
    get: async (k) => (tmpStoreMap.has(k) ? JSON.parse(tmpStoreMap.get(k)) : undefined),
    set: async (k, v) => { tmpStoreMap.set(k, JSON.stringify(v)); },
    delete: async (k) => { tmpStoreMap.delete(k); },
  });
  const tmpCreds = createCredentialManager({
    folium: { secrets: { get: async () => null, set: async () => {} }, net: { fetch: rawMockFetch } },
    store: tmpStore,
  });
  const loopNorm = normalizeServiceEndpoint('http://127.0.0.1:11434/v1');
  const boundLoopFetch = tmpCreds.createBoundFetch(loopNorm, {
    authMode: 'none',
    boundEndpointKey: loopNorm.endpointKey,
    apiKey: 'sk-should-be-stripped',
  });
  const listedLocal = await listModels({
    fetch: boundLoopFetch,
    baseUrl: 'http://127.0.0.1:11434/v1',
    apiKey: 'sk-should-be-stripped',
    boundEndpointKey: loopNorm.endpointKey,
    authMode: 'none',
  });
  assert.deepEqual(listedLocal, ['m-local']);
  assert.equal(standaloneCalls.length, 1);
  assert.equal('Authorization' in standaloneCalls[0].headers, false, 'listModels on keyless loopback must strip Authorization');

  // 3) [P2-1] 32-entry LRU cap + <8000 UTF-8 bytes guard + `init()` self-healing when `mod-data` (`endpointAuth`) is wiped
  const lruSecrets = new Map();
  const lruStorage = new Map();
  const lruStore = createStore({
    get: async (k) => (lruStorage.has(k) ? JSON.parse(lruStorage.get(k)) : undefined),
    set: async (k, v) => { lruStorage.set(k, JSON.stringify(v)); },
    delete: async (k) => { lruStorage.delete(k); },
  });
  const lruCreds = createCredentialManager({
    folium: {
      secrets: {
        get: async (k) => lruSecrets.get(k) ?? null,
        set: async (k, v) => { if (v === null || v === undefined || v === '') lruSecrets.delete(k); else lruSecrets.set(k, String(v)); },
      },
      net: { fetch: rawMockFetch },
    },
    store: lruStore,
  });
  for (let i = 0; i < 36; i += 1) {
    await lruCreds.saveKeyForEndpoint(`https://ep-${i}.example.com/v1`, `sk-key-number-${i}-${'x'.repeat(40)}`);
    const ledger = JSON.parse(lruStorage.get('endpointAuth'));
    ledger.bound[`https://ep-${i}.example.com/v1`].at = 1000 + i;
    lruStorage.set('endpointAuth', JSON.stringify(ledger));
  }
  await lruCreds.saveKeyForEndpoint('https://ep-35.example.com/v1', `sk-key-number-35-${'x'.repeat(40)}`);
  const rawVaultStr = lruSecrets.get('apiKey');
  assert.ok(new TextEncoder().encode(rawVaultStr).length < 8000, 'vault secret stays under 8000 UTF-8 bytes');
  const parsedVaultObj = JSON.parse(rawVaultStr.slice('\u0000stage-control-keys-v1:'.length));
  assert.ok(Object.keys(parsedVaultObj.keys).length <= 32, 'LRU prunes vault.keys to at most 32 endpoints');
  assert.equal(Boolean(parsedVaultObj.keys['https://ep-0.example.com/v1']), false, 'oldest endpoint evicted');
  assert.ok(parsedVaultObj.keys['https://ep-35.example.com/v1'], 'newest active endpoint retained');

  // Wipe `endpointAuth` from `mod-data` -> fresh credential manager `init()` must self-heal bound keys from encrypted vault!
  lruStorage.delete('endpointAuth');
  const healedStore = createStore({
    get: async (k) => (lruStorage.has(k) ? JSON.parse(lruStorage.get(k)) : undefined),
    set: async (k, v) => { lruStorage.set(k, JSON.stringify(v)); },
    delete: async (k) => { lruStorage.delete(k); },
  });
  const healedCreds = createCredentialManager({
    folium: {
      secrets: {
        get: async (k) => lruSecrets.get(k) ?? null,
        set: async (k, v) => { if (v === null || v === undefined || v === '') lruSecrets.delete(k); else lruSecrets.set(k, String(v)); },
      },
      net: { fetch: rawMockFetch },
    },
    store: healedStore,
  });
  const healedInspect = await healedCreds.inspectEndpoint('https://ep-35.example.com/v1');
  assert.equal(healedInspect.ok, true, 'init() self-heals bound keys when mod-data endpointAuth was wiped');
  assert.equal(healedInspect.status, 'bound-key');

  // 4) [P2-2 ① + P1-1 + P1-2 + P1-4 + P2-2 describeAbort] Full async Electron IPC simulation
  const storageMap = new Map();
  const secretsMap = new Map([['apiKey', 'sk-unconfirmed-v200']]);
  const secretSubs = new Set();
  const spyRequests = [];
  let describeDelayMs = 0;

  const storageApi = {
    get: async (k) => (storageMap.has(k) ? JSON.parse(storageMap.get(k)) : undefined),
    set: async (k, v) => { storageMap.set(k, JSON.stringify(v)); },
    delete: async (k) => { storageMap.delete(k); },
    keys: async () => [...storageMap.keys()],
  };
  // Simulate Electron dual-channel async IPC: `secrets.set` resolves first, `fSecretChanged` arrives 15ms AFTER `finally`!
  const secretsApi = {
    get: async (k) => secretsMap.get(k) ?? null,
    has: async (k) => secretsMap.has(k),
    set: async (k, v) => {
      if (v === null || v === undefined || v === '') secretsMap.delete(k);
      else secretsMap.set(k, String(v));
      setTimeout(() => {
        for (const fn of [...secretSubs]) fn(k);
      }, 15);
    },
    subscribe: (fn) => { secretSubs.add(fn); return () => secretSubs.delete(fn); },
  };

  let hostMode = 'classic';
  const lines = [
    { startTime: 5, endTime: 9, content: '测试第一句歌词' },
    { startTime: 10, endTime: 14, content: '测试第二句歌词' },
  ];
  let onScreenLines = lines;
  let omniLyricsDelayMs = 0;
  const song1 = { id: 'r2-1', source: 'netease', title: '二轮测试曲一', artist: '歌手甲', ref: 'r1' };
  const song2 = { id: 'r2-2', source: 'netease', title: '二轮测试曲二', artist: '歌手乙', ref: 'r2' };
  let activeSong = song1;
  let listExtraMod = false;

  const cfg = {
    provider: 'deepseek',
    baseUrl: '',
    model: 'deepseek-chat',
    thinking: 'none',
    temperature: 0.2,
    autoDecide: true,
    applyParams: true,
    beatFx: false,
    adjustIntensity: false,
    audioProbe: false,
    describeMods: false,
    learnTaste: false,
    remember: true,
    prefetch: true,
    economy: false,
    userHint: '',
    currency: '¥',
    priceIn: 0,
    priceOut: 0,
  };

  const makeFolium = () => ({
    modId: 'lyric-ai-director-plus',
    host: { folium: { major: 2, minor: 4 } },
    log: { info() {}, warn() {}, error() {} },
    ui: { toast() {}, openPlayerPanel() {} },
    visualizer: {
      listModes: () => [
        { id: 'classic', label: '流光', kind: 'builtin', tuning: {}, beatEffects: [] },
        { id: 'machi', label: '町景', kind: 'builtin', tuning: {}, beatEffects: [] },
        ...(listExtraMod ? [{ id: 'mod:slow-describe:stage', label: '慢速测试模组', kind: 'mod', tuning: {}, beatEffects: [] }] : []),
      ],
      getMode: () => hostMode,
      setMode: (m) => { hostMode = m; return { ok: true, mode: m }; },
      getTuning: () => ({}),
      setTuning: () => ({ ok: true, tuning: {}, ignored: [] }),
      getBeatEffects: () => ({ smartBeat: 'off', effects: [] }),
      setBeatEffects: () => ({ ok: true, state: { smartBeat: 'off', effects: [] }, ignored: [] }),
      getAnimationIntensity: () => 'normal',
      setAnimationIntensity: () => ({ ok: true, intensity: 'normal' }),
    },
    events: { on: () => () => {} },
    playback: {
      getState: () => ({ song: activeSong, position: 0, duration: 180, state: 'playing' }),
      getLoopMode: () => 'off',
      getQueue: () => ({ kind: 'queue', version: 'v1', length: 2, currentIndex: 0, items: [{ index: 0, song: song1 }, { index: 1, song: song2 }] }),
    },
    omni: {
      getLyrics: async () => {
        if (omniLyricsDelayMs > 0) await new Promise((r) => setTimeout(r, omniLyricsDelayMs));
        return { isPureMusic: false, lines };
      },
    },
    lyrics: { getLines: () => onScreenLines, isPureMusicText: () => false },
    storage: storageApi,
    secrets: secretsApi,
    net: {
      fetch: async (url, init) => {
        spyRequests.push({ url, headers: structuredClone(init?.headers ?? {}), rawInit: JSON.stringify(init ?? {}) });
        if (url.endsWith('/models')) {
          const data = { data: [{ id: 'deepseek-chat' }, { id: 'gpt-4o-mini' }] };
          return { ok: true, status: 200, json: () => data, text: () => JSON.stringify(data) };
        }
        const body = JSON.parse(init.body);
        const sys = body.messages[0].content;
        if (sys.includes('视觉分析师') && describeDelayMs > 0) {
          await new Promise((r) => setTimeout(r, describeDelayMs));
        }
        const reply = sys.includes('视觉分析师')
          ? { profiles: { 'mod:slow-describe:stage': { host: '慢模组', axes: { motion: 0.5, density: 0.5, warmth: 0.5, space: 0.5, story: 0.5 }, energy: [0.2, 0.8], pace: 'medium', valence: 'neutral', fit: ['流行'], avoid: [], keywords: ['测试'] } } }
          : sys.includes('你是音乐分析师')
            ? { summary: '夜风', pace: 'medium', valence: 'neutral', mood: ['温柔'], tags: ['流行'], energy: { overall: 0.45 }, visual: { motion: 0.4, density: 0.4, warmth: 0.6, space: 0.6, story: 0.7 }, known: false, confidence: 0.8 }
            : { mode: 'machi', altMode: 'classic', animationIntensity: 'normal', params: {}, beatEffects: {}, reason: '贴合', confidence: 0.85 };
        const data = { choices: [{ message: { content: JSON.stringify(reply) } }], usage: { prompt_tokens: 10, completion_tokens: 8 } };
        return { ok: true, status: 200, json: () => data, text: () => JSON.stringify(data) };
      },
    },
  });

  // [P2-2 ①] Boot #1 migrates raw legacy key to `isVault` envelope WITHOUT confirming; Boot #2 restarts and MUST still pause in `auth-pending`!
  const f1 = makeFolium();
  const dir1 = createDirector({ folium: f1, host: createHostAdapter(f1), store: createStore(storageApi), settings: () => ({ ...cfg }), userChangeGraceMs: 15, maxSafeWaitMs: 40 });
  const unsub1 = secretsApi.subscribe((k) => { if (k === 'apiKey') dir1.onSecretChanged(); });
  await dir1.start();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(dir1.getState().current?.phase, 'auth-pending');
  assert.equal(spyRequests.length, 0);
  unsub1();
  dir1.stop();

  const f2 = makeFolium();
  const store2 = createStore(storageApi);
  const dir2 = createDirector({ folium: f2, host: createHostAdapter(f2), store: store2, settings: () => ({ ...cfg }), userChangeGraceMs: 15, maxSafeWaitMs: 40 });
  const unsub2 = secretsApi.subscribe((k) => { if (k === 'apiKey') dir2.onSecretChanged(); });
  await dir2.start();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(dir2.getState().current?.phase, 'auth-pending', 'second cold boot with unconfirmed vault.legacy must stay paused in auth-pending');
  assert.equal(spyRequests.length, 0, 'second cold boot sends 0 outbound calls');

  // [P1-2] Switch to loopback while legacy key exists -> click `clearUnboundKey()` ("清空旧密钥") with delayed async IPC echo:
  // MUST NOT auto-switch loopback into `mode: 'none'` and MUST NOT start firing loopback auto-requests!
  cfg.provider = 'custom';
  cfg.baseUrl = 'http://127.0.0.1:11434/v1';
  await dir2.onSetupChanged();
  await dir2.clearUnboundKey();
  await new Promise((r) => setTimeout(r, 60)); // wait past 15ms async `fSecretChanged` IPC delivery!
  const ledgerAfterClearUnbound = await store2.get('endpointAuth');
  assert.notEqual(
    ledgerAfterClearUnbound?.bound?.['http://127.0.0.1:11434/v1']?.mode,
    'none',
    'clearUnboundKey with delayed async IPC echo must NEVER forge mode:none on loopback',
  );
  assert.equal(spyRequests.length, 0, 'clearing unbound key must not silently start loopback auto-requests without confirmKeylessLocalEndpoint');

  // [P1-1 part 2] Writing a secret in Folia Settings while `baseUrl` is an insecure/invalid HTTP URL MUST NOT pollute `vault.legacy`!
  cfg.provider = 'deepseek';
  cfg.baseUrl = '';
  await dir2.onSetupChanged();
  await dir2.saveEndpointApiKey('sk-deepseek-good');
  await new Promise((r) => setTimeout(r, 60));
  spyRequests.length = 0;

  cfg.provider = 'custom';
  cfg.baseUrl = 'http://test-proxy.example.com/v1'; // insecure non-loopback HTTP!
  await dir2.onSetupChanged();
  await secretsApi.set('apiKey', 'sk-for-insecure-http-only');
  await new Promise((r) => setTimeout(r, 60)); // wait for async `fSecretChanged` + rejection restore
  assert.equal(
    String(secretsMap.get('apiKey') ?? '').includes('sk-for-insecure-http-only'),
    false,
    'secret entered under insecure HTTP URL must be rejected and purged, never stored in vault.legacy',
  );

  // Switch to an unbound HTTPS provider (`moonshot`) -> `hasLegacyKey` MUST be false (no "确认旧密钥归属此地址" trap!)
  cfg.provider = 'moonshot';
  cfg.baseUrl = '';
  await dir2.onSetupChanged();
  assert.equal(dir2.getState().auth?.hasLegacyKey, false, 'moonshot must NOT see a polluted legacy key from insecure HTTP');
  assert.equal(spyRequests.length, 0);

  // [P1-1 part 1] Native Folia Settings "清除" button (`secrets.set('apiKey', null)`) while on another provider MUST wipe vault cleanly without bouncing back!
  await secretsApi.set('apiKey', null);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(secretsMap.has('apiKey'), false, 'native Settings Clear must leave apiKey slot empty without writing residual envelope back');
  cfg.provider = 'deepseek';
  await dir2.onSetupChanged();
  assert.equal(dir2.getState().auth?.status, 'no-key', 'previously bound DeepSeek key is cleanly cleared after native Settings Clear');

  // [P1-4] During the 5s `lyricsFor` wait window, switch provider -> `auth-pending`, then bind new key -> MUST immediately unfreeze and decide!
  await dir2.saveEndpointApiKey('sk-deepseek-v2');
  await new Promise((r) => setTimeout(r, 60));
  spyRequests.length = 0;
  hostMode = 'classic';
  onScreenLines = []; // force `lyricsFor` into its 5000ms wait loop!
  omniLyricsDelayMs = 400;
  const songWait = { id: 'r2-wait', source: 'netease', title: '等歌词切服务商测试', artist: '歌手丙', ref: 'rw' };
  activeSong = songWait;
  dir2.onSongChanged(songWait); // fire-and-forget just like `folium.events.on('playback.songChanged', ...)`
  await new Promise((r) => setTimeout(r, 35)); // now mid-wait inside `lyricsFor`!
  assert.equal(dir2.getState().current?.phase, 'waiting-lyrics');
  assert.equal(dir2.getState().busy, true);

  // Switch provider to unbound OpenAI mid-lyrics-wait
  cfg.provider = 'openai';
  cfg.model = 'gpt-4o-mini';
  await dir2.onSetupChanged();
  assert.equal(dir2.getState().current?.phase, 'auth-pending');

  // Supply lyrics and immediately bind OpenAI key -> must NOT stay frozen in `auth-pending`!
  onScreenLines = lines;
  dir2.onLyricsLoaded(songWait, lines);
  await dir2.saveEndpointApiKey('sk-openai-unfreeze');
  for (let i = 0; i < 40 && hostMode !== 'machi'; i += 1) await new Promise((r) => setTimeout(r, 25));
  assert.equal(hostMode, 'machi', 'binding key after provider switch during lyrics wait must immediately resume decision without freezing');
  assert.ok(spyRequests.length >= 2);
  assert.ok(spyRequests.every((r) => r.url.startsWith('https://api.openai.com/v1/') && r.headers.Authorization === 'Bearer sk-openai-unfreeze'));

  // [P2-2 describeAbort] Switching endpoint mid-`redescribeMods` immediately aborts the in-flight describe request!
  listExtraMod = true;
  describeDelayMs = 2000;
  const describePromise = dir2.redescribeMods({ force: true, silent: true });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(dir2.getState().describingMods, true, 'redescribeMods is in-flight');
  const t0 = performance.now();
  cfg.provider = 'moonshot'; // unbound provider -> triggers abort!
  await dir2.onSetupChanged();
  await describePromise;
  const elapsed = performance.now() - t0;
  assert.ok(elapsed < 500, `redescribeMods must abort promptly on endpoint change (took ${Math.round(elapsed)}ms)`);
  assert.equal(dir2.getState().describingMods, false);

  unsub2();
  dir2.stop();
});

for (const run of pending) await run();
console.log(`\n${passed} passed`);
