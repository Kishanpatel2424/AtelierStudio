import { waistPocket, singlePiece } from './presets.mjs'

export const dress = {
  id: 'dress',
  name: 'A-Line Dress',
  family: 'Western',
  fit: 'Flared fit',
  shells: singlePiece([
    [-1.51,.83,.48], [-1.24,.74,.44], [-.81,.62,.37],
    [-.43,.48,.30], [-.04,.40,.263], [.27,.48,.335],
    [.56,.53,.335], [.77,.51,.28], [.89,.405,.233],
    [.94,.235,.164],
  ], { flared: true }),
  sleeve: { span: .89, width: .196 },
  pocket: waistPocket(),
  defaults: {
    color: '#5b617e', collar: 'Round neck', sleeve: 'Sleeveless', edge: 'Clean finish',
    pocket: 'None', motif: 'None', placement: 'Hem', fabric: 'Raw silk'
  }
}
