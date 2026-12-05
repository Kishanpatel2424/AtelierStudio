import { waistPocket, singlePiece } from './presets.mjs'

export const blazer = {
  id: 'blazer',
  name: 'Tailored Blazer',
  family: 'Western',
  fit: 'Single-breasted',
  shells: singlePiece([
    [-1,.615,.305], [-.74,.62,.32], [-.26,.54,.318],
    [.16,.58,.35], [.54,.66,.36], [.77,.65,.325],
    [.9,.47,.25], [.99,.225,.17],
  ], { tailoredHem: true }),
  sleeve: { span: 1.04, width: .25 },
  pocket: waistPocket(),
  closure: { count: 2, bottomFromHem: .16, buttonStartY: .07, buttonEndY: -.29 },
  defaults: {
    color: '#333642', collar: 'Notch lapel', sleeve: 'Full length', edge: 'Tonal stitch',
    pocket: 'Flap', motif: 'None', placement: 'Chest', fabric: 'Wool twill'
  }
}
