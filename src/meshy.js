import { BufferGeometry, Box3, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { counts, setPartAsset } from './figurine.js'

const filePattern = /^(hair|eyes|nose|mouth|ears|body|arms|shoes|extras)-[0-5]\.glb$/

function fitMesh(scene, rotation) {
  scene.rotation.set(...rotation)
  scene.updateMatrixWorld(true)
  const geometry = []
  scene.traverse(node => {
    if (!node.isMesh) return
    const source = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry
    const copy = new BufferGeometry()
    copy.setAttribute('position', source.attributes.position.clone())
    if (source.attributes.normal) copy.setAttribute('normal', source.attributes.normal.clone())
    else copy.computeVertexNormals()
    copy.applyMatrix4(node.matrixWorld)
    geometry.push(copy)
    if (source !== node.geometry) source.dispose()
  })
  if (!geometry.length) throw new Error('Mesh has no geometry')
  const combined = mergeGeometries(geometry)
  geometry.forEach(item => item.dispose())
  combined.computeBoundingBox()
  const box = combined.boundingBox || new Box3()
  const center = box.getCenter(new Vector3())
  const size = box.getSize(new Vector3())
  if (![size.x, size.y, size.z].every(item => Number.isFinite(item) && item > 0.000001)) throw new Error('Mesh has invalid dimensions')
  combined.translate(-center.x, -center.y, -center.z)
  combined.scale(2 / size.x, 2 / size.y, 2 / size.z)
  return combined
}

export async function loadParts(base, figure = null) {
  const response = await fetch(`${base}models/meshy-parts.json`)
  if (!response.ok) return 0
  const manifest = await response.json()
  if (!Array.isArray(manifest)) return 0
  const loader = new GLTFLoader()
  let loaded = 0
  const entries = manifest.slice(0, 45).filter(entry => entry && (!figure || figure[entry.part] === entry.index))
  for (let i = 0; i < entries.length; i += 4) {
    await Promise.all(entries.slice(i, i + 4).map(async entry => {
      const { part, index, file } = entry
      const rotation = entry.rotation || [0, 0, 0]
      if (!counts[part] || !Number.isInteger(index) || index < 0 || index >= counts[part] || !filePattern.test(file) || file !== `${part}-${index}.glb`) return
      try {
        const gltf = await loader.loadAsync(`${base}models/${file}`)
        setPartAsset(part, index, fitMesh(gltf.scene, rotation))
        loaded++
      } catch {
        return
      }
    }))
  }
  return loaded
}
