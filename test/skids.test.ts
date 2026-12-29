import { expect, test } from 'bun:test'
import { Mesh, Scene } from 'three'
import { Skids } from '../src/skids'
import type { Person } from '../src/simulation'

test('skid marks follow motion, pause with the clock and break on jump or restored grip', () => {
  const scene = new Scene()
  const skids = new Skids(scene, 1)
  const mesh = scene.children[0] as Mesh
  const walker = { x: 0, y: .88, z: 0, size: 1 } as Person
  const draw = (time: number, ice = 1) => skids.draw([walker], ice, time)
  draw(0)
  expect(mesh.visible).toBeFalse()
  walker.x = 1
  draw(.2)
  expect(mesh.visible).toBeTrue()
  expect(mesh.geometry.drawRange.count).toBe(12)
  draw(.2)
  expect(mesh.geometry.drawRange.count).toBe(12)
  walker.y = 2
  draw(.4)
  expect(mesh.visible).toBeFalse()
  walker.y = .88
  walker.x = 3
  draw(.6)
  expect(mesh.visible).toBeFalse()
  walker.x = 4
  draw(.8)
  expect(mesh.visible).toBeTrue()
  draw(.9, 0)
  expect(mesh.visible).toBeFalse()
  draw(1)
  expect(mesh.visible).toBeFalse()
  walker.z = 10
  draw(1.2)
  const position = mesh.geometry.getAttribute('position')
  expect(position.getZ(4)).toBeCloseTo(5.5)
  for (let i = 1; i <= 20; i++) draw(1.2 + i * .15)
  expect(mesh.visible).toBeFalse()
})
