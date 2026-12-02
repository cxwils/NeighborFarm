import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tagsFromText, tagsFromCsa, tagsFromOsm, parseTagList, parseUsdaAddress,
  cleanCoords, sameFarm, parseCsv, looksLikeFarm,
} from './lib/farm-data.mts';

const tags = (s: Set<string>) => [...s].sort();

test('raw milk is detected and always implies milk', () => {
  assert.deepEqual(tags(tagsFromText('We sell raw goat milk by herd share')), ['milk', 'raw_milk']);
  assert.deepEqual(tags(tagsFromText('Raw A2 milk from Jerseys')), ['milk', 'raw_milk']);
  assert.deepEqual(tags(parseTagList('raw_milk')), ['milk', 'raw_milk']);
});

test('plain milk is Milk but not Raw Milk', () => {
  assert.deepEqual(tags(tagsFromText('Fresh milk and cheese from our dairy')), ['milk']);
});

test('raw dairy needs a raw dairy product word', () => {
  assert.ok(tagsFromText('raw cheese and raw butter').has('raw_dairy'));
  assert.ok(!tagsFromText('raw honey').has('raw_dairy'));
});

test('common false positives are avoided', () => {
  assert.ok(!tagsFromText('goat milk soap and lotions').has('milk'));
  assert.ok(!tagsFromText('honeydew melons').has('honey'));
  assert.ok(!tagsFromText('eggplant and peppers').has('eggs'));
  assert.ok(!tagsFromText('beefsteak tomatoes').has('beef'));
  assert.ok(!tagsFromText('chicken manure compost').has('poultry'));
});

test('CSA structured columns map to tags', () => {
  const t = tagsFromCsa({
    products: 'Eggs;Honey;Dairy products: milk, cheese, etc.;Chicken;',
    fruit: 'Apples;', vegetables: 'Kale;', redmeat: 'Beef/veal (steaks, roasts);Pork (bacon);',
  });
  assert.deepEqual(tags(t), ['beef', 'eggs', 'fruit', 'honey', 'milk', 'pork', 'poultry', 'vegetables']);
});

test('OSM produce tags map to tags', () => {
  assert.deepEqual(tags(tagsFromOsm({ name: 'Hill Farm', produce: 'eggs;vegetables;honey' })), ['eggs', 'honey', 'vegetables']);
});

test('OSM: stores and food stalls are not farms', () => {
  assert.equal(looksLikeFarm({ name: 'Go Go Grocery Markets' }), false);
  assert.equal(looksLikeFarm({ name: 'Slow Stir Foods at Studio City Farmers Market' }), false);
  assert.equal(looksLikeFarm({ name: 'Huaraches Jr' }), false);
  assert.equal(looksLikeFarm({ name: 'Farm Lot 59' }), true);
  assert.equal(looksLikeFarm({ name: 'Imani Gardens' }), true);
  assert.equal(looksLikeFarm({ name: 'Tapia Brothers', produce: 'vegetables' }), true);
});

test('unknown tags in the manual CSV are rejected', () => {
  assert.throws(() => parseTagList('raw_milk;cheese'), /Unknown product tag "cheese"/);
});

test('USDA addresses parse with full or abbreviated states', () => {
  assert.deepEqual(parseUsdaAddress('8406 Maxon Road, Harvard, Illinois 60033'),
    { street: '8406 Maxon Road', city: 'Harvard', state: 'IL', zip: '60033' });
  assert.deepEqual(parseUsdaAddress('5362 Swisher Rd., GROVEPORT, OH 43125'),
    { street: '5362 Swisher Rd.', city: 'GROVEPORT', state: 'OH', zip: '43125' });
  assert.deepEqual(parseUsdaAddress('1000 East 30th Street, Chattanooga, TN, USA'),
    { street: '1000 East 30th Street', city: 'Chattanooga', state: 'TN', zip: null });
  assert.deepEqual(parseUsdaAddress('Wenatchee, WA'), { street: null, city: 'Wenatchee', state: 'WA', zip: null });
  assert.equal(parseUsdaAddress(', ,').state, null);
});

test('coordinates are validated and swapped x/y fixed', () => {
  assert.deepEqual(cleanCoords(34.05, -118.24), { lat: 34.05, lng: -118.24 });
  assert.deepEqual(cleanCoords(-118.24, 34.05), { lat: 34.05, lng: -118.24 });
  assert.equal(cleanCoords(0, 0), null);
});

test('duplicates: same name nearby, not far apart or different names', () => {
  assert.ok(sameFarm({ name: 'Claravale Farm', lat: 36.5968, lng: -120.8335 }, { name: 'Claravale Farm LLC', lat: 36.597, lng: -120.834 }));
  assert.ok(!sameFarm({ name: 'Claravale Farm', lat: 36.5968, lng: -120.8335 }, { name: 'Claravale Farm', lat: 37.5, lng: -120.8 }));
  assert.ok(!sameFarm({ name: 'Sunny Acres', lat: 36.5968, lng: -120.8335 }, { name: 'Oak Hill', lat: 36.5969, lng: -120.8336 }));
});

test('CSV parsing handles quotes and commas', () => {
  const rows = parseCsv('name,notes\n"Green Hill Farm, LLC","say ""hi"""\nB,\n');
  assert.deepEqual(rows, [{ name: 'Green Hill Farm, LLC', notes: 'say "hi"' }, { name: 'B', notes: '' }]);
});
