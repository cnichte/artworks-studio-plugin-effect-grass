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

interface SandboxInput {
  protocolVersion: number
  operation: string
  pluginId: string
  providerId?: string
  config?: Record<string, string | number | boolean>
}

function createGrass(config: Record<string, string | number | boolean>) {
  const { bladeHeight, heightVariation, contentDensity, windSensitivity } = config
  if ([bladeHeight, heightVariation, contentDensity, windSensitivity]
    .some(value => typeof value !== 'number' || !Number.isFinite(value))) {
    throw new TypeError('Grass field parameters must be finite numbers')
  }
  return {
    kind: 'grass',
    field: { bladeHeight, heightVariation, density: contentDensity, windSensitivity }
  }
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
    if (input.operation === 'scene-effects' && input.providerId === providers[0].id && input.config) {
      return { protocolVersion, effects: [createGrass(input.config)] }
    }
    throw new TypeError('Unsupported grass sandbox operation')
  }
}
