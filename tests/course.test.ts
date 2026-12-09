import assert from 'node:assert/strict'
import test from 'node:test'
import { course, levelColors, levelLabels } from '../src/renderer/data/course'

const levels = ['beginner', 'intermediate', 'advanced'] as const

test('lesson ids are unique, ordered, and continuous', () => {
  const ids = course.map((lesson) => lesson.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(ids, Array.from({ length: ids.length }, (_, index) => index + 1))
  assert.equal(course.length, 40)
})

test('every lesson has the fields needed by the learning flow', () => {
  for (const lesson of course) {
    assert.ok(lesson.title.trim())
    assert.ok(lesson.description.trim())
    assert.ok(lesson.task.trim())
    assert.ok(lesson.starterCode.length > 0)
    assert.ok(lesson.duration.trim())
    assert.ok(lesson.hints.length > 0)
    assert.ok(lesson.hints.every((hint) => hint.trim().length > 0))
    assert.ok(levels.includes(lesson.level))
    if (lesson.sampleInput !== undefined) assert.equal(typeof lesson.sampleInput, 'string')
  }
})

test('all course levels have display metadata', () => {
  for (const level of levels) {
    assert.ok(levelLabels[level].trim())
    assert.match(levelColors[level], /^#[0-9A-Fa-f]{6}$/)
    assert.ok(course.some((lesson) => lesson.level === level))
  }
})
