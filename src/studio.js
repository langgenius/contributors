import * as T from 'three'
import { makeFigure, printBase } from './figurine.js'
import { lightScene, mountRenderer } from './plaza.js'

export function createStudio(node) {
  const scene = new T.Scene()
  lightScene(scene)
  const stand = printBase()
  stand.scale.set(1.2, 0.205, 0.91)
  stand.position.set(0, -0.05, 0.03)
  scene.add(stand)
  const ground = new T.Mesh(
    new T.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x8495da, transparent: true, opacity: 0.22, depthWrite: false })
  )
  ground.position.set(0.19, -0.162, -0.06)
  ground.scale.set(1.39, 1, 1.01)
  scene.add(ground)
  const turntable = new T.Group()
  turntable.rotation.y = -0.18
  scene.add(turntable)
  const camera = new T.PerspectiveCamera(32, 1, 0.01, 40)
  const { render, renderer } = mountRenderer(node, scene, camera, (width, height) => {
    camera.aspect = width / height
    camera.position.set(0, 2.56, width / height < 0.72 ? 9.4 : 8.3)
    camera.lookAt(0, 1.7, 0)
    camera.updateProjectionMatrix()
  })
  const canvas = renderer.domElement
  let drag
  function rotate(angle) {
    turntable.rotation.y += angle
    render()
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return
    drag = { id: event.pointerId, x: event.clientX }
    canvas.setPointerCapture(event.pointerId)
    canvas.classList.add('is-dragging')
  })
  canvas.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return
    rotate((event.clientX - drag.x) * 0.012)
    drag.x = event.clientX
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = null
    canvas.classList.remove('is-dragging')
  })
  return {
    setFigure(figure) {
      turntable.clear()
      turntable.add(makeFigure(figure))
      render()
    },
    rotate,
    reset() {
      turntable.rotation.y = -0.18
      render()
    }
  }
}
