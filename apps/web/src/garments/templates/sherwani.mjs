import { waistPocket, singlePiece } from './presets.mjs'

export const sherwani = {
  id: 'sherwani',
  name: 'Ceremonial Sherwani',
  family: 'Indian',
  fit: 'Structured fit',
  shells: singlePiece([
    [-1.52,.66,.29], [-1.13,.61,.29], [-.63,.56,.31],
    [-.20,.51,.31], [.19,.58,.34], [.54,.64,.35],
    [.77,.62,.32], [.90,.44,.24], [1,.22,.175],
  ]),
  sleeve: { span: 1.03, width: .23 },
  pocket: waistPocket(),
  closure: { count: 7, bottomFromHem: .16, metallicPiping: true },
  defaults: {
    color: '#986343', collar: 'Stand collar', sleeve: 'Full length', edge: 'Gold piping',
    pocket: 'Welt', motif: 'Geometric', placement: 'Placket', fabric: 'Velvet'
  }
}
