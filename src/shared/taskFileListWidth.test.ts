import assert from 'node:assert/strict';
import test from 'node:test';
import { clampTaskFileListWidth } from './taskFileListWidth.ts';

test('task file list rounds the width and keeps file names visible', () => {
  assert.equal(clampTaskFileListWidth(340.6, 900), 341);
  assert.equal(clampTaskFileListWidth(-50, 900), 140);
  assert.equal(clampTaskFileListWidth(Number.NaN, 900), 260);
});

test('the file list leaves room for the file when the viewer narrows', () => {
  assert.equal(clampTaskFileListWidth(500, 900), 500);
  assert.equal(clampTaskFileListWidth(500, 400), 240);
  assert.equal(clampTaskFileListWidth(260, 300), 180);
});
