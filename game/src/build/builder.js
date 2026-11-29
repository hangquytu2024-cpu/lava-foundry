// The build tool: turns mouse drags into beams on the blueprint. A drag starts at a gold
// bolt or an existing joint and ends on a joint, a grid cross, or the part's full reach;
// the ghost preview shows length, price and why a placement is refused. Click-click
// placing works too. Every change is undoable.

import { MATERIALS } from '../physics/materials.js';
import { SNAP_RADIUS } from './blueprint.js';

const UNDO_LIMIT = 120;

export class Builder {
  constructor(feedback) {
    this.feedback = feedback;
    this.blueprint = null;
    this.from = -1;
    this.clickMode = false;
    this.pointer = { x: 0, y: 0 };
    this.undoStack = [];
  }

  attach(blueprint) {
    this.blueprint = blueprint;
    this.cancel();
    this.undoStack = [];
  }

  cancel() {
    this.from = -1;
    this.clickMode = false;
  }

  pushUndo() {
    this.undoStack.push(this.blueprint.snapshot());
    if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
  }

  undo() {
    this.cancel();
    const snap = this.undoStack.pop();
    if (!snap) {
      this.feedback.say('Nothing to undo');
      return false;
    }
    this.blueprint.restore(snap);
    this.feedback.click();
    return true;
  }

  clear() {
    this.cancel();
    if (!this.blueprint.beams.length) return;
    this.pushUndo();
    this.blueprint.clear();
    this.feedback.say('Cleared. Z brings it back');
  }

  /** The ghost beam under the cursor: where it would go and whether it may. */
  preview(tool) {
    if (this.from < 0 || !MATERIALS[tool]) return null;
    const bp = this.blueprint;
    const end = bp.snapEnd(this.from, this.pointer.x, this.pointer.y, tool);
    return { from: bp.points[this.from], end, check: bp.check(this.from, end, tool) };
  }

  /** The joint or bolt the cursor would start a beam from, if any. */
  hoverPoint() {
    return this.blueprint.nearestPoint(this.pointer.x, this.pointer.y, SNAP_RADIUS);
  }

  down(x, y, button, tool) {
    this.pointer = { x, y };
    if (button === 2 || tool === 'erase') {
      this.erase(x, y);
      return;
    }
    if (tool === 'bolt') {
      this.placeBolt(x, y);
      return;
    }
    if (!MATERIALS[tool]) return;
    if (this.from >= 0 && this.clickMode) {
      this.place(tool);
      return;
    }
    const start = this.blueprint.nearestPoint(x, y, SNAP_RADIUS);
    if (start < 0) {
      this.feedback.say('Start a part on a gold bolt or a joint');
      this.feedback.deny();
      return;
    }
    this.from = start;
    this.clickMode = false;
  }

  move(x, y) {
    this.pointer = { x, y };
  }

  up(x, y, tool) {
    this.pointer = { x, y };
    if (this.from < 0 || this.clickMode) return;
    const start = this.blueprint.points[this.from];
    if (Math.hypot(x - start.x, y - start.y) < 10) {
      this.clickMode = true;
      return;
    }
    this.place(tool);
  }

  place(tool) {
    const p = this.preview(tool);
    if (!p) return;
    if (!p.check.ok) {
      this.feedback.say(p.check.reason);
      this.feedback.deny();
      this.cancel();
      return;
    }
    this.pushUndo();
    this.blueprint.addBeam(this.from, p.end, tool);
    this.feedback.place();
    this.cancel();
  }

  placeBolt(x, y) {
    const spot = this.blueprint.checkBolt(x, y);
    if (!spot.ok) {
      this.feedback.say(spot.reason);
      this.feedback.deny();
      return;
    }
    this.pushUndo();
    this.blueprint.addBolt(spot);
    this.feedback.place();
  }

  erase(x, y) {
    // Erasing renumbers joints, so a half-placed beam's start would point at the wrong one.
    this.cancel();
    const bp = this.blueprint;
    const p = bp.nearestPoint(x, y, 10);
    if (p >= 0 && bp.points[p].bolt) {
      const snap = bp.snapshot();
      if (bp.removeBolt(p)) {
        this.undoStack.push(snap);
        this.feedback.click();
        return;
      }
    }
    const i = bp.nearestBeam(x, y, 12);
    if (i < 0) return;
    this.pushUndo();
    this.blueprint.removeBeam(i);
    this.feedback.click();
  }
}
