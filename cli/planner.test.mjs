import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyseSightLines, plannerImport, readGrayscalePng, readJson, validate } from './planner-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const army = readJson(path.join(root, 'armies', 'necrons-2000.json'));
const variants = ['a', 'b', 'c'].map((layout) => readJson(path.join(root, 'plans', `take-take-layout-${layout}.json`)));
const planManifest = readJson(path.join(root, 'plans', 'take-take-mirror.json'));
const allPlans = planManifest.plans.map((file) => readJson(path.join(root, 'plans', file)));
const layoutIndex = readJson(path.join(root, 'public', 'reference', '11th-edition', 'data', 'event-layouts.json'));
const brightonReviews = readJson(path.join(root, 'public', 'reference', '11th-edition', 'plans', 'brighton-reviews.json'));

test('all three legacy layout files match the 2,000-point Brighton list and are overlap-free', () => {
  for (const plan of variants) {
    const result = validate(army, plan);
    assert.equal(result.points, 2000);
    assert.deepEqual(result.errors, [], `Layout ${plan.layout}: ${result.errors.join(', ')}`);
    assert.equal(result.circles.length, army.units.filter(u => !plan.placements[u.id].reserve).reduce((n,u) => n + u.models, 0));
  }
});

test('terrain masks decode and every marked line gets a visibility result', () => {
  for (const plan of variants) {
    const page = String(plan.layoutPage).padStart(2, '0');
    const mask = readGrayscalePng(path.join(root, 'public', 'reference', '11th-edition', 'terrain-masks', `layout-${page}.png`));
    assert.equal(mask.width, 522);
    assert.equal(mask.height, 708);
    const lines = analyseSightLines(army, plan, mask);
    assert.equal(lines.length, plan.sightLines.length);
    assert.ok(lines.every((line) => typeof line.clear === 'boolean'));
  }
});

test('all 45 current layout geometry masks are populated at board resolution', () => {
  assert.equal(layoutIndex.layouts.length, 45);
  assert.equal(new Set(layoutIndex.layouts.map(({ pdfPage }) => pdfPage)).size, 45);
  for (const { id, pdfPage } of layoutIndex.layouts) {
    const page = String(pdfPage).padStart(2, '0');
    const mask = readGrayscalePng(path.join(root, 'public', 'reference', '11th-edition', 'terrain-masks', `layout-${page}.png`));
    assert.equal(mask.width, 522, id);
    assert.equal(mask.height, 708, id);
    const blockingPixels = mask.pixels.reduce((count, pixel) => count + Number(pixel > 127), 0);
    assert.ok(blockingPixels > 10_000 && blockingPixels < 200_000, `${id}: implausible terrain area ${blockingPixels}`);
  }
});

test('planner import contains one friendly army and sight-line marks', () => {
  const plan = variants[0];
  const mask = readGrayscalePng(path.join(root, 'public', 'reference', '11th-edition', 'terrain-masks', 'layout-09.png'));
  const lines = analyseSightLines(army, plan, mask);
  const output = plannerImport(army, plan, lines);
  assert.equal(output.layoutId, plan.layoutId);
  for (const {id, models} of army.units) {
    const reserve = plan.placements[id].reserve;
    assert.equal(output.markers.filter(m => m.side === 'blue' && m.unitId === id).length, reserve ? 0 : models);
    assert.equal(output.deepStrikeMarkers.filter(m => m.unitId === id).length, reserve ? models : 0);
  }
  assert.deepEqual(output.sightLines, lines);
});

test('deployment validation rejects a model outside the blue zone', () => {
  const invalid = structuredClone(variants[0]);
  invalid.placements['wraiths-centre'].centres[0] = [12.5, 44];
  const result = validate(army, invalid);
  assert.ok(result.errors.some((error) => error.includes('blue deployment zone')));
});

test('the first bundled suggestion is legal and overlap-free', () => {
  assert.equal(allPlans.length, 1);
  for (const plan of allPlans) assert.deepEqual(validate(army, plan).errors, [], plan.name);
});

function checkReserves(ids) {
  assert.equal(new Set(ids).size, ids.length);
  const reserve = army.units.filter(unit => ids.includes(unit.id));
  assert.equal(reserve.length, ids.length);
  assert.ok(reserve.reduce((n, u) => n + u.points, 0) <= army.pointsLimit / 2);
}

test('deployed groups meet the two separation limits and reserves fit the points cap', () => {
  for (const plan of variants) {
    checkReserves(army.units.filter(u => plan.placements[u.id].reserve).map(u => u.id));
    for (const u of army.units) {
      const entry = plan.placements[u.id];
      if (entry.reserve || u.models < 2) continue;
      for (const centre of entry.centres) {
        const gaps = entry.centres.filter(q => q !== centre).map(q =>
          Math.hypot(q[0]-centre[0], q[1]-centre[1]) - u.baseMm / 25.4);
        assert.ok(Math.min(...gaps) <= 2 && Math.max(...gaps) <= 9, u.id);
      }
    }
  }
});

test('Brighton reviews have distinct IDs, legal placements and complete rosters', () => {
  const reviews = brightonReviews.reviews;
  assert.ok(reviews.length > 0);
  assert.equal(reviews.length, brightonReviews.reviewCount);
  assert.equal(new Set(reviews.map(r => r.id)).size, reviews.length);
  for (const review of reviews) {
    assert.equal(review.audit.legal, true, review.id);
    assert.deepEqual(review.audit.errors, [], review.id);
    checkReserves(review.reserves);
    for (const u of army.units) {
      const deployed = review.markers.filter(m => m.unitId === u.id);
      assert.equal(deployed.length, review.reserves.includes(u.id) ? 0 : u.models, review.id);
    }
  }
});
