// The game's state machine: the title menu (with a live demo pour behind it), building
// on a floor, the pour itself, and the result. It owns the blueprint per floor, steps the
// pour in fixed steps, feeds world events to effects and sound, scores, and saves stars.

import { LEVELS } from '../levels/levels.js';
import { SAMPLE_BUILDS, applySampleBuild } from '../levels/sample-builds.js';
import { Blueprint } from '../build/blueprint.js';
import { Builder } from '../build/builder.js';
import { PourRun } from './pour-run.js';
import { STEP } from '../physics/world.js';
import { MATERIALS } from '../physics/materials.js';
import { loadProgress, saveProgress, scoreRun } from './scoring.js';

const MAX_STEPS_PER_FRAME = 10;

export class Session {
  constructor(audio, effects) {
    this.audio = audio;
    this.effects = effects;
    this.levels = LEVELS;
    this.progress = loadProgress(LEVELS.length);
    this.blueprints = LEVELS.map((lv) => new Blueprint(lv));
    this.builder = new Builder({
      say: (m) => this.say(m),
      deny: () => this.audio.deny(),
      place: () => this.audio.place(),
      click: () => this.audio.click(),
    });
    this.mode = 'menu';
    this.levelIndex = 0;
    this.tool = 'girder';
    this.stressView = true;
    this.slowMotion = false;
    this.paused = false;
    this.replayUntil = 0;
    this.run = null;
    this.result = null;
    this.highlight = -1;
    this.time = 0;
    this.accumulator = 0;
    this.message = '';
    this.messageTime = 0;
    this.hover = null;
    this.unlockAll = false;
    this.openMenu();
  }

  get level() {
    return LEVELS[this.levelIndex];
  }

  get blueprint() {
    return this.blueprints[this.levelIndex];
  }

  say(message) {
    this.message = message;
    this.messageTime = 2.6;
  }

  openMenu() {
    this.mode = 'menu';
    this.paused = false;
    this.slowMotion = false;
    this.replayUntil = 0;
    this.highlight = -1;
    this.result = null;
    this.levelIndex = 0;
    const demo = applySampleBuild(new Blueprint(LEVELS[0]), SAMPLE_BUILDS.steelTruss);
    this.run = new PourRun(LEVELS[0], demo);
    this.effects.reset();
  }

  selectLevel(i) {
    this.levelIndex = i;
    this.mode = 'build';
    this.run = null;
    this.result = null;
    this.highlight = -1;
    this.builder.attach(this.blueprint);
    if (!this.level.materials.includes(this.tool)) this.tool = this.level.materials[0];
    this.effects.reset();
    this.say(this.level.twist);
  }

  pour() {
    if (this.mode !== 'build' && this.mode !== 'result') return;
    if (!this.blueprint.beams.length && !this.level.free) {
      this.say('Build something first: drag from a gold bolt');
      this.audio.deny();
      return;
    }
    this.builder.cancel();
    this.run = new PourRun(this.level, this.blueprint);
    this.result = null;
    this.mode = 'run';
    this.highlight = -1;
    this.accumulator = 0;
    this.paused = false;
    this.replayUntil = 0;
    this.slowMotion = false;
    this.effects.reset();
  }

  /** Pours the same build again in slow motion and holds the frame just after the first failure. */
  replay() {
    const fb = this.run?.world.firstBreak;
    if (!fb) {
      this.say('Nothing broke: no failure to replay');
      return;
    }
    this.pour();
    this.slowMotion = true;
    this.replayUntil = fb.time + 0.7;
    this.say('Replay: watch the weakest link');
  }

  /** Back to the drawing board, the first part that failed flashing. */
  rebuild() {
    const fb = this.run?.world.firstBreak;
    this.highlight = fb ? fb.source : -1;
    if (fb) this.say(`${MATERIALS[fb.key].label} failed first. It is flashing`);
    this.mode = 'build';
    this.run = null;
    this.result = null;
    this.effects.reset();
  }

  finish() {
    const res = scoreRun(this.level, this.blueprint.spent, this.run);
    this.result = res;
    this.mode = 'result';
    if (!res.free && res.stars > this.progress.stars[this.levelIndex]) {
      this.progress.stars[this.levelIndex] = res.stars;
      saveProgress(this.progress);
    }
    if (res.win) this.audio.win();
    else this.audio.lose();
  }

  action(name) {
    this.audio.click();
    if (name.startsWith('tool:')) this.setTool(name.slice(5));
    else if (name.startsWith('level:')) this.selectLevel(Number(name.slice(6)));
    else if (name === 'pour') this.pour();
    else if (name === 'stop') this.rebuild();
    else if (name === 'undo') {
      if (this.mode !== 'build') this.rebuild();
      this.highlight = -1;
      this.builder.undo();
    } else if (name === 'menu') this.openMenu();
    else if (name === 'stress') this.stressView = !this.stressView;
    else if (name === 'mute') this.say(this.audio.toggleMute() ? 'Sound off' : 'Sound on');
    else if (name === 'rebuild') this.rebuild();
    else if (name === 'retry') this.pour();
    else if (name === 'replay') this.replay();
    else if (name === 'next') this.selectLevel(Math.min(LEVELS.length - 1, this.levelIndex + 1));
  }

  setTool(tool) {
    if (tool === 'billet' && !this.level.free) return;
    this.tool = tool;
    this.builder.cancel();
    const mat = MATERIALS[tool];
    if (mat) this.say(`${mat.label}: ${mat.note}`);
    else if (tool === 'bolt') this.say('Rock Bolt: click rock to drill a new fixed point, $30');
  }

  key(code, ctrl) {
    if (this.mode === 'menu') {
      const n = Number(code.replace('Digit', ''));
      if (n >= 1 && n <= LEVELS.length && this.levelUnlocked(n - 1)) this.selectLevel(n - 1);
      return;
    }
    if (code === 'Escape') {
      if (this.builder.from >= 0) this.builder.cancel();
      else this.openMenu();
    } else if (code === 'Space') {
      if (this.mode === 'run') this.rebuild();
      else this.pour();
    } else if (code === 'KeyZ' || (ctrl && code === 'KeyZ')) this.action('undo');
    else if (code === 'Tab') this.stressView = !this.stressView;
    else if (code === 'KeyM') this.action('mute');
    else if (code === 'KeyR' && this.mode !== 'build') this.pour();
    else if (code === 'KeyS' && this.mode === 'run') {
      this.slowMotion = !this.slowMotion;
      this.say(this.slowMotion ? 'Slow motion' : 'Full speed');
    } else if (code === 'KeyP' && this.mode === 'result') this.replay();
    else if (code === 'KeyP' && this.mode === 'run') {
      this.paused = !this.paused;
      this.say(this.paused ? 'Paused' : 'Running');
    } else if (code === 'Enter' && this.mode === 'result') this.rebuild();
    else if (code === 'KeyN' && this.mode === 'result' && this.result.win) this.action('next');
    else if (code === 'KeyC' && this.mode === 'build') {
      this.highlight = -1;
      this.builder.clear();
    }
    else if (code === 'KeyX') this.setTool('erase');
    else if (code === 'KeyB') {
      if (this.mode === 'run' && this.level.free) this.dropBillet();
      else this.setTool('billet');
    } else if (code === 'Digit5') this.setTool('bolt');
    else if (/^Digit[1-4]$/.test(code)) {
      const key = Object.values(MATERIALS).find((m) => m.hotkey === code.slice(5));
      if (key && this.level.materials.includes(key.key)) this.setTool(key.key);
    }
  }

  levelUnlocked(i) {
    return this.unlockAll || i === 0 || LEVELS[i].free || this.progress.stars[i - 1] > 0;
  }

  dropBillet() {
    const p = this.builder.pointer;
    if (this.run && p.y < 620) this.run.dropBillet(p.x, p.y);
  }

  pointerDown(x, y, button) {
    if (this.mode === 'build') {
      // Any edit renumbers beams, so the failure highlight would land on the wrong one.
      if (button === 2 || this.tool === 'erase' || this.builder.from >= 0) this.highlight = -1;
      this.builder.down(x, y, button, this.tool);
    }
    else if (this.mode === 'run' && this.level.free && this.tool === 'billet') {
      this.builder.move(x, y);
      this.dropBillet();
    }
  }

  pointerMove(x, y) {
    this.builder.move(x, y);
  }

  pointerUp(x, y) {
    if (this.mode === 'build') this.builder.up(x, y, this.tool);
  }

  /** Advances by real time `dt`: effects every frame, the pour in fixed steps only. */
  update(dt) {
    this.time += dt;
    if (this.messageTime > 0) this.messageTime -= dt;
    else this.message = '';
    if (this.mode === 'run' && this.replayUntil && this.run.world.time >= this.replayUntil) {
      this.replayUntil = 0;
      this.paused = true;
      this.say('Held at the first failure. P resumes, Space rebuilds');
    }
    if (this.run && !this.run.done && !this.paused) {
      this.accumulator += Math.min(dt, 0.1) * (this.slowMotion && this.mode === 'run' ? 0.25 : 1);
      let steps = 0;
      while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
        this.run.step();
        this.accumulator -= STEP;
        steps++;
      }
      const events = this.run.world.events;
      this.effects.consume(events);
      if (this.mode === 'run') this.audio.consume(events);
      events.length = 0;
    }
    if (this.mode === 'run' && this.run.done) this.finish();
    if (this.mode === 'menu' && this.run.done) this.openMenu();
    this.effects.update(dt);
  }
}
