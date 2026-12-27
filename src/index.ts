import { Vector3 } from 'three'
import {
  generateViewerEnvironmentContentCells,
  ViewerWorldSegmentFrame,
  type ViewerEnvironmentAreaSpec,
  type ViewerEnvironmentSegment
} from '@carstennichte/artworks-3d-viewer-runtime/scene-effects'

interface CampusSceneBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
  width: number
  depth: number
  centerX: number
  centerZ: number
}

interface CampusGrassBlade {
  key: string
  position: [number, number, number]
  height: number
  width: number
  density: number
  windSensitivity: number
  color: string
}

interface CampusSceneEffectContext {
  bounds: CampusSceneBounds
  qualityLevel: 'low' | 'medium' | 'high'
  environmentSegment?: {
    segmentId: string
    segment: {
      minX: number
      maxX: number
      minZ: number
      maxZ: number
      centerX: number
      centerZ: number
      width: number
      depth: number
      frame: ViewerWorldSegmentFrame
      boundary: ViewerEnvironmentSegment['boundary']
    }
  }
}

interface CampusSceneGrassEffect {
  kind: 'grass'
  blades: CampusGrassBlade[]
}

interface CampusSceneEffectInstance {
  instanceId: string
  seed?: number
  area?: {
    mode: 'all' | 'islands'
    weight: number
    includes: ViewerEnvironmentAreaSpec['includes']
    excludes: ViewerEnvironmentAreaSpec['excludes']
    islands?: ViewerEnvironmentAreaSpec['islands']
  }
}

interface CampusSceneEffectProvider {
  id: string
  displayName: string
  pluginId: string
  priority: number
  replacesKinds: ['grass']
  defaults: Record<string, string | number | boolean>
  schema: Array<{
    key: string
    label: string
    type: 'number'
    min: number
    max: number
    step: number
  }>
  matches(context: CampusSceneEffectContext): boolean
  createEffects(
    context: CampusSceneEffectContext,
    config: Record<string, string | number | boolean>,
    instance: CampusSceneEffectInstance
  ): CampusSceneGrassEffect[]
}

function createGrassEffect(
  context: CampusSceneEffectContext,
  config: Record<string, string | number | boolean>,
  instance: CampusSceneEffectInstance
): CampusSceneGrassEffect {
  const segment: ViewerEnvironmentSegment = context.environmentSegment?.segment ?? {
    minX: context.bounds.minX,
    maxX: context.bounds.maxX,
    minZ: context.bounds.minZ,
    maxZ: context.bounds.maxZ,
    width: context.bounds.width,
    depth: context.bounds.depth,
    centerX: context.bounds.centerX,
    centerZ: context.bounds.centerZ,
    frame: new ViewerWorldSegmentFrame(),
    boundary: { kind: 'rectangle' }
  }
  const seed = instance.seed ?? 1
  const requestedDensity = typeof config.contentDensity === 'number' ? config.contentDensity : 1
  const bladeHeight = typeof config.bladeHeight === 'number' ? config.bladeHeight : 0.42
  const heightVariation = typeof config.heightVariation === 'number' ? config.heightVariation : 0.35
  const windSensitivity = typeof config.windSensitivity === 'number' ? config.windSensitivity : 0.5
  const area: ViewerEnvironmentAreaSpec = instance.area
    ? {
        mode: instance.area.mode,
        weight: instance.area.weight,
        includes: instance.area.includes,
        excludes: instance.area.excludes,
        islands: instance.area.islands
      }
    : { mode: 'all', weight: 1, includes: [], excludes: [] }
  const segmentId = context.environmentSegment?.segmentId ?? 'flat-segment'
  const qualityRatio = context.qualityLevel === 'high' ? 1 : context.qualityLevel === 'medium' ? 0.72 : 0.45
  const cells = generateViewerEnvironmentContentCells(
    segment,
    area,
    { seed, instanceId: instance.instanceId, segmentId },
    0.9,
    qualityRatio
  )
  const blades: CampusGrassBlade[] = []

  cells.forEach((cell, index) => {
    if (cell.coverage * requestedDensity <= ((seed + index) % 100) / 100) return
    const variationSeed = ((seed ^ (index * 0x45d9f3b)) >>> 0) / 0xffffffff
    const widthSeed = ((seed ^ (index * 0x27d4eb2d)) >>> 0) / 0xffffffff
    const colorSeed = ((seed ^ (index * 0x5bd1e995)) >>> 0) / 0xffffffff
    const worldPosition = segment.frame.positionToWorld(new Vector3(cell.x, 0, cell.z))
    blades.push({
      key: `${instance.instanceId}-${index}`,
      position: [worldPosition.x, worldPosition.y, worldPosition.z],
      height: bladeHeight * (1 - heightVariation + heightVariation * 2 * variationSeed),
      width: 0.018 + widthSeed * 0.018,
      density: cell.coverage * requestedDensity,
      windSensitivity,
      color: colorSeed > 0.5 ? '#5f8f3e' : '#738f3d'
    })
  })

  return { kind: 'grass', blades }
}

export default {
  createSceneEffects(): CampusSceneEffectProvider[] {
    return [{
      id: 'community-scene-grass',
      displayName: 'Community Procedural Grass',
      pluginId: 'artworks-studio-plugin-effect-grass',
      priority: 100,
      replacesKinds: ['grass'],
      defaults: {
        bladeHeight: 0.42,
        heightVariation: 0.35,
        contentDensity: 1,
        windSensitivity: 0.5
      },
      schema: [
        { key: 'bladeHeight', label: 'Halmlänge', type: 'number', min: 0.12, max: 1.2, step: 0.02 },
        { key: 'heightVariation', label: 'Höhenvariation', type: 'number', min: 0, max: 1, step: 0.05 },
        { key: 'contentDensity', label: 'Inhaltsdichte', type: 'number', min: 0.05, max: 1, step: 0.05 },
        { key: 'windSensitivity', label: 'Windempfindlichkeit', type: 'number', min: 0, max: 1, step: 0.05 }
      ],
      matches: () => true,
      createEffects: (context, config, instance) => [createGrassEffect(context, config, instance)]
    }]
  }
}
