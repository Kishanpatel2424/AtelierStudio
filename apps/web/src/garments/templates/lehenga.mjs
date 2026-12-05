import { chestPocket, skirtAndBodice } from './presets.mjs'

export const lehenga = {
  id: 'lehenga',
  name: 'Panelled Lehenga',
  family: 'Indian',
  fit: 'Two-piece set',
  shells: skirtAndBodice([
    [-1.53,.98,.60], [-1.28,.88,.53], [-.85,.73,.45],
    [-.42,.58,.36], [.01,.43,.265], [.13,.405,.25],
  ], [
    [.29,.425,.244], [.41,.445,.268], [.61,.544,.323],
    [.77,.52,.274], [.9,.389,.221], [.965,.221,.158],
  ]),
  sleeve: { span: .73, width: .173, shoulderY: .725 },
  pocket: chestPocket(.0013),
  placketMotifLayout: 'across-bodice',
  defaults: {
    color: '#854251', collar: 'Round neck', sleeve: 'Short', edge: 'Gold piping',
    pocket: 'None', motif: 'Botanical', placement: 'Hem', fabric: 'Raw silk'
  }
}
