import test from 'node:test'
import assert from 'node:assert/strict'
import { createPaperMotion, createBackdropMotion, backdropOpenAt } from './foldMotion.js'

test('opens from the front and closes back toward the front', () => {
  const open = createPaperMotion(0, -90, 1)
  assert.equal(open(0), -90)
  assert.ok(Math.abs(open(.8) + 45) < 1e-9)
  assert.equal(open(1), 0)
  const close = createPaperMotion(1, 0, 0)
  assert.equal(close(1), 0)
  assert.ok(Math.abs(close(.8) + 45) < 1e-9)
  assert.equal(close(.6), -90)
  assert.equal(close(0), -90)
})

test('reversing either direction preserves the current hinge pose', () => {
  const close = createPaperMotion(.8, -45, 0)
  assert.equal(close(.8), -45)
  assert.equal(close(0), -90)
  const reopen = createPaperMotion(.8, -45, 1)
  assert.equal(reopen(.8), -45)
  assert.equal(reopen(1), 0)
})

test('closing before the pop-up rises keeps it folded at the front', () => {
  const close = createPaperMotion(.5, -90, 0)
  assert.equal(close(.5), -90)
  assert.equal(close(.25), -90)
  assert.equal(close(0), -90)
})

test('normal and interrupted closing never fold behind the card', () => {
  const opening = createPaperMotion(0, -90, 1)
  for (const start of [1, .95, .85, .7, .5]) {
    const close = createPaperMotion(start, opening(start), 0)
    for (let step = 0; step <= 100; step++) {
      const angle = close(start * (1 - step / 100))
      assert.ok(angle >= -90 && angle <= 0, `Unexpected back fold: ${angle}`)
    }
  }
})

test('title sheet preserves its existing opening curve', () => {
  const open = createBackdropMotion(0, 90, 1)
  for (let step = 0; step <= 100; step++) {
    const progress = step / 100
    assert.ok(Math.abs(open(progress) - 90 * (1 - backdropOpenAt(progress))) < 1e-9)
  }
})

test('Save the Date sheet closes toward the front at its fixed bottom hinge', () => {
  const close = createBackdropMotion(1, 0, 0)
  assert.equal(close(1), 0)
  assert.equal(close(0), -90)
  for (let step = 0; step <= 100; step++) {
    const angle = close(step / 100)
    assert.ok(angle >= -90 && angle <= 0)
  }
})

test('title sheet direction reversals keep the current angle', () => {
  const reopen = createBackdropMotion(.7, -35.55, 1)
  assert.equal(reopen(.7), -35.55)
  assert.equal(reopen(1), 0)
  const close = createBackdropMotion(.7, 35.55, 0)
  assert.equal(close(.7), 35.55)
  assert.equal(close(0), -90)
})
