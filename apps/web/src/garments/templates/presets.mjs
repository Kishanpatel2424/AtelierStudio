function shell(profiles, options = {}) {
  return {
    profiles,
    frontId: 'front',
    backId: 'back',
    hemId: 'hem',
    hasNeck: true,
    lengthAdjustable: true,
    tailoredHem: false,
    foldAmplitude: .023,
    foldFrequency: 9,
    panelSeamEnd: null,
    ...options
  }
}

const flaredFolds = { foldAmplitude: .055, foldFrequency: 12 }

export function singlePiece(profiles, { tailoredHem = false, flared = false } = {}) {
  const folds = flared ? { ...flaredFolds, panelSeamEnd: -.08 } : {}
  return [shell(profiles, { tailoredHem, ...folds })]
}

export function skirtAndBodice(skirt, bodice) {
  return [
    shell(skirt, {
      frontId: 'skirt-front',
      backId: 'skirt-back',
      hasNeck: false,
      ...flaredFolds,
      panelSeamEnd: skirt.at(-1)[0] - .035
    }),
    shell(bodice, { hemId: 'bodice-hem', lengthAdjustable: false })
  ]
}

export const waistPocket = (y = -.25) => ({ halfWidth: .135, x: .36, y, verticalStep: .0045 })
export const chestPocket = (verticalStep = .0045) => ({ halfWidth: .12, x: .30, y: .48, verticalStep })
