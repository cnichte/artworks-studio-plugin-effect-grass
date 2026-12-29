import {
  generateViewerEnvironmentContentCells,
  resolveViewerEnvironmentCellSize,
  type ViewerEnvironmentAreaBounds,
  type ViewerEnvironmentAreaSpec,
  type ViewerSceneEffect,
  type ViewerSceneBounds
} from '@carstennichte/artworks-3d-viewer-runtime/scene-effects'

const protocolVersion = 1
const pluginId = 'artworks-studio-plugin-effect-grass'
const providers = [{
  id: 'community-scene-grass',
  displayName: 'Community Procedural Grass',
  pluginId,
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
  ]
}]

interface Context {
  bounds: ViewerSceneBounds
  qualityLevel: 'low' | 'medium' | 'high'
  environmentSegment?: {
    segmentId: string
    segment: ViewerEnvironmentAreaBounds & { frame: { matrix: number[]; up: [number, number, number] } }
  }
}

interface Instance {
  instanceId: string
  seed?: number
  area?: ViewerEnvironmentAreaSpec
}

interface SandboxInput {
  protocolVersion: number
  operation: string
  pluginId: string
  providerId?: string
  context?: Context
  config?: Record<string, string | number | boolean>
  instance?: Instance
}

function getSegment(context: Context): ViewerEnvironmentAreaBounds & { frame: { matrix: number[]; up: [number, number, number] } } {
  return context.environmentSegment?.segment ?? {
    ...context.bounds,
    frame: {
      matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
      up: [0, 1, 0]
    },
    boundary: { kind: 'rectangle' }
  }
}

function positionToWorld(frame: { matrix: number[] }, x: number, y: number, z: number): [number, number, number] {
  const matrix = frame.matrix
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13],
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]
  ]
}

function createGrass(
  context: Context,
  config: Record<string, string | number | boolean>,
  instance: Instance
): Extract<ViewerSceneEffect, { kind: 'grass' }> {
  const segment = getSegment(context)
  const seed = instance.seed ?? 1
  const density = typeof config.contentDensity === 'number' ? config.contentDensity : 1
  const bladeHeight = typeof config.bladeHeight === 'number' ? config.bladeHeight : 0.42
  const heightVariation = typeof config.heightVariation === 'number' ? config.heightVariation : 0.35
  const windSensitivity = typeof config.windSensitivity === 'number' ? config.windSensitivity : 0.5
  const area: ViewerEnvironmentAreaSpec = instance.area ?? { mode: 'all', weight: 1, includes: [], excludes: [] }
  const qualityRatio = context.qualityLevel === 'high' ? 1 : context.qualityLevel === 'medium' ? 0.72 : 0.45
  const cells = generateViewerEnvironmentContentCells(
    segment,
    area,
    { seed, instanceId: instance.instanceId, segmentId: context.environmentSegment?.segmentId ?? 'flat-segment' },
    resolveViewerEnvironmentCellSize(segment, 0.9, 2400),
    qualityRatio
  )
  const blades = cells.flatMap((cell, index) => {
    if (cell.coverage * density <= ((seed + index) % 100) / 100) return []
    const heightSeed = ((seed ^ (index * 0x45d9f3b)) >>> 0) / 0xffffffff
    const widthSeed = ((seed ^ (index * 0x27d4eb2d)) >>> 0) / 0xffffffff
    const colorSeed = ((seed ^ (index * 0x5bd1e995)) >>> 0) / 0xffffffff
    return [{
      key: `${instance.instanceId}-${index}`,
      position: positionToWorld(segment.frame, cell.x, 0, cell.z),
      height: bladeHeight * (1 - heightVariation + heightVariation * 2 * heightSeed),
      width: 0.018 + widthSeed * 0.018,
      density: cell.coverage * density,
      windSensitivity,
      color: colorSeed > 0.5 ? '#5f8f3e' : '#738f3d'
    }]
  })

  return { kind: 'grass', blades }
}

export default {
  evaluate(input: SandboxInput) {
    if (input.protocolVersion !== protocolVersion) {
      throw new TypeError('Invalid grass sandbox request')
    }
    if (input.operation === 'describe-scene-effects') {
      if (input.pluginId !== pluginId) throw new TypeError('Invalid grass sandbox plugin id')
      return { protocolVersion, providers }
    }
    if (input.operation === 'scene-effects' && input.providerId === providers[0].id &&
      input.context && input.config && input.instance) {
      return { protocolVersion, effects: [createGrass(input.context, input.config, input.instance)] }
    }
    throw new TypeError('Unsupported grass sandbox operation')
  }
}
